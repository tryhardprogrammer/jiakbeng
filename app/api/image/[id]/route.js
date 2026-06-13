import { getShop } from "../../../../lib/store";

export const runtime = "nodejs";

// GET /api/image/<id>?kind=hero|photo  -> serves the stored image as binary.
export async function GET(req, { params }) {
  const { id } = await params;
  const kind = new URL(req.url).searchParams.get("kind") || "hero";
  const shop = getShop(id);
  const dataUrl = shop?.[kind === "photo" ? "photo" : "heroImage"];
  if (!dataUrl) return new Response("Not found", { status: 404 });

  const m = /^data:([^;]+);base64,(.*)$/s.exec(dataUrl);
  if (!m) return new Response("Bad image", { status: 500 });
  const buf = Buffer.from(m[2], "base64");
  return new Response(buf, {
    headers: {
      "Content-Type": m[1],
      "Cache-Control": "public, max-age=300",
    },
  });
}
