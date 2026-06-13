// Generates a storefront hero banner with SenseNova U1 Fast (image generation).
// A second SenseNova model integration — and it makes each storefront pop.
//
// The API returns a presigned URL that EXPIRES in ~1h, so we fetch the bytes
// and return a base64 data URL that never expires (survives restart + replay).

const BASE_URL = process.env.TOKENROUTER_BASE_URL || "https://api.velaalpha.cc/v1";
const API_KEY = process.env.TOKENROUTER_API_KEY || "";
const IMAGE_MODEL = process.env.SENSENOVA_IMAGE_MODEL || "sensenova-u1-fast";

function heroPrompt({ shopName, cuisine, items }) {
  const dishes = (items || []).slice(0, 5).map((i) => i.name).join(", ");
  return `A vibrant, appetizing food storefront banner for "${shopName}", a ${cuisine} eatery. Showcase beautifully plated signature dishes: ${dishes}. Warm, modern, mouth-watering food photography blended with clean menu design. Bright lighting, inviting, high-end hawker/home-kitchen vibe. The shop name "${shopName}" styled elegantly. No price text.`;
}

export async function generateHero(shop) {
  if (!API_KEY) return null; // no key -> skip silently, storefront uses uploaded photo

  const res = await fetch(`${BASE_URL}/images/generations`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${API_KEY}` },
    body: JSON.stringify({
      model: IMAGE_MODEL,
      prompt: heroPrompt(shop),
      size: "2752x1536", // 16:9 banner
      n: 1,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Image gen failed (${res.status}): ${body.slice(0, 200)}`);
  }

  const data = await res.json();
  const url = data?.data?.[0]?.url;
  if (!url) throw new Error("Image gen returned no url");

  // Fetch the bytes and inline them so the (expiring) URL doesn't matter.
  const imgRes = await fetch(url);
  if (!imgRes.ok) throw new Error(`Hero fetch failed (${imgRes.status})`);
  const buf = Buffer.from(await imgRes.arrayBuffer());
  let mime = imgRes.headers.get("content-type") || "";
  // The CDN often returns application/octet-stream — sniff magic bytes so the
  // data URL renders in an <img> instead of downloading.
  if (!mime.startsWith("image/")) {
    if (buf[0] === 0x89 && buf[1] === 0x50) mime = "image/png";
    else if (buf[0] === 0xff && buf[1] === 0xd8) mime = "image/jpeg";
    else mime = "image/png";
  }
  return `data:${mime};base64,${buf.toString("base64")}`;
}
