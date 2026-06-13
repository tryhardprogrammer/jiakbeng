import { NextResponse } from "next/server";
import { buildMenuFromImage } from "../../../lib/menuAgent";
import { createShop } from "../../../lib/store";

export const runtime = "nodejs";

export async function POST(req) {
  try {
    const form = await req.formData();
    const file = form.get("photo");
    if (!file || typeof file === "string") {
      return NextResponse.json({ error: "No photo uploaded." }, { status: 400 });
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const mime = file.type || "image/jpeg";
    const dataUrl = `data:${mime};base64,${bytes.toString("base64")}`;

    const menu = await buildMenuFromImage(dataUrl);
    const shop = createShop({ ...menu, photo: dataUrl });

    return NextResponse.json({ id: shop.id, mock: !!menu._mock });
  } catch (err) {
    console.error("[/api/build] error:", err);
    return NextResponse.json({ error: err.message || "Build failed." }, { status: 500 });
  }
}
