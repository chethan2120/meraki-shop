"use client";

import Link from "next/link";
import { useState } from "react";
import { dispatchFailed, getShipping, listEnquiries, listOrders, listSales, rupees, toShip, walletEmpty, when } from "@/lib/admin";
import { listItems } from "@/lib/adminContent";
import { displayName } from "@/lib/catalog";
import { counts, dateKey, groupBy, monthsSince, startOf, sumUp } from "@/lib/sales";
import { MonthPicker } from "@/components/admin/MonthPicker";
import { Badge, ErrorNote, Loading, PageHead, Stat, useLoad } from "@/components/admin/ui";
import { useAdmin } from "@/components/admin/AdminShell";
import { ArrowRight } from "@/components/ui/Icons";

async function overview() {
  const [orders, sales, enquiries, products, shipping] = await Promise.all([listOrders(false), listSales(), listEnquiries(), listItems(), getShipping()]);
  return { orders, sales: sales.filter(counts), enquiries, products, shipping };
}

export default function AdminHome() {
  const { email } = useAdmin();
  const { data, error, loading, reload } = useLoad(overview);

  const now = new Date();
  const [picked, setPicked] = useState<Date | null>(null); // the month on the sales card; none picked is this month
  const month = picked ?? startOf("month", now);
  const sales = data?.sales ?? [];
  const today = sumUp(groupBy("day", sales).get(dateKey(startOf("day", now))) ?? []);
  const inMonth = sumUp(groupBy("month", sales).get(dateKey(month)) ?? []);
  const live = (data?.orders ?? []).filter(counts);
  const toPack = live.filter(toShip);
  const stuck = live.filter(dispatchFailed);
  const codWaiting = toPack.filter((o) => o.payment_status === "cod" && !o.cod_confirmed_at);
  const newEnquiries = (data?.enquiries ?? []).filter((e) => e.status === "new");
  const low = (data?.products ?? []).filter((p) => p.on && (p.row?.stock_qty ?? 0) <= 5);

  const TASKS = [
    { href: "/admin/orders?show=pack", title: "Pack and send orders", note: toPack.length ? `${toPack.length} waiting` : "Nothing waiting" },
    { href: "/admin/enquiries", title: "Answer customers", note: newEnquiries.length ? `${newEnquiries.length} new` : "All answered" },
    { href: "/admin/products", title: "Change a price or stock", note: "Sizes, prices, sold out" },
    { href: "/admin/products/new", title: "Add a perfume", note: "Photos, notes and price" },
    { href: "/admin/home", title: "Change the home page", note: "Slides, categories, offers" },
    { href: "/admin/coupons", title: "Make a coupon", note: "A code for a % discount" },
  ];

  return (
    <div className="space-y-10">
      <PageHead
        eyebrow={now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
        title={<>Good {now.getHours() < 12 ? "morning" : now.getHours() < 17 ? "afternoon" : "evening"}, <em className="text-gold-deep">Meraki</em></>}
        help={<>Signed in as {email}. Here is the store at a glance.</>}
      >
        <button onClick={reload} className="btn btn-outline btn-sm">Refresh</button>
      </PageHead>

      {loading && !data ? <Loading label="Loading the store" /> : error ? <ErrorNote error={error} retry={reload} /> : data && (
        <>
          {!!stuck.length && (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-4 border-l-2 border-danger bg-[#f8ece8] px-5 py-4">
              <p className="max-w-2xl text-[0.92rem] leading-relaxed text-danger">
                <strong>{stuck.length === 1 ? "1 order was not dispatched." : `${stuck.length} orders were not dispatched.`}</strong>{" "}
                {stuck.some(walletEmpty) ? "Your Shiprocket wallet needs a recharge before a courier can be booked." : "Shiprocket gave a reason for each one."}
              </p>
              <Link href="/admin/orders?show=problem" className="btn btn-outline btn-sm">Open orders</Link>
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="To pack" value={toPack.length} note={codWaiting.length ? `${codWaiting.length} COD to confirm first` : "Paid or COD, not shipped yet"} tone={toPack.length ? "gold" : undefined} to="/admin/orders?show=pack" says="Open the orders to pack" />
            <Stat label="Orders today" value={today.orders} note={rupees(today.total)} to="/admin/orders?show=today" says="Open today's orders" />
            <Stat
              label={`Sales in ${month.toLocaleDateString("en-IN", { month: "long" })}`}
              value={rupees(inMonth.total)}
              note={`${inMonth.orders} ${inMonth.orders === 1 ? "order" : "orders"}, cancelled left out`}
              to={`/admin/reports?by=day&at=${dateKey(month)}`}
              says="Open the sales report for this month"
              control={<MonthPicker label="Month of sales to show" value={month} months={monthsSince(sales, now)} onChange={setPicked} className="w-full" />}
            />
            <Stat label="New enquiries" value={newEnquiries.length} note="Not answered yet" tone={newEnquiries.length ? "alert" : undefined} to="/admin/enquiries" says="Open the new enquiries" />
          </div>

          <section aria-labelledby="tasks">
            <h2 id="tasks" className="display text-[1.5rem]">What would you like to do?</h2>
            <ul className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
              {TASKS.map((t) => (
                <li key={t.title}>
                  <Link href={t.href} className="panel group flex h-full flex-col justify-between gap-4 p-4 transition-colors duration-300 hover:border-ink sm:flex-row sm:items-center sm:p-5">
                    <span>
                      <span className="block font-semibold leading-snug text-ink">{t.title}</span>
                      <span className="mt-1 block text-[0.8rem] text-muted">{t.note}</span>
                    </span>
                    <ArrowRight size={16} className="shrink-0 text-gold-deep transition-transform duration-500 group-hover:translate-x-1" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
            <section className="panel p-6 sm:p-7">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="display text-[1.5rem]">Latest orders</h2>
                <Link href="/admin/orders" className="link-lux text-[0.7rem] uppercase tracking-[0.2em]">All orders <ArrowRight size={13} /></Link>
              </div>
              {!data.orders.length ? <p className="mt-6 text-ink-soft">No orders yet.</p> : (
                <ul className="mt-4 divide-y divide-line">
                  {data.orders.slice(0, 6).map((o) => (
                    <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 sm:flex-nowrap">
                      <span className="min-w-0">
                        <span className="block truncate text-ink">{o.ship_name || "—"} <span className="text-muted">· {o.product_name}{o.size_label ? ` ${o.size_label}` : ""}</span></span>
                        <span className="text-[0.78rem] text-muted">{o.order_number || o.id.slice(0, 8)} · {when(o.created_at)}</span>
                      </span>
                      <span className="flex items-center gap-3">
                        <span className="tabular-nums text-ink">{rupees(o.amount_paise)}</span>
                        <Badge tone={o.payment_status === "paid" ? "green" : "amber"}>{o.payment_status === "paid" ? "Paid" : "COD"}</Badge>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="panel p-6 sm:p-7">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="display text-[1.5rem]">Stock to watch</h2>
                <Link href="/admin/products" className="link-lux text-[0.7rem] uppercase tracking-[0.2em]">Products <ArrowRight size={13} /></Link>
              </div>
              {!low.length ? <p className="mt-6 text-ink-soft">Every product on the website has more than 5 in stock.</p> : (
                <ul className="mt-4 divide-y divide-line">
                  {low.map((p) => (
                    <li key={p.slug} className="flex items-center justify-between gap-3 py-3">
                      <span className="truncate text-ink">{displayName(p.view)}</span>
                      <Badge tone={(p.row?.stock_qty ?? 0) <= 0 ? "red" : "amber"}>{(p.row?.stock_qty ?? 0) <= 0 ? "Sold out" : `${p.row?.stock_qty} left`}</Badge>
                    </li>
                  ))}
                </ul>
              )}
              <div className="gold-rule my-6" />
              <p className="text-[0.9rem]"><Link href="/admin/shipping" className="ulink text-ink">Dispatch is {data.shipping.autoDispatch ? "automatic" : "manual"}: change it, the shipping fee or COD</Link></p>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
