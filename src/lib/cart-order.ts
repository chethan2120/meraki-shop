import { BackendError, getProfile, getSupabase, missingCheckoutFields } from "./meraki-backend";

/**
 * Paying for a whole cart in one order: the same steps as the connector's placeOrder (create the order on the
 * store's server, pay in Razorpay, have the server check the payment), with a list of items in place of one product.
 *
 * The server prices every item itself; the amounts sent from here only let it notice a changed price. The store's
 * `checkout-create-order` function takes a list only once its newer version is deployed, so ask `cartOrdersReady()`
 * first: an older version answers no, and the cart then offers its items one by one.
 */
const URL_ = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim().replace(/\/+$/, "");
const ANON = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();
const RAZORPAY_KEY_ID = (process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? "").trim();
const FN = `${URL_}/functions/v1`;

export interface CartOrderItem {
  slug: string;
  ml: number | null;
  qty: number;
  /** A minis pack: one line for each perfume, "2 × SCARLET". */
  scents?: string[];
}

export interface CartOrderResult {
  id: string;
  order_number: string;
  /** Rupees, as charged. */
  total: number;
  status: "paid" | "confirming" | "cod_pending";
}

type Paid = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
type Answer = { orderId?: string; orderNumber?: string; amountPaise?: number; cod?: boolean; error?: string; message?: string };

const digits = (v: string) => v.replace(/\D/g, "");
const fail = (code: ConstructorParameters<typeof BackendError>[0], message: string, missing?: string[]): never => {
  throw new BackendError(code, message, missing);
};

let ready: Promise<boolean> | null = null;
/** True when the store's server takes several items in one order. Asked once per visit; no answer counts as no. */
export function cartOrdersReady(): Promise<boolean> {
  ready ??= fetch(`${FN}/checkout-create-order`, { headers: { apikey: ANON } })
    .then(async (r) => ((await r.json().catch(() => null)) as { cart?: boolean } | null)?.cart === true)
    .catch(() => {
      ready = null; // offline: ask again next time
      return false;
    });
  return ready;
}

let script: Promise<void> | null = null;
function loadRazorpay(): Promise<void> {
  if ((window as unknown as { Razorpay?: unknown }).Razorpay) return Promise.resolve();
  script ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      script = null;
      reject(new BackendError("server", "Could not load the payment window. Check your connection and try again."));
    };
    document.body.appendChild(s);
  });
  return script;
}

async function pay(orderId: string, description: string, prefill: { name: string; email: string; contact: string }): Promise<Paid> {
  await loadRazorpay();
  type Ctor = new (o: Record<string, unknown>) => { open(): void; on(event: string, fn: (payload: unknown) => void): void };
  const Razorpay = (window as unknown as { Razorpay?: Ctor }).Razorpay;
  if (!Razorpay) return fail("server", "Could not load the payment window. Please try again.");
  return new Promise<Paid>((resolve, reject) => {
    let lastFailure = "";
    const rzp = new Razorpay({
      key: RAZORPAY_KEY_ID,
      order_id: orderId,
      name: (process.env.NEXT_PUBLIC_CHECKOUT_MERCHANT_NAME ?? "").trim() || "Meraki Blends",
      description: description.slice(0, 250),
      prefill,
      theme: { color: (process.env.NEXT_PUBLIC_CHECKOUT_THEME_COLOR ?? "").trim() || "#b8860b" }, // as the connector's
      handler: (res: Paid) => resolve(res),
      modal: {
        ondismiss: () =>
          reject(
            lastFailure
              ? new BackendError("payment_failed", `Payment failed: ${lastFailure} Try again or contact support.`)
              : new BackendError("checkout_dismissed", "Checkout closed. Your cart is still here."),
          ),
      },
    });
    // Razorpay lets the customer retry in its window, so a failure only matters if they then close it
    rzp.on("payment.failed", (payload) => {
      lastFailure = (payload as { error?: { description?: string } })?.error?.description ?? "the bank declined it.";
    });
    rzp.open();
  });
}

/** The server's check of the payment. If it cannot be reached, Razorpay's webhook still marks the order paid. */
async function verify(p: Paid): Promise<string | null> {
  try {
    const res = await fetch(`${FN}/checkout-verify-payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${ANON}`, apikey: ANON },
      body: JSON.stringify(p),
    });
    const data = (await res.json().catch(() => ({}))) as { orderId?: string };
    return res.ok && data.orderId ? data.orderId : null;
  } catch {
    return null;
  }
}

export async function placeCartOrder(input: {
  items: CartOrderItem[]; description: string; total: number; payment_method: "razorpay" | "cod"; coupon_code: string | null;
}): Promise<CartOrderResult> {
  const sb = getSupabase();
  const session = (await sb.auth.getSession()).data.session;
  const email = session?.user.email;
  if (!session || !email) return fail("not_signed_in", "Please sign in again to place your order.");
  if (input.payment_method === "razorpay" && !RAZORPAY_KEY_ID) return fail("not_configured", "Online payment is not set up yet. Please choose cash on delivery or contact us.");

  const profile = await getProfile();
  const missing = missingCheckoutFields(profile);
  if (!profile || missing.length) return fail("profile_incomplete", `Add the following in My account → Profile before paying: ${missing.join(", ")}.`, missing);

  const send = async (expected: number) => {
    const res = await fetch(`${FN}/checkout-create-order`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}`, apikey: ANON },
      body: JSON.stringify({
        items: input.items,
        coupon_code: input.coupon_code || undefined,
        expected_amount_paise: expected,
        payment_method: input.payment_method === "cod" ? "cod" : "online",
        ship: {
          name: profile.full_name, phone: digits(profile.mobile), email,
          line1: profile.address_line1, line2: profile.address_line2, city: profile.city, state: profile.state,
          pincode: digits(profile.pincode), country: profile.country || "India",
        },
      }),
    }).catch(() => fail("server", "Could not reach the store. Check your connection and try again."));
    return { status: res.status, data: (await res.json().catch(() => ({}))) as Answer };
  };

  let { status, data } = await send(Math.round(input.total * 100));
  if (status === 409 && data.error === "price_changed" && typeof data.amountPaise === "number") {
    // the catalogue changed since the page loaded: go on at the real price, which checkout then points out
    ({ status, data } = await send(data.amountPaise));
  }
  if (status === 401) return fail("not_signed_in", "Please sign in again to place your order.");
  if (status < 200 || status >= 300 || !data.orderId) return fail("server", data.message || data.error || "Could not place the order. Please try again.");
  const total = typeof data.amountPaise === "number" ? data.amountPaise / 100 : input.total;

  if (input.payment_method === "cod") {
    if (!data.cod) return fail("server", "Could not place the order. Please try again.");
    return { id: data.orderId, order_number: data.orderNumber ?? "", total, status: "cod_pending" };
  }

  const paid = await pay(data.orderId, input.description, { name: profile.full_name, email, contact: digits(profile.mobile) });
  // The money has moved now, so whatever happens next the customer is told the order is in.
  const id = await verify(paid);
  const row = id ? (await sb.from("customer_orders").select("order_number").eq("id", id).maybeSingle()).data : null;
  return { id: id ?? paid.razorpay_order_id, order_number: (row as { order_number?: string } | null)?.order_number ?? "", total, status: id ? "paid" : "confirming" };
}
