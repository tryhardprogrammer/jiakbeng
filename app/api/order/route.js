import { NextResponse } from "next/server";
import { addOrder, getShop } from "../../../lib/store";

export const runtime = "nodejs";

export async function POST(req) {
  const body = await req.json();
  const { shopId, items, total, customerId } = body || {};
  if (!shopId || !getShop(shopId)) {
    return NextResponse.json({ error: "Unknown shop." }, { status: 400 });
  }
  const order = addOrder(shopId, { items: items || [], total: total || 0, customerId: customerId || null });
  return NextResponse.json({ ticket: order.ticket });
}
