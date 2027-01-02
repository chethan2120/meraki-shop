"use client";

/**
 * Admin portal data (browser only). Every call runs as the signed-in admin: Supabase's row rules
 * (public.is_admin(), migration 038) refuse anyone who is not listed in public.admin_users, so these
 * functions hold no secret and a customer who opens /admin can read or change nothing.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import { BACKEND_LIVE } from "./api";
import { SALE_COLUMNS, type Sale } from "./sales";

type Backend = typeof import("./meraki-backend");
let backendModule: Promise<Backend> | null = null;

export async function sb(): Promise<SupabaseClient> {
  if (!BACKEND_LIVE) throw new Error("The store's database is not connected on this copy of the site.");
  backendModule ??= import("./meraki-backend");
  return (await backendModule).getSupabase();
}

export const msg = (e: { message?: string } | null, fallback: string) => new Error(e?.message || fallback);

/**
 * Runs a change and makes sure a row was really changed. When the database's rules refuse a change (the admin's
 * sign-in ran out, say) it answers "0 rows" rather than an error, which would otherwise look like a save.
 */
export async function change(
  query: PromiseLike<{ data: unknown[] | null; error: { message: string; code?: string } | null }>,
  fallback: string,
  duplicate = "A coupon with that code already exists.",
): Promise<void> {
  const { data, error } = await query;
  if (error) throw new Error(error.code === "23505" ? duplicate : error.message || fallback);
  if (!data?.length) throw new Error("Nothing was saved. Sign out, sign in again as an admin, and retry.");
}

/* ---------- sign-in ---------- */

export type AdminSession = { email: string; isAdmin: boolean } | null;

export async function getAdminSession(): Promise<AdminSession> {
  const client = await sb();
  const { data } = await client.auth.getSession();
  const email = data.session?.user.email;
  if (!email) return null;
  const { data: ok, error } = await client.rpc("is_admin");
  return { email, isAdmin: !error && ok === true };
}

export async function adminSignIn(email: string, password: string): Promise<AdminSession> {
  const client = await sb();
  const { error } = await client.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw new Error(/invalid/i.test(error.message) ? "Email or password is incorrect." : error.message);
  return getAdminSession();
}

export async function adminSignOut(): Promise<void> {
  await (await sb()).auth.signOut();
}

