"use client";

import { useEffect, useRef, useState } from "react";
import { getCustomerId, ensureNotifyPermission, notify, STATUS_META } from "../../../lib/customer";

export default function Storefront({ shop }) {
  const heroUrl = `/api/image/${shop.id}?kind=hero`;
  const photoUrl = `/api/image/${shop.id}?kind=photo`;

  const [qty, setQty] = useState({});
  const [ticket, setTicket] = useState(null);
  const [placing, setPlacing] = useState(false);
  const [orderStatus, setOrderStatus] = useState("new");
  const [placedTotal, setPlacedTotal] = useState(0);
  const prevStatus = useRef("new");

  // Track the placed order's status live; notify when the owner accepts/finishes.
  useEffect(() => {
    if (!ticket) return;
    const cid = getCustomerId();
    const poll = async () => {
      try {
        const r = await fetch(`/api/my-orders?customerId=${cid}`, { cache: "no-store" });
        const d = await r.json();
        const mine = (d.orders || []).find((o) => o.shopId === shop.id && o.ticket === ticket);
        if (mine && mine.status !== prevStatus.current) {
          if (mine.status === "accepted")
            notify(`Order #${ticket} accepted! 👨‍🍳`, `${shop.shopName} is preparing your food.`);
          if (mine.status === "done")
            notify(`Order #${ticket} is ready! 🎉`, `Collect it from ${shop.shopName}.`);
          if (mine.status === "rejected")
            notify(`Order #${ticket} was declined 😔`, `${shop.shopName} couldn't take this order.`);
          prevStatus.current = mine.status;
          setOrderStatus(mine.status);
        }
      } catch {}
    };
    poll();
    const iv = setInterval(poll, 3000);
    return () => clearInterval(iv);
  }, [ticket, shop.id, shop.shopName]);
  const [heroSrc, setHeroSrc] = useState(shop.hasHero ? heroUrl : null);
  const [heroLoading, setHeroLoading] = useState(!shop.hasHero && !shop.heroFailed);

  // Lazily generate the AI hero banner (SenseNova U1 Fast) once per shop.
  useEffect(() => {
    if (shop.hasHero || shop.heroFailed) return;
    let alive = true;
    fetch("/api/hero", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shopId: shop.id }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (alive && d.heroImage) setHeroSrc(`${heroUrl}&v=1`);
      })
      .catch(() => {})
      .finally(() => alive && setHeroLoading(false));
    return () => {
      alive = false;
    };
  }, [shop.id, shop.hasHero, shop.heroFailed]);

  function bump(i, delta) {
    setQty((q) => ({ ...q, [i]: Math.max(0, (q[i] || 0) + delta) }));
  }

  const lines = shop.items
    .map((it, i) => ({ ...it, i, count: qty[i] || 0 }))
    .filter((l) => l.count > 0);
  const total = lines.reduce((s, l) => s + l.price * l.count, 0);
  const totalItems = lines.reduce((s, l) => s + l.count, 0);

  async function order() {
    setPlacing(true);
    try {
      const res = await fetch(`/api/order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shopId: shop.id,
          items: lines.map((l) => ({ name: l.name, count: l.count, price: l.price })),
          total,
          customerId: getCustomerId(),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setPlacedTotal(total);
        prevStatus.current = "new";
        setOrderStatus("new");
        setTicket(data.ticket);
        ensureNotifyPermission(); // ask for push permission at a natural moment
      }
    } finally {
      setPlacing(false);
    }
  }

  if (ticket && orderStatus === "rejected") {
    return (
      <main className="mx-auto max-w-md px-5 py-16 text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
          {shop.shopName}
        </p>
        <div className="mt-6 rounded-3xl border-2 border-dashed border-red-300 bg-white p-8">
          <p className="text-5xl">❌</p>
          <p className="mt-2 text-lg font-bold text-red-600">Order #{ticket} declined</p>
          <p className="mt-1 text-sm text-neutral-500">
            Sorry — the kitchen couldn't take this order. You haven't been charged.
          </p>
        </div>
        <a href={`/r/${shop.id}`} onClick={() => setTicket(null)} className="mt-6 inline-block rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-bold text-white">
          Try another order
        </a>
        <a href="/" className="mt-3 block text-sm text-orange-600 underline">Discover other food</a>
      </main>
    );
  }

  if (ticket) {
    const steps = ["new", "accepted", "done"];
    const idx = steps.indexOf(orderStatus);
    const meta = STATUS_META[orderStatus];
    return (
      <main className="mx-auto max-w-md px-5 py-12 text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
          {shop.shopName}
        </p>
        <div className="mt-6 rounded-3xl border-2 border-dashed border-orange-300 bg-white p-8">
          <p className="text-neutral-500">Your queue number</p>
          <p className="my-1 text-7xl font-black text-orange-600">#{ticket}</p>
          <p className="mt-3 text-2xl">{meta.emoji}</p>
          <p className="text-lg font-bold">{meta.label}</p>
          <p className="text-sm text-neutral-500">{meta.note}</p>
          <p className="mt-3 text-lg font-bold">${placedTotal.toFixed(2)}</p>
        </div>

        {/* live status timeline */}
        <div className="mt-6 flex items-center justify-between px-2">
          {["Placed", "Preparing", "Ready"].map((label, i) => (
            <div key={label} className="flex flex-1 items-center">
              <div className="flex flex-col items-center">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${
                    i <= idx ? "bg-orange-600 text-white" : "bg-neutral-200 text-neutral-400"
                  }`}
                >
                  {i < idx ? "✓" : i + 1}
                </div>
                <span className={`mt-1 text-xs ${i <= idx ? "text-orange-600" : "text-neutral-400"}`}>
                  {label}
                </span>
              </div>
              {i < 2 && (
                <div className={`mx-1 h-0.5 flex-1 ${i < idx ? "bg-orange-600" : "bg-neutral-200"}`} />
              )}
            </div>
          ))}
        </div>

        <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-neutral-400">
          <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-green-500" />
          Live — you'll be notified when it's ready
        </p>

        <a href="/orders" className="mt-6 inline-block rounded-xl bg-neutral-900 px-5 py-2.5 text-sm font-bold text-white">
          View my orders →
        </a>
        <a href="/" className="mt-3 block text-sm text-orange-600 underline">
          Order from somewhere else
        </a>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-md px-5 pb-32 pt-4">
      <a href="/" className="mb-3 inline-block text-sm text-neutral-500">← Discover</a>
      {heroSrc ? (
        <div className="relative">
          <img src={heroSrc} alt={shop.shopName} className="h-44 w-full rounded-2xl object-cover" />
          <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white">
            ✨ AI banner
          </span>
        </div>
      ) : heroLoading ? (
        <div className="flex h-44 w-full animate-pulse items-center justify-center rounded-2xl bg-neutral-200 text-sm text-neutral-500">
          ✨ Generating storefront banner…
        </div>
      ) : shop.hasPhoto ? (
        <img src={photoUrl} alt={shop.shopName} className="h-44 w-full rounded-2xl object-cover" />
      ) : null}

      <div className="mt-4">
        <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-700">
          {shop.cuisine}
        </span>
        <h1 className="mt-2 text-2xl font-black">{shop.shopName}</h1>
        <p className="text-neutral-600">{shop.tagline}</p>
        {(shop.area || shop.address) && (
          <p className="mt-1 text-sm text-neutral-400">
            📍 {[shop.address, shop.area].filter(Boolean).join(", ")}
          </p>
        )}
      </div>

      <ul className="mt-6 space-y-3">
        {shop.items.map((it, i) => (
          <li
            key={i}
            className="flex items-center justify-between rounded-xl border border-neutral-200 bg-white p-4"
          >
            <div className="pr-3">
              <p className="font-semibold">{it.name}</p>
              {it.desc && <p className="text-sm text-neutral-500">{it.desc}</p>}
              <p className="mt-1 font-bold text-orange-600">${it.price.toFixed(2)}</p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <button onClick={() => bump(i, -1)} className="h-9 w-9 rounded-full bg-neutral-100 text-xl font-bold">
                –
              </button>
              <span className="w-5 text-center font-semibold">{qty[i] || 0}</span>
              <button onClick={() => bump(i, 1)} className="h-9 w-9 rounded-full bg-orange-600 text-xl font-bold text-white">
                +
              </button>
            </div>
          </li>
        ))}
      </ul>

      {totalItems > 0 && (
        <div className="fixed inset-x-0 bottom-0 mx-auto max-w-md p-4">
          <button
            onClick={order}
            disabled={placing}
            className="flex w-full items-center justify-between rounded-2xl bg-orange-600 px-6 py-4 font-bold text-white shadow-lg disabled:opacity-50"
          >
            <span>{placing ? "Placing…" : `Place order · ${totalItems} item${totalItems > 1 ? "s" : ""}`}</span>
            <span>${total.toFixed(2)}</span>
          </button>
        </div>
      )}
    </main>
  );
}
