"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function EditForm({ shop }) {
  const router = useRouter();
  const [info, setInfo] = useState({
    shopName: shop.shopName || "",
    cuisine: shop.cuisine || "",
    tagline: shop.tagline || "",
    address: shop.address || "",
    phone: shop.phone || "",
    area: shop.area || "",
  });
  const [items, setItems] = useState(shop.items || []);
  const [loc, setLoc] = useState(
    shop.lat != null ? { lat: shop.lat, lng: shop.lng } : null
  );
  const [geo, setGeo] = useState("idle");
  const [saving, setSaving] = useState(false);
  const published = shop.status === "published";

  function setItem(i, key, val) {
    setItems((arr) => arr.map((it, idx) => (idx === i ? { ...it, [key]: val } : it)));
  }
  function addItem() {
    setItems((arr) => [...arr, { name: "", price: 0, desc: "" }]);
  }
  function removeItem(i) {
    setItems((arr) => arr.filter((_, idx) => idx !== i));
  }

  function useMyLocation() {
    if (!navigator.geolocation) return setGeo("denied");
    setGeo("asking");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setLoc({ lat: p.coords.latitude, lng: p.coords.longitude });
        setGeo("granted");
      },
      () => setGeo("denied"),
      { timeout: 8000 }
    );
  }

  async function patch(extra) {
    const body = {
      ...info,
      items: items.map((it) => ({ name: it.name, price: Number(it.price) || 0, desc: it.desc })),
      ...(loc ? { lat: loc.lat, lng: loc.lng } : {}),
      ...extra,
    };
    const res = await fetch(`/api/shop/${shop.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return res.ok;
  }

  async function saveDraft() {
    setSaving(true);
    const ok = await patch({});
    setSaving(false);
    if (ok) router.push(`/owner/${shop.id}`);
  }

  async function publish() {
    setSaving(true);
    const ok = await patch({ status: "published" });
    setSaving(false);
    if (ok) router.push(`/owner/${shop.id}`);
  }

  return (
    <main className="mx-auto max-w-md px-5 py-8">
      <a href={`/owner/${shop.id}`} className="text-sm text-neutral-500">← Dashboard</a>
      <h1 className="mb-1 mt-3 text-2xl font-black">
        {published ? "Edit restaurant" : "Review & confirm"}
      </h1>
      <p className="mb-5 text-sm text-neutral-500">
        AI filled this in from your photo — fix anything, then publish.
      </p>

      {/* Restaurant info */}
      <section className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-4">
        <Field label="Restaurant name" value={info.shopName} onChange={(v) => setInfo({ ...info, shopName: v })} />
        <Field label="Cuisine" value={info.cuisine} onChange={(v) => setInfo({ ...info, cuisine: v })} />
        <Field label="Tagline" value={info.tagline} onChange={(v) => setInfo({ ...info, tagline: v })} />
        <Field label="Address" value={info.address} onChange={(v) => setInfo({ ...info, address: v })} />
        <div className="flex gap-3">
          <div className="flex-1">
            <Field label="Area / neighborhood" value={info.area} onChange={(v) => setInfo({ ...info, area: v })} placeholder="e.g. Tampines" />
          </div>
          <div className="flex-1">
            <Field label="Phone" value={info.phone} onChange={(v) => setInfo({ ...info, phone: v })} />
          </div>
        </div>
        <button
          onClick={useMyLocation}
          type="button"
          className="w-full rounded-lg border border-neutral-300 py-2 text-sm font-semibold text-neutral-700"
        >
          {geo === "asking"
            ? "Getting location…"
            : loc
            ? `📍 Location set (${loc.lat.toFixed(3)}, ${loc.lng.toFixed(3)})`
            : "📍 Use my current location (for 'near me')"}
        </button>
        {geo === "denied" && (
          <p className="text-xs text-neutral-400">
            Location denied — you'll still show up under your area.
          </p>
        )}
      </section>

      {/* Menu */}
      <h2 className="mb-2 mt-6 font-bold">Menu ({items.length})</h2>
      <ul className="space-y-3">
        {items.map((it, i) => (
          <li key={i} className="rounded-xl border border-neutral-200 bg-white p-3">
            <div className="flex gap-2">
              <input
                value={it.name}
                onChange={(e) => setItem(i, "name", e.target.value)}
                placeholder="Dish name"
                className="flex-1 rounded-lg border border-neutral-200 px-3 py-2 text-sm font-semibold"
              />
              <div className="flex items-center rounded-lg border border-neutral-200 px-2">
                <span className="text-sm text-neutral-400">$</span>
                <input
                  value={it.price}
                  onChange={(e) => setItem(i, "price", e.target.value)}
                  inputMode="decimal"
                  className="w-16 px-1 py-2 text-sm font-semibold"
                />
              </div>
            </div>
            <input
              value={it.desc}
              onChange={(e) => setItem(i, "desc", e.target.value)}
              placeholder="Description"
              className="mt-2 w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm"
            />
            <button onClick={() => removeItem(i)} className="mt-1 text-xs text-red-500">
              Remove
            </button>
          </li>
        ))}
      </ul>
      <button
        onClick={addItem}
        className="mt-3 w-full rounded-xl border border-dashed border-neutral-300 py-2.5 text-sm font-semibold text-neutral-600"
      >
        + Add item
      </button>

      <div className="sticky bottom-0 mt-6 -mx-5 border-t border-neutral-200 bg-white/90 p-4 backdrop-blur">
        <button
          onClick={publish}
          disabled={saving}
          className="w-full rounded-xl bg-orange-600 py-3 font-bold text-white disabled:opacity-50"
        >
          {saving ? "Saving…" : published ? "Save changes" : "Confirm & publish 🎉"}
        </button>
        {!published && (
          <button onClick={saveDraft} disabled={saving} className="mt-2 w-full text-sm text-neutral-500">
            Save as draft
          </button>
        )}
      </div>
    </main>
  );
}

function Field({ label, value, onChange, placeholder }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-neutral-500">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-neutral-200 px-3 py-2 text-sm"
      />
    </label>
  );
}
