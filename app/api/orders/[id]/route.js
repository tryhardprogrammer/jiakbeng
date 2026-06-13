import { NextResponse } from "next/server";
import { getShop, getOrders } from "../../../../lib/store";

export const runtime = "nodejs";

export async function GET(_req, { params }) {
  const { id } = await params;
  const shop = getShop(id);
  if (!shop) return NextResponse.json({ error: "Unknown shop." }, { status: 404 });
  return NextResponse.json({ shopName: shop.shopName, orders: getOrders(id) });
}
