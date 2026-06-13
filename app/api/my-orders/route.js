import { NextResponse } from "next/server";
import { getOrdersByCustomer } from "../../../lib/store";

export const runtime = "nodejs";

// GET /api/my-orders?customerId=c_xxx  -> this customer's orders, newest first.
export async function GET(req) {
  const customerId = new URL(req.url).searchParams.get("customerId");
  if (!customerId) return NextResponse.json({ orders: [] });
  return NextResponse.json({ orders: getOrdersByCustomer(customerId) });
}
