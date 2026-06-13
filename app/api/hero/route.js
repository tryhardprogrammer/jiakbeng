import { NextResponse } from "next/server";
import { getShop, updateShop } from "../../../lib/store";
import { generateHero } from "../../../lib/heroAgent";

export const runtime = "nodejs";

export async function POST(req) {
  let shopId;
  try {
    ({ shopId } = await req.json());
    const shop = getShop(shopId);
    if (!shop) return NextResponse.json({ error: "Unknown shop." }, { status: 400 });

    // Cached already? return it (only call the image API once per shop).
    if (shop.heroImage) return NextResponse.json({ heroImage: shop.heroImage, cached: true });
    if (shop.heroFailed) return NextResponse.json({ heroImage: null, failed: true });

    const heroImage = await generateHero(shop);
    updateShop(shopId, { heroImage });
    return NextResponse.json({ heroImage });
  } catch (err) {
    console.warn("[/api/hero] generation failed:", err.message);
    // Mark as failed so we don't retry on every page load and burn the quota.
    if (shopId) updateShop(shopId, { heroFailed: true });
    return NextResponse.json({ heroImage: null, error: err.message }, { status: 200 });
  }
}
