"use client";

import { useEffect, useRef, useState } from "react";
import { getCustomerId, ensureNotifyPermission, notify, STATUS_META } from "../../lib/customer";

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const prev = useRef({}); // ticketKey -> last status seen

  useEffect(() => {
    ensureNotifyPermission();
    const cid = getCustomerId();
    const poll = async () => {
      try {
        const r = await fetch(`/api/my-orders?customerId=${cid}`, { cache: "no-store" });
        const d = await r.json();
        const list = d.orders || [];
        // notify on any status change while this page is open
        for (const o of list) {
          const key = `${o.shopId}#${o.ticket}`;
          const was = prev.current[key];
          if (was && was !== o.status) {
            if (o.status === "accepted")
              notify(`Order #${o.ticket} accepted! 👨‍🍳`, `${o.shopName} is preparing your food.`);
            if (o.status === "done")
              notify(`Order #${o.ticket} is ready! 🎉`, `Collect it from ${o.shopName}.`);
            if (o.status === "rejected")
              notify(`Order #${o.ticket} was declined 😔`, `${o.shopName} couldn't take this order.`);
          }
          prev.current[key] = o.status;
        }
        setOrders(list);
      } catch {}
      setLoaded(true);
    };
    poll();
    const iv = setInterval(poll, 3000);
    return () => clearInterval(iv);
  }, []);

  const active = orders.filter((o) => o.status === "new" || o.status === "accepted");
  const past = orders.filter((o) => o.status === "done" || o.status === "rejected");

  return (
    <main className="mx-auto max-w-md px-5 py-8">
      <a href="/" className="text-sm text-neutral-500">← Discover</a>
      <h1 className="mb-1 mt-3 text-2xl font-black">My orders</h1>
      <p className="mb-5 flex items-center gap-1.5 text-xs text-neutral-400">
        <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-green-500" /> Live updates
      </p>

      {!loaded ? (
        <p className="py-16 text-center text-neutral-400">Loading…</p>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 p-10 text-center text-neutral-400">
          No orders yet. <a href="/" className="text-orange-600 underline">Find some food →</a>
        </div>
      ) : (
        <>
          {active.length > 0 && (
            <ul className="space-y-3">
              {active.map((o) => (
                <OrderRow key={`${o.shopId}-${o.ticket}`} o={o} />
              ))}
            </ul>
          )}
          {past.length > 0 && (
            <>
              <p className="mb-2 mt-7 text-sm font-semibold text-neutral-500">Past orders</p>
              <ul className="space-y-3">
                {past.map((o) => (
                  <OrderRow key={`${o.shopId}-${o.ticket}`} o={o} muted />
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </main>
  );
}

function OrderRow({ o, muted }) {
  const meta = STATUS_META[o.status] || STATUS_META.new;
  return (
    <li className={`rounded-2xl border border-neutral-200 bg-white p-4 ${muted ? "opacity-60" : ""}`}>
      <div className="flex items-center justify-between">
        <div>
          <a href={`/r/${o.shopId}`} className="font-bold">{o.shopName}</a>
          <p className="text-xs text-neutral-400">Queue #{o.ticket}</p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            o.status === "done"
              ? "bg-green-100 text-green-700"
              : o.status === "accepted"
              ? "bg-orange-100 text-orange-700"
              : o.status === "rejected"
              ? "bg-red-100 text-red-700"
              : "bg-neutral-100 text-neutral-600"
          }`}
        >
          {meta.emoji} {meta.label}
        </span>
      </div>
      <ul className="mt-2 text-sm text-neutral-600">
        {(o.items || []).map((it, i) => (
          <li key={i}>
            <span className="font-semibold">{it.count}×</span> {it.name}
          </li>
        ))}
      </ul>
      <p className="mt-1 text-right text-sm font-bold">${(o.total || 0).toFixed(2)}</p>
    </li>
  );
}
