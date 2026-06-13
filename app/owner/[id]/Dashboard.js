"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";

export default function Dashboard({ shop, initialOrders }) {
  const [orders, setOrders] = useState(initialOrders || []);
  const [flash, setFlash] = useState(null);
  const [qr, setQr] = useState(null);
  const [custUrl, setCustUrl] = useState("");
  const seen = useRef(new Set((initialOrders || []).map((o) => o.ticket)));
  const published = shop.status === "published";

  useEffect(() => {
    const url = `${window.location.origin}/r/${shop.id}`;
    setCustUrl(url);
    QRCode.toDataURL(url, { width: 240, margin: 1 }).then(setQr).catch(() => {});
  }, [shop.id]);

  // Poll for live orders.
  useEffect(() => {
    const tick = async () => {
      try {
        const r = await fetch(`/api/orders/${shop.id}`, { cache: "no-store" });
        const d = await r.json();
        if (Array.isArray(d.orders)) {
          const fresh = d.orders.find((o) => !seen.current.has(o.ticket));
          if (fresh) {
            d.orders.forEach((o) => seen.current.add(o.ticket));
            setFlash(fresh.ticket);
            setTimeout(() => setFlash(null), 2500);
          }
          setOrders(d.orders);
        }
      } catch {}
    };
    const iv = setInterval(tick, 3000);
    return () => clearInterval(iv);
  }, [shop.id]);

  async function act(ticket, status) {
    setOrders((os) => os.map((o) => (o.ticket === ticket ? { ...o, status } : o)));
    await fetch("/api/order/status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shopId: shop.id, ticket, status }),
    });
  }

  const news = orders.filter((o) => o.status === "new");
  const prep = orders.filter((o) => o.status === "accepted");
  const done = orders.filter((o) => o.status === "done");
  const rejected = orders.filter((o) => o.status === "rejected");
  const revenue = orders
    .filter((o) => o.status === "accepted" || o.status === "done")
    .reduce((s, o) => s + (o.total || 0), 0);

  return (
    <main className="mx-auto max-w-2xl px-5 py-8">
      <a href="/" className="text-sm text-neutral-500">← Discover</a>
      <div className="mt-2 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-black">{shop.shopName}</h1>
          <span
            className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${
              published ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"
            }`}
          >
            {published ? "● Live" : "● Draft — not visible yet"}
          </span>
        </div>
        <a
          href={`/owner/${shop.id}/edit`}
          className="rounded-lg border border-neutral-300 px-3 py-2 text-sm font-semibold"
        >
          Edit menu &amp; info
        </a>
      </div>

      {!published ? (
        <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-center">
          <p className="font-semibold text-amber-800">Almost there!</p>
          <p className="mt-1 text-sm text-amber-700">
            Confirm your menu to go live and start taking orders.
          </p>
          <a
            href={`/owner/${shop.id}/edit`}
            className="mt-3 inline-block rounded-xl bg-orange-600 px-5 py-2.5 font-bold text-white"
          >
            Review &amp; publish →
          </a>
        </div>
      ) : (
        <section className="mt-5 flex items-center gap-4 rounded-2xl border border-neutral-200 bg-white p-4">
          {qr && <img src={qr} alt="QR" className="h-24 w-24" />}
          <div className="min-w-0">
            <p className="text-sm font-semibold">Your customer link</p>
            <a href={custUrl} className="block truncate text-sm text-orange-600 underline">
              {custUrl}
            </a>
            <p className="mt-1 text-xs text-neutral-400">Print the QR — customers scan &amp; order.</p>
          </div>
        </section>
      )}

      {/* Live orders */}
      <div className="mt-7 flex items-center justify-between">
        <h2 className="font-bold">Orders</h2>
        <span className="flex items-center gap-1.5 text-xs text-neutral-500">
          <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-green-500" /> Live
          · ${revenue.toFixed(2)} earned
        </span>
      </div>

      <Section title={`New (${news.length})`} empty="No new orders.">
        {news.map((o) => (
          <OrderCard key={o.ticket} o={o} flash={flash === o.ticket}>
            <button onClick={() => act(o.ticket, "rejected")} className="rounded-lg border border-red-300 px-4 py-2 text-sm font-bold text-red-600">
              Reject
            </button>
            <button onClick={() => act(o.ticket, "accepted")} className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-bold text-white">
              Accept
            </button>
          </OrderCard>
        ))}
      </Section>

      <Section title={`Preparing (${prep.length})`} empty="Nothing in the kitchen.">
        {prep.map((o) => (
          <OrderCard key={o.ticket} o={o}>
            <button onClick={() => act(o.ticket, "done")} className="rounded-lg bg-green-600 px-4 py-2 text-sm font-bold text-white">
              Mark done
            </button>
          </OrderCard>
        ))}
      </Section>

      {done.length > 0 && (
        <Section title={`Completed (${done.length})`}>
          {done.map((o) => (
            <OrderCard key={o.ticket} o={o} muted />
          ))}
        </Section>
      )}

      {rejected.length > 0 && (
        <Section title={`Declined (${rejected.length})`}>
          {rejected.map((o) => (
            <OrderCard key={o.ticket} o={o} muted />
          ))}
        </Section>
      )}
    </main>
  );
}

function Section({ title, empty, children }) {
  const has = Array.isArray(children) ? children.length > 0 : !!children;
  return (
    <div className="mt-5">
      <p className="mb-2 text-sm font-semibold text-neutral-500">{title}</p>
      {has ? <ul className="space-y-2">{children}</ul> : empty ? (
        <p className="rounded-xl border border-dashed border-neutral-200 p-4 text-center text-sm text-neutral-300">
          {empty}
        </p>
      ) : null}
    </div>
  );
}

function OrderCard({ o, flash, muted, children }) {
  return (
    <li
      className={`rounded-xl border bg-white p-4 transition ${
        flash ? "border-orange-500 ring-2 ring-orange-300" : "border-neutral-200"
      } ${muted ? "opacity-60" : ""}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-lg font-black text-orange-600">#{o.ticket}</span>
        <span className="font-bold">${(o.total || 0).toFixed(2)}</span>
      </div>
      <ul className="mt-1 text-sm text-neutral-700">
        {(o.items || []).map((it, i) => (
          <li key={i}>
            <span className="font-semibold">{it.count}×</span> {it.name}
          </li>
        ))}
      </ul>
      {children && <div className="mt-3 flex justify-end">{children}</div>}
    </li>
  );
}