/** Tells the website to show what was just saved right away (it otherwise refreshes within a minute). */
export async function refreshWebsite(): Promise<void> {
  const client = await sb();
  const token = (await client.auth.getSession()).data.session?.access_token;
  if (!token) return;
  await fetch("/api/admin/refresh", { method: "POST", headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
}

/* ---------- orders ---------- */

export const FULFILMENT = [
  ["order_placed", "Order placed"],
  ["processing", "Processing"],
  ["packed", "Packed"],
  ["shipped", "Shipped"],
  ["out_for_delivery", "Out for delivery"],
  ["delivered", "Delivered"],
  ["cancelled", "Cancelled"],
  ["returned", "Returned"],
] as const;
export type Fulfilment = (typeof FULFILMENT)[number][0];

export type AdminOrder = {
  id: string;
  order_number: string | null;
  created_at: string;
  paid_at: string | null;
  product_name: string;
  product_slug: string;
  size_label: string | null;
  quantity: number | null;
  amount_paise: number;
  unit_price_paise: number | null;
  discount_paise: number | null;
  shipping_paise: number | null;
  coupon_code: string | null;
  payment_status: "pending" | "paid" | "failed" | "cod" | null;
  payment_method: string | null;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  fulfilment_status: Fulfilment;
  fulfilment_note: string | null;
  ship_name: string | null;
  ship_phone: string | null;
  ship_email: string | null;
  ship_line1: string | null;
  ship_line2: string | null;
  ship_city: string | null;
  ship_state: string | null;
  ship_pincode: string | null;
  cod_confirmed_at: string | null;
  shiprocket_order_id: number | null;
  shiprocket_error: string | null;
  awb_code: string | null;
  courier_name: string | null;
  tracking_url: string | null;
  label_url: string | null;
  shipping_status: string | null;
  expected_delivery: string | null;
  dispatch_delayed: boolean | null;
};

/**
 * The latest 300 orders, and every older one that is still to be packed, newest first. Checkouts that were never paid
 * are left out unless asked for. `wanted` is the id of an order that must be in the list, however old it is.
 */
export async function listOrders(includeUnpaid: boolean, wanted?: string | null): Promise<AdminOrder[]> {
  const client = await sb();
  const orders = () => client.from("customer_orders").select("*");
  const newest = (q: ReturnType<typeof orders>) => q.order("created_at", { ascending: false });
  const settled = ["paid", "cod"];
  const [latest, waiting, one] = await Promise.all([
    newest(includeUnpaid ? orders() : orders().in("payment_status", settled)).limit(300),
    newest(orders().in("payment_status", settled).in("fulfilment_status", TO_SHIP)),
    wanted ? orders().eq("id", wanted) : null,
  ]);
  if (latest.error || waiting.error) throw msg(latest.error ?? waiting.error, "Could not load orders.");
  // an id that is not one (a mistyped address) finds nothing, and the page says so
  const all = new Map([...latest.data, ...waiting.data, ...(one?.data ?? [])].map((o: AdminOrder) => [o.id, o]));
  return [...all.values()].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}

/** Every paid or cash-on-delivery order since the shop opened, newest first, with only what the sales figures need. */
export async function listSales(): Promise<Sale[]> {
  const client = await sb();
  const all: Sale[] = [];
  // The database hands out at most 1,000 rows at a time. Its count only saves the last, empty request: without one,
  // this reads on until nothing comes back, so a sum can never quietly miss orders.
  for (;;) {
    const { data, error, count } = await client
      .from("customer_orders")
      .select(SALE_COLUMNS, { count: "exact" })
      .in("payment_status", ["paid", "cod"])
      .order("created_at", { ascending: false })
      .order("id")
      .range(all.length, all.length + 999);
    if (error) throw msg(error, "Could not load the sales.");
    all.push(...((data ?? []) as Sale[]));
    if (!data?.length || all.length === count) return all;
  }
}

/** Paid or COD, and not on its way yet. */
const TO_SHIP: Fulfilment[] = ["order_placed", "processing", "packed"];
export const toShip = (o: AdminOrder) => TO_SHIP.includes(o.fulfilment_status) && (o.payment_status === "paid" || o.payment_status === "cod");

/** Shiprocket refused this order (an empty wallet, a PIN code it can't reach…) and no courier has it. */
export const dispatchFailed = (o: AdminOrder) => toShip(o) && !o.awb_code && !!o.shiprocket_error;
export const walletEmpty = (o: AdminOrder) => /wallet|recharge/i.test(o.shiprocket_error ?? "");

/** The server's half-hourly job leaves older orders alone, so nothing from long ago ships by surprise. */
export const AUTO_DISPATCH_DAYS = 14;
export const tooOldForAuto = (o: Pick<AdminOrder, "created_at">) => Date.now() - new Date(o.created_at).getTime() > AUTO_DISPATCH_DAYS * 86400e3;

/** Orders with no courier that automatic dispatch would book: the same ones the server's job picks up. */
export async function countAwaitingCourier(): Promise<number> {
  const { data, error } = await (await sb())
    .from("customer_orders")
    .select("id, payment_method, cod_confirmed_at, shiprocket_order_id")
    .in("payment_status", ["paid", "cod"])
    .in("fulfilment_status", TO_SHIP)
    .is("awb_code", null)
    .not("ship_line1", "is", null)
    .gte("created_at", new Date(Date.now() - AUTO_DISPATCH_DAYS * 86400e3).toISOString());
  if (error) throw msg(error, "Could not count the orders waiting for a courier.");
  type Row = Pick<AdminOrder, "payment_method" | "cod_confirmed_at" | "shiprocket_order_id">;
  return ((data ?? []) as Row[]).filter((o) => o.shiprocket_order_id || o.payment_method !== "cod" || o.cod_confirmed_at).length;
}

export async function setOrderStatus(id: string, status: Fulfilment): Promise<void> {
  await change((await sb()).from("customer_orders").update({ fulfilment_status: status }).eq("id", id).select("id"), "Could not change the status.");
}

export type ShippingAction = "push" | "ship" | "sync" | "check_payment" | "confirm_cod";

/** Shiprocket and payment actions, run on the server by the shipping-admin function (admins only). */
export async function runOrderAction(action: ShippingAction, orderId: string): Promise<string> {
  const client = await sb();
  const token = (await client.auth.getSession()).data.session?.access_token;
  if (!token) throw new Error("Please sign in again.");
  const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL!.replace(/\/$/, "")}/functions/v1/shipping-admin`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! },
    body: JSON.stringify({ action, order_id: orderId }),
  });
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; result?: string };
  if (!res.ok || data.ok === false) throw new Error(data.error || data.result || `The server said no (${res.status}).`);
  return data.result ?? "Done.";
}

/* ---------- products: prices, sizes and stock ---------- */

export type AdminSize = { ml: number | null; size_tier: string | null; flower_count: number | null; price: number };

type SizesRow = { price_aed: number | string; size_ml: number | null; size_tier: string | null; flower_count: number | null; size_options: unknown };
/** The product's own size first, then its extra sizes: the same order the checkout server prices from. */
export function sizesOf(r: SizesRow): AdminSize[] {
  const list: AdminSize[] = [{ ml: r.size_ml, size_tier: r.size_tier, flower_count: r.flower_count, price: Number(r.price_aed) || 0 }];
  for (const o of Array.isArray(r.size_options) ? (r.size_options as Record<string, unknown>[]) : []) {
    list.push({
      ml: typeof o.ml === "number" ? o.ml : null,
      size_tier: typeof o.size_tier === "string" ? o.size_tier : null,
      flower_count: typeof o.flower_count === "number" ? o.flower_count : null,
      price: Number(o.price_aed) || 0,
    });
  }
  return list;
}

/** A product's sizes as its row keeps them: the smallest is the product's own size and price, the others go in size_options. */
export function sizesPatch(sizes: AdminSize[]) {
  const [base, ...rest] = sortedSizes(sizes);
  return {
    price_aed: base.price,
    size_ml: base.ml,
    size_tier: base.size_tier,
    flower_count: base.flower_count,
    size_options: rest.length ? rest.map((s) => ({ ml: s.ml, price_aed: s.price, size_tier: s.size_tier, flower_count: s.flower_count })) : null,
  };
}

function sortedSizes(sizes: AdminSize[]): AdminSize[] {
  const clean = sizes.filter((s) => s.price > 0 && (s.ml || s.size_tier || s.flower_count));
  if (!clean.length) throw new Error("Keep at least one size with a price.");
  return [...clean].sort((a, b) => (a.ml ?? 0) - (b.ml ?? 0));
}

/** Saves a product's sizes and stock. Existing orders are not touched: each keeps the price it was paid at. */
export async function saveProduct(id: string, sizes: AdminSize[], stock: number): Promise<AdminSize[]> {
  const patch = { ...sizesPatch(sizes), stock_qty: Math.max(0, Math.round(stock)) };
  await change((await sb()).from("products").update(patch).eq("id", id).select("id"), "Could not save the product.");
  return sortedSizes(sizes);
}

/* ---------- coupons ---------- */

export type AdminCoupon = { id: string; code: string; discount_percent: number; is_active: boolean; show_in_popup: boolean; created_at: string };

export async function listCoupons(): Promise<AdminCoupon[]> {
  const { data, error } = await (await sb())
    .from("coupons")
    .select("id, code, discount_percent, is_active, show_in_popup, created_at")
    .order("created_at", { ascending: false });
  if (error) throw msg(error, "Could not load coupons.");
  return (data ?? []) as AdminCoupon[];
}

export const couponCode = (raw: string) => raw.trim().toUpperCase().replace(/\s+/g, "");

export async function createCoupon(code: string, percent: number, active: boolean): Promise<void> {
  await change(
    (await sb()).from("coupons").insert({ code: couponCode(code), discount_percent: percent, is_active: active, show_in_popup: false }).select("id"),
    "Could not add the coupon.",
  );
}

export async function updateCoupon(id: string, patch: Partial<Pick<AdminCoupon, "code" | "discount_percent" | "is_active">>): Promise<void> {
  const payload = { ...patch, ...(patch.code !== undefined ? { code: couponCode(patch.code) } : {}) };
  await change((await sb()).from("coupons").update(payload).eq("id", id).select("id"), "Could not save the coupon.");
}

export async function deleteCoupon(id: string): Promise<void> {
  await change((await sb()).from("coupons").delete().eq("id", id).select("id"), "Could not delete the coupon.");
}

/* ---------- shipping, dispatch and cash on delivery (site_settings) ---------- */

/** `autoDispatch`: the server books the courier itself once an order is paid; off, it waits for "Book courier". */
export type AdminShipping = { autoDispatch: boolean; enabled: boolean; fee: number; codEnabled: boolean; codMax: number | null; codConfirm: boolean };

const flag = (v: string | undefined, fallback: boolean) => {
  const t = (v ?? "").trim().toLowerCase();
  if (["true", "1", "on", "yes"].includes(t)) return true;
  if (["false", "0", "off", "no"].includes(t)) return false;
  return fallback;
};

export async function getShipping(): Promise<AdminShipping> {
  const { data, error } = await (await sb())
    .from("site_settings")
    .select("key, value")
    .in("key", ["ship_auto_dispatch", "shipping_enabled", "shipping_fee_rupees", "cod_enabled", "cod_max_order_rupees", "cod_requires_confirmation"]);
  if (error) throw msg(error, "Could not load the shipping settings.");
  const m = Object.fromEntries((data ?? []).map((r: { key: string; value: string | null }) => [r.key, r.value ?? ""]));
  const fee = Number(m.shipping_fee_rupees);
  const max = Number(m.cod_max_order_rupees);
  return {
    autoDispatch: flag(m.ship_auto_dispatch, true),
    enabled: flag(m.shipping_enabled, true),
    fee: m.shipping_fee_rupees !== undefined && m.shipping_fee_rupees !== "" && Number.isFinite(fee) && fee >= 0 ? fee : 80,
    codEnabled: flag(m.cod_enabled, false),
    codMax: m.cod_max_order_rupees && Number.isFinite(max) && max > 0 ? max : null,
    codConfirm: flag(m.cod_requires_confirmation, false),
  };
}

export async function saveShipping(s: AdminShipping): Promise<void> {
  const money = (n: number) => String(Math.round(Math.max(0, n) * 100) / 100);
  const rows = [
    { key: "ship_auto_dispatch", value: s.autoDispatch ? "true" : "false" },
    { key: "shipping_enabled", value: s.enabled ? "true" : "false" },
    { key: "shipping_fee_rupees", value: money(s.fee) },
    { key: "cod_enabled", value: s.codEnabled ? "true" : "false" },
    { key: "cod_max_order_rupees", value: s.codMax ? money(s.codMax) : "" },
    { key: "cod_requires_confirmation", value: s.codConfirm ? "true" : "false" },
  ];
  await change((await sb()).from("site_settings").upsert(rows, { onConflict: "key" }).select("key"), "Could not save the shipping settings.");
}

/* ---------- enquiries ---------- */

export const ENQUIRY_STATUS = [
  ["new", "New"],
  ["contacted", "Contacted"],
  ["closed", "Closed"],
] as const;

export type AdminEnquiry = {
  id: string;
  created_at: string;
  source: string | null;
  subject: string | null;
  product_name: string | null;
  product_slug: string | null;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  message: string | null;
  delivery_address: string | null;
  status: string;
};

export async function listEnquiries(): Promise<AdminEnquiry[]> {
  // "buy_now" rows are the older website's checkout notes, not messages: the order itself is under Orders
  const { data, error } = await (await sb()).from("enquiries").select("*").or("source.is.null,source.neq.buy_now").order("created_at", { ascending: false }).limit(1000);
  if (error) throw msg(error, "Could not load enquiries.");
  return (data ?? []) as AdminEnquiry[];
}

export async function setEnquiryStatus(id: string, status: string): Promise<void> {
  await change((await sb()).from("enquiries").update({ status }).eq("id", id).select("id"), "Could not change the status.");
}

export async function deleteEnquiry(id: string): Promise<void> {
  await change((await sb()).from("enquiries").delete().eq("id", id).select("id"), "Could not delete the enquiry.");
}

/* ---------- small helpers for the pages ---------- */

export const rupees = (paise: number | null | undefined) =>
  "₹" + ((paise ?? 0) / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });

export const when = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : "—";

export const sizeText = (s: AdminSize, unit: string | null) =>
  s.ml ? `${s.ml} ${unit || "ml"}` : s.size_tier ? s.size_tier[0].toUpperCase() + s.size_tier.slice(1) : s.flower_count ? `${s.flower_count} flowers` : "One size";
