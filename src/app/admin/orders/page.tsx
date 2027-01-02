"use client";

import clsx from "clsx";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import {
  AUTO_DISPATCH_DAYS, FULFILMENT, dispatchFailed, listOrders, rupees, runOrderAction, setOrderStatus, toShip, tooOldForAuto, walletEmpty, when,
  type AdminOrder, type Fulfilment, type ShippingAction,
} from "@/lib/admin";
import { counts, startOf } from "@/lib/sales";
import { Badge, Empty, ErrorNote, Input, Loading, PageHead, Toggle, useFlash, useLoad } from "@/components/admin/ui";
import { PhoneLink } from "@/components/admin/PhoneLink";
import { Spinner } from "@/components/account/Field";

const label = (s: Fulfilment) => FULFILMENT.find(([k]) => k === s)?.[1] ?? s;

const FILTERS = [
  { key: "all", label: "All", test: () => true },
  { key: "today", label: "Today", test: (o: AdminOrder) => counts(o) && new Date(o.created_at) >= startOf("day", new Date()) },
  { key: "pack", label: "To pack", test: toShip },
  { key: "problem", label: "Not dispatched", test: dispatchFailed },
  { key: "transit", label: "On the way", test: (o: AdminOrder) => o.fulfilment_status === "shipped" || o.fulfilment_status === "out_for_delivery" },
  { key: "delivered", label: "Delivered", test: (o: AdminOrder) => o.fulfilment_status === "delivered" },
  { key: "closed", label: "Cancelled & returned", test: (o: AdminOrder) => o.fulfilment_status === "cancelled" || o.fulfilment_status === "returned" },
] as const;

/**
 * What goes in the parcel. The server keeps a minis pack's chosen perfumes in the size label, as
 * "10 ml · Scents: OSM, 2 × SCARLET". A pack without them says so, so nobody packs a guess.
 */
function parcel(o: AdminOrder) {
  const [size, scents] = (o.size_label ?? "").split(/\s*·\s*Scents:\s*/);
  const isPack = /^meraki-perfume-minis/.test(o.product_slug);
  return { size: size.trim(), scents: scents ? scents.split(/,\s*/).filter(Boolean) : [], missing: isPack && !scents };
}

function paymentBadge(o: AdminOrder) {
  if (o.payment_status === "paid") return <Badge tone="green">Paid online</Badge>;
  if (o.payment_status === "cod") return <Badge tone="amber">{o.cod_confirmed_at ? "COD · confirmed" : "Cash on delivery"}</Badge>;
  if (o.payment_status === "failed") return <Badge tone="red">Payment failed</Badge>;
  return <Badge tone="grey">Not paid</Badge>;
}

function statusBadge(s: Fulfilment) {
  const tone = s === "delivered" ? "green" : s === "cancelled" || s === "returned" ? "red" : s === "shipped" || s === "out_for_delivery" ? "gold" : "ink";
  return <Badge tone={tone}>{label(s)}</Badge>;
}

export default function OrdersPage() {
  return <Suspense fallback={<Loading />}><Orders /></Suspense>;
}

/** Which orders show is in the address: ?show=pack for a list, ?order=<id> for one order (the overview and the report link here). */
function Orders() {
  const params = useSearchParams();
  const only = params.get("order");
  const filter = only ? null : FILTERS.find((f) => f.key === params.get("show")) ?? FILTERS[0];
  const show = (key: string) => window.history.replaceState(null, "", key === "all" ? "/admin/orders" : `/admin/orders?show=${key}`);

  const [unpaid, setUnpaid] = useState(false);
  const { data, setData, error, loading, reload } = useLoad(() => listOrders(unpaid, only), [unpaid, only]);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(only);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data ?? []).filter((o) => (filter ? filter.test(o) : o.id === only)).filter((o) =>
      !q || [o.order_number, o.ship_name, o.ship_phone, o.ship_email, o.product_name, o.ship_city, o.awb_code].some((v) => (v ?? "").toLowerCase().includes(q)),
    );
  }, [data, filter, only, query]);

  const update = (o: AdminOrder) => setData((l) => l?.map((x) => (x.id === o.id ? o : x)) ?? l);

  return (
    <div className="space-y-8">
      <PageHead
        eyebrow="Sales"
        title={<>Orders</>}
        help="Paid and cash-on-delivery orders, newest first. Open one to see the address, change its status or run a Shiprocket action."
      >
        <button onClick={reload} className="btn btn-outline btn-sm">Refresh</button>
      </PageHead>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
          {FILTERS.map((f) => (
            <button key={f.key} onClick={() => show(f.key)} aria-pressed={filter === f} className="chip shrink-0 whitespace-nowrap !px-3.5 !py-2">
              {f.label} <span className="tabular-nums opacity-60">{(data ?? []).filter(f.test).length}</span>
            </button>
          ))}
        </div>
        <Input aria-label="Search orders" placeholder="Name, phone, order no. or AWB" value={query} onChange={(e) => setQuery(e.target.value)} className="w-full sm:w-72 sm:grow" />
      </div>

      {only && (
        <p className="flex flex-wrap items-center justify-between gap-3 border-l-2 border-gold bg-gold-pale/45 px-5 py-3.5 text-[0.92rem] text-ink">
          Showing one order from the sales report.
          <button onClick={() => show("all")} className="btn btn-outline btn-sm">Show all orders</button>
        </p>
      )}

      <div className="panel px-5">
        <Toggle
          on={unpaid}
          onChange={setUnpaid}
          label="Include checkouts that were never paid"
          help="Customers who opened Razorpay and closed it. Use “Check payment” on one if a customer says they did pay."
        />
      </div>

      {loading && !data ? <Loading label="Loading orders" /> : error ? <ErrorNote error={error} retry={reload} /> : !shown.length ? (
        <Empty>{query ? `No order matches “${query}”.` : filter?.key === "today" ? "No orders yet today." : filter?.key === "pack" ? "Nothing to pack. Every order is on its way." : "No orders here yet."}</Empty>
      ) : (
        <ul className="space-y-3">
          {shown.map((o) => (
            <OrderCard key={o.id} order={o} open={open === o.id} onToggle={() => setOpen(open === o.id ? null : o.id)} onChange={update} onReload={reload} />
          ))}
        </ul>
      )}
    </div>
  );
}

