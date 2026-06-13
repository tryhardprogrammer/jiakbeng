"use client";

import { useEffect, useMemo, useState } from "react";

function distanceKm(a, b, c, d) {
  const R = 6371;
  const dLat = ((c - a) * Math.PI) / 180;
  const dLng = ((d - b) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a * Math.PI) / 180) * Math.cos((c * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}

function ShopImg({ id, name }) {
  const [src, setSrc] = useState(`/api/image/${id}?kind=hero`);
  const [step, setStep] = useState(0);
  return (
    <div className="h-32 w-full overflow-hidden rounded-t-2xl bg-gradient-to-br from-orange-100 to-amber-50">
      {step < 2 ? (
        <img
          src={src}
          alt={name}
          className="h-32 w-full object-cover"
          onError={() => {
            if (step === 0) {
              setSrc(`/api/image/${id}?kind=photo`);
              setStep(1);
            } else {
              setStep(2);
            }
          }}
        />
      ) : (
        <div className="flex h-32 w-full items-center justify-center text-4xl">🍜</div>
      )}
    </div>
  );
}

export default function Discover() {
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pos, setPos] = useState(null); // {lat,lng}
  const [geoState, setGeoState] = useState("idle"); // idle|asking|granted|denied
  const [area, setArea] = useState("all");

  useEffect(() => {
    fetch("/api/shops")
      .then((r) => r.json())
      .then((d) => setShops(d.shops || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  function findNearMe() {
    if (!navigator.geolocation) return setGeoState("denied");
    setGeoState("asking");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setPos({ lat: p.coords.latitude, lng: p.coords.longitude });
        setGeoState("granted");
      },
      () => setGeoState("denied"),
      { timeout: 8000 }
    );
  }

  const areas = useMemo(
    () => Array.from(new Set(shops.map((s) => s.area).filter(Boolean))).sort(),
    [shops]
  );

  const list = useMemo(() => {
    let l = shops.map((s) => ({
      ...s,
      dist:
        pos && s.lat != null && s.lng != null
          ? distanceKm(pos.lat, pos.lng, s.lat, s.lng)
          : null,
    }));
    if (area !== "all") l = l.filter((s) => s.area === area);
    if (pos) l.sort((a, b) => (a.dist ?? 1e9) - (b.dist ?? 1e9));
    return l;
  }, [shops, pos, area]);

  return (
    <main className="mx-auto max-w-md px-5 pb-24 pt-8">
      <header className="mb-5 flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-tight">
            Jiak<span className="text-orange-600">Beng</span>
          </h1>
          <p className="mt-1 text-neutral-600">Discover home &amp; hawker food near you.</p>
        </div>
        <a href="/orders" className="mt-1 shrink-0 rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-semibold">
          My orders
        </a>
      </header>

      <div className="mb-4 flex gap-2">
        <button
          onClick={findNearMe}
          className="flex-1 rounded-xl bg-orange-600 py-2.5 text-sm font-bold text-white"
        >
          {geoState === "asking" ? "Locating…" : pos ? "📍 Sorted by distance" : "📍 Near me"}
        </button>
        {areas.length > 0 && (
          <select
            value={area}
            onChange={(e) => setArea(e.target.value)}
            className="rounded-xl border border-neutral-300 bg-white px-3 text-sm font-medium"
          >
            <option value="all">All areas</option>
            {areas.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        )}
      </div>
      {geoState === "denied" && (
        <p className="mb-3 text-xs text-neutral-400">
          Location off — browse by area instead.
        </p>
      )}

      {loading ? (
        <p className="py-16 text-center text-neutral-400">Loading…</p>
      ) : list.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 p-10 text-center text-neutral-400">
          No restaurants yet. Be the first —{" "}
          <a href="/owner" className="text-orange-600 underline">list your food</a>.
        </div>
      ) : (
        <ul className="space-y-4">
          {list.map((s) => (
            <li key={s.id}>
              <a
                href={`/r/${s.id}`}
                className="block overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm"
              >
                <ShopImg id={s.id} name={s.shopName} />
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-bold leading-tight">{s.shopName}</h2>
                    {s.dist != null && (
                      <span className="shrink-0 text-xs font-semibold text-orange-600">
                        {s.dist < 1 ? `${Math.round(s.dist * 1000)} m` : `${s.dist.toFixed(1)} km`}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-neutral-500">{s.tagline}</p>
                  <p className="mt-1 text-xs text-neutral-400">
                    {s.cuisine} · {s.itemCount} items{s.area ? ` · ${s.area}` : ""}
                  </p>
                </div>
              </a>
            </li>
          ))}
        </ul>
      )}

      <a
        href="/owner"
        className="fixed bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-neutral-900 px-5 py-3 text-sm font-bold text-white shadow-lg"
      >
        ＋ List your food
      </a>
    </main>
  );
}
