import { NextResponse } from "next/server";
import { setOrderStatus } from "../../../../lib/store";

export const runtime = "nodejs";

// POST /api/order/status  { shopId, ticket, status } -> new|accepted|done
export async function POST(req) {
  const { shopId, ticket, status } = await req.json();
  if (!["new", "accepted", "done", "rejected"].includes(status)) {
    return NextResponse.json({ error: "Bad status" }, { status: 400 });
  }
  const o = setOrderStatus(shopId, Number(ticket), status);
  if (!o) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  return NextResponse.json({ order: o });
}