function OrderCard({ order: o, open, onToggle, onChange, onReload }: { order: AdminOrder; open: boolean; onToggle: () => void; onChange: (o: AdminOrder) => void; onReload: () => Promise<void> }) {
  const [busy, setBusy] = useState<string | null>(null);
  const flash = useFlash();
  const settled = o.payment_status === "paid" || o.payment_status === "cod";
  const codWaiting = o.payment_status === "cod" && !o.cod_confirmed_at;
  const pack = parcel(o);

  const changeStatus = async (s: Fulfilment) => {
    if ((s === "cancelled" || s === "returned") && !window.confirm(`Mark this order as ${label(s).toLowerCase()}? This only changes its status here. Refund the customer in Razorpay, and cancel the parcel in Shiprocket, yourself.`)) return;
    setBusy("status");
    try {
      await setOrderStatus(o.id, s);
      onChange({ ...o, fulfilment_status: s });
      flash.show(true, `Status: ${label(s)}.`);
    } catch (e) {
      flash.show(false, (e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const act = async (a: ShippingAction) => {
    setBusy(a);
    try {
      const result = await runOrderAction(a, o.id);
      flash.show(true, result);
      await onReload();
    } catch (e) {
      flash.show(false, (e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const actions: { a: ShippingAction; label: string; show: boolean }[] = [
    { a: "check_payment", label: "Check payment with Razorpay", show: o.payment_status === "pending" || o.payment_status === "failed" },
    { a: "confirm_cod", label: "Confirm COD order", show: codWaiting },
    { a: "push", label: o.shiprocket_error ? "Send to Shiprocket again" : "Send to Shiprocket", show: settled && !codWaiting && !o.shiprocket_order_id },
    { a: "ship", label: "Book courier", show: !!o.shiprocket_order_id && !o.awb_code },
    { a: "sync", label: "Refresh tracking", show: !!o.shiprocket_order_id },
  ];

  const address = [o.ship_line1, o.ship_line2, [o.ship_city, o.ship_state].filter(Boolean).join(", "), o.ship_pincode].filter(Boolean).join("\n");

  return (
    <li className={clsx("panel transition-shadow", open && "shadow-[0_18px_40px_-28px_rgb(42_27_20/0.45)]")}>
      <button onClick={onToggle} aria-expanded={open} className="grid w-full gap-3 p-5 text-left sm:grid-cols-[11rem_minmax(0,1fr)_auto] sm:items-center sm:gap-6 sm:p-6">
        <span>
          <span className="block font-mono text-[0.92rem] font-semibold tracking-[0.06em] text-ink">{o.order_number || o.id.slice(0, 8)}</span>
          <span className="mt-1 block text-[0.78rem] text-muted">{when(o.created_at)}</span>
        </span>
        <span className="min-w-0">
          <span className="block truncate text-ink">{o.ship_name || "—"} <span className="text-muted">· {o.ship_city || "—"}</span></span>
          <span className="mt-1 block truncate text-[0.85rem] text-ink-soft">{o.product_name}{pack.size ? ` · ${pack.size}` : ""}</span>
        </span>
        <span className="flex flex-wrap items-center gap-2 sm:justify-end">
          <span className="display mr-2 text-[1.25rem] tabular-nums">{rupees(o.amount_paise)}</span>
          {paymentBadge(o)}
          {statusBadge(o.fulfilment_status)}
          {dispatchFailed(o) ? <Badge tone="red">Not dispatched</Badge> : toShip(o) && o.shiprocket_order_id && !o.awb_code && <Badge tone="amber">No courier yet</Badge>}
          {o.dispatch_delayed && <Badge tone="red">Pickup late</Badge>}
        </span>
      </button>

      {open && (
        <div className="grid gap-8 border-t border-line p-5 sm:p-6 lg:grid-cols-3">
          <section className="bg-gold-pale/45 px-5 py-4 lg:col-span-3">
            <h3 className="field-label">Pack</h3>
            {/* a cart of several items: its name already says how many of each */}
            <p className="mt-2 text-ink">{o.quantity && o.quantity > 1 && !/^\d+ items$/.test(o.size_label ?? "") ? `${o.quantity} × ` : ""}{o.product_name}{pack.size ? ` · ${pack.size}` : ""}</p>
            {!!pack.scents.length && <p className="mt-1.5 font-semibold text-ink">{pack.scents.join(" · ")}</p>}
            {pack.missing && <p className="mt-1.5 text-[0.9rem] text-danger">The perfumes chosen for this pack were not saved with the order. Ask the customer before you pack it.</p>}
          </section>
          <section>
            <h3 className="field-label">Ship to</h3>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-ink">{o.ship_name}{"\n"}{address}</p>
            <div className="mt-3 space-y-1.5 text-[0.9rem]">
              <PhoneLink phone={o.ship_phone} name={o.ship_name} className="ulink block w-fit text-ink" />
              {o.ship_email && <a href={`mailto:${o.ship_email}`} className="ulink block w-fit break-all text-ink-soft">{o.ship_email}</a>}
            </div>
          </section>

          <section>
            <h3 className="field-label">Payment</h3>
            <dl className="mt-3 space-y-1.5 text-[0.9rem]">
              <Line k="Product" v={rupees(o.unit_price_paise ?? o.amount_paise)} />
              {!!o.discount_paise && <Line k={`Coupon ${o.coupon_code ?? ""}`} v={`− ${rupees(o.discount_paise)}`} />}
              <Line k="Shipping" v={rupees(o.shipping_paise)} />
              <Line k="Total" v={rupees(o.amount_paise)} strong />
            </dl>
            <p className="mt-3 text-[0.78rem] leading-relaxed text-muted">
              {o.payment_method === "cod" ? "Cash on delivery" : "Razorpay"}
              {o.paid_at && ` · paid ${when(o.paid_at)}`}
              {o.razorpay_payment_id && <><br />Payment {o.razorpay_payment_id}</>}
            </p>
          </section>

          <section>
            <h3 className="field-label">Delivery</h3>
            <label className="mt-3 block">
              <span className="sr-only">Order status</span>
              <select value={o.fulfilment_status} disabled={busy !== null} onChange={(e) => changeStatus(e.target.value as Fulfilment)} className="field-box !py-2.5">
                {FULFILMENT.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            </label>
            <dl className="mt-3 space-y-1.5 text-[0.85rem]">
              {o.courier_name && <Line k="Courier" v={o.courier_name} />}
              {o.awb_code && <Line k="AWB" v={o.awb_code} />}
              {o.shipping_status && <Line k="Shiprocket" v={o.shipping_status} />}
              {o.expected_delivery && <Line k="Expected" v={o.expected_delivery} />}
            </dl>
            <p className="mt-2 flex flex-wrap gap-4 text-[0.85rem]">
              {o.tracking_url && <a href={o.tracking_url} target="_blank" rel="noopener noreferrer" className="ulink text-gold-deep">Tracking page</a>}
              {o.label_url && <a href={o.label_url} target="_blank" rel="noopener noreferrer" className="ulink text-gold-deep">Shipping label</a>}
            </p>
            {o.shiprocket_error && <p className="mt-3 border-l-2 border-danger bg-[#f8ece8] px-3 py-2 text-[0.8rem] text-danger">Shiprocket: {o.shiprocket_error}</p>}
            {dispatchFailed(o) && walletEmpty(o) && <p className="mt-2 text-[0.8rem] text-ink-soft">Add money to your Shiprocket wallet, then press “{o.shiprocket_order_id ? "Book courier" : "Send to Shiprocket again"}”.</p>}
            {toShip(o) && !o.awb_code && tooOldForAuto(o) && <p className="mt-2 text-[0.8rem] text-ink-soft">Older than {AUTO_DISPATCH_DAYS} days, so automatic dispatch leaves it alone. Send it yourself with the button below.</p>}
          </section>

          <div className="flex flex-wrap items-center gap-3 lg:col-span-3">
            {actions.filter((x) => x.show).map((x) => (
              <button key={x.a} onClick={() => act(x.a)} disabled={busy !== null} className="btn btn-outline btn-sm">
                {busy === x.a ? <span className="flex items-center gap-2"><Spinner /> Working</span> : x.label}
              </button>
            ))}
            {flash.node}
          </div>
        </div>
      )}
    </li>
  );
}

function Line({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className={clsx("flex justify-between gap-4", strong && "border-t border-line pt-1.5 font-semibold text-ink")}>
      <dt className="text-ink-soft">{k}</dt>
      <dd className="tabular-nums text-ink">{v}</dd>
    </div>
  );
}
