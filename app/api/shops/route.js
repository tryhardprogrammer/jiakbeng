import { NextResponse } from "next/server";
import { listPublishedShops, publicShop } from "../../../lib/store";

export const runtime = "nodejs";

// GET /api/shops -> all published restaurants (lightweight, no base64 images).
export async function GET() {
  const shops = listPublishedShops()
    .map(publicShop)
    .map((s) => ({
      id: s.id,
      shopName: s.shopName,
      cuisine: s.cuisine,
      tagline: s.tagline,
      area: s.area || "",
      lat: s.lat ?? null,
      lng: s.lng ?? null,
      itemCount: (s.items || []).length,
      hasHero: s.hasHero,
      hasPhoto: s.hasPhoto,
    }));
  return NextResponse.json({ shops });
}
