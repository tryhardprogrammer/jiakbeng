"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CreateRestaurant() {
  const router = useRouter();
  const [preview, setPreview] = useState(null);
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function onPick(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setError("");
    setPreview(URL.createObjectURL(f));
  }

  async function build() {
    if (!file) return;
    setLoading(true);
    setError("");
    try {
      const fd = new FormData();
      fd.append("photo", file);
      const res = await fetch("/api/build", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      router.push(`/owner/${data.id}/edit`);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-md px-5 py-10">
      <a href="/" className="text-sm text-neutral-500">← Discover</a>
      <header className="mb-6 mt-3">
        <h1 className="text-2xl font-black">List your food</h1>
        <p className="mt-1 text-neutral-600">
          Snap your menu — our AI builds your storefront. You can edit everything next.
        </p>
      </header>

      <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-neutral-700">
            Photo of your menu or food
          </span>
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={onPick}
            className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-orange-600 file:px-4 file:py-2 file:font-semibold file:text-white hover:file:bg-orange-700"
          />
        </label>

        {preview && (
          <img src={preview} alt="preview" className="mt-4 max-h-72 w-full rounded-xl object-cover" />
        )}

        <button
          onClick={build}
          disabled={!file || loading}
          className="mt-5 w-full rounded-xl bg-orange-600 py-3 font-bold text-white transition disabled:opacity-40"
        >
          {loading ? "Reading your menu…" : "Build my storefront ✨"}
        </button>

        {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      </div>
    </main>
  );
}
