import { NextResponse } from "next/server";
import { getShop, updateShop, publicShop } from "../../../../lib/store";

export const runtime = "nodejs";

// GET /api/shop/<id> -> public restaurant data (no base64 blobs).
export async function GET(_req, { params }) {
  const { id } = await params;
  const shop = getShop(id);
  if (!shop) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ shop: publicShop(shop) });
}

// PATCH /api/shop/<id> -> owner edits: menu, info, location, publish.
const ALLOWED = new Set([
  "shopName", "cuisine", "tagline", "items", "address", "phone",
  "area", "lat", "lng", "status",
]);

export async function PATCH(req, { params }) {
  const { id } = await params;
  if (!getShop(id)) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json();
  const patch = {};
  for (const k of Object.keys(body)) {
    if (ALLOWED.has(k)) patch[k] = body[k];
  }

  // normalize menu items if provided
  if (Array.isArray(patch.items)) {
    patch.items = patch.items
      .map((it) => ({
        name: String(it.name || "").trim() || "Item",
        price: Number(it.price) || 0,
        desc: String(it.desc || "").trim(),
      }))
      .filter((it) => it.name);
  }

  const updated = updateShop(id, patch);
  return NextResponse.json({ shop: publicShop(updated) });
}
