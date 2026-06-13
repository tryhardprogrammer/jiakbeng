// The agent: a menu photo -> structured storefront.
//
// We call SenseNova U1 (multimodal) THROUGH TokenRouter (OpenAI-compatible
// router). One code path, two sponsor integrations.
//
// If no API key is configured, we fall back to a mock so the whole flow is
// demoable offline. Set the env vars in .env.local to go live.

const BASE_URL = process.env.TOKENROUTER_BASE_URL || "https://api.velaalpha.cc/v1";
const API_KEY = process.env.TOKENROUTER_API_KEY || "";
const MODEL = process.env.SENSENOVA_MODEL || "sensenova-6.7-flash-lite";

// This is a reasoning model — without reasoning_effort:"none" the answer lands
// in `reasoning` and `content` comes back empty. "none" is also faster + cheaper.
const MAX_TOKENS = Number(process.env.SENSENOVA_MAX_TOKENS || 2000);

const SYSTEM_PROMPT = `You are a menu-digitizing agent for a food ordering platform.
You are given a photo of a food menu, signboard, or dish.
Extract a clean storefront as STRICT JSON with this shape:
{
  "shopName": string,            // infer a plausible name if not visible
  "cuisine": string,             // e.g. "Nasi Lemak", "Cooked Food", "Bakes"
  "tagline": string,             // one short appetizing line
  "items": [
    { "name": string, "price": number, "desc": string }  // price in SGD, number only
  ]
}
Rules: prices are numbers (no "$"). 1-12 items. If unreadable, make sensible guesses.
Return ONLY the JSON object, no markdown, no prose.`;

function mockMenu() {
  return {
    shopName: "Ah Hua's Home Kitchen",
    cuisine: "Nasi Lemak",
    tagline: "Grandma's recipe, fried fresh every morning.",
    items: [
      { name: "Nasi Lemak (Egg)", price: 3.0, desc: "Coconut rice, sambal, ikan bilis, peanuts, egg." },
      { name: "Nasi Lemak (Chicken Wing)", price: 4.5, desc: "With crispy fried chicken wing." },
      { name: "Otah", price: 1.2, desc: "Grilled spiced fish cake." },
      { name: "Kopi O", price: 1.5, desc: "Local black coffee." },
    ],
    _mock: true,
  };
}

function stripFence(text) {
  // models sometimes wrap JSON in ```json ... ```
  return text.replace(/```json/gi, "").replace(/```/g, "").trim();
}

export async function buildMenuFromImage(imageDataUrl) {
  if (!API_KEY) {
    return mockMenu();
  }
  try {
    return await callModel(imageDataUrl);
  } catch (err) {
    // Demo-safety: the shared gateway rate-limits hard (429). Never let that
    // white-screen the demo — serve mock but flag it so the UI can say so.
    // Set DEMO_FALLBACK=off to surface the real error instead.
    if (process.env.DEMO_FALLBACK === "off") throw err;
    console.warn("[menuAgent] live call failed -> mock fallback:", err.message);
    return { ...mockMenu(), _degraded: true, _error: err.message };
  }
}

async function callModel(imageDataUrl) {
  const payload = JSON.stringify({
    model: MODEL,
    temperature: 0.2,
    max_tokens: MAX_TOKENS,
    reasoning_effort: "none", // skip chain-of-thought -> answer in `content`, faster, cheaper
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: [
          { type: "text", text: "Digitize this into our storefront JSON." },
          { type: "image_url", image_url: { url: imageDataUrl } },
        ],
      },
    ],
  });

  // The free gateway rate-limits hard (429). Retry with backoff.
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let res;
  for (let attempt = 0; attempt < 3; attempt++) {
    res = await fetch(`${BASE_URL}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${API_KEY}` },
      body: payload,
    });
    if (res.status !== 429) break;
    await sleep(1000 * (attempt + 1)); // 1s, 2s, then give up -> fallback
  }

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Model call failed (${res.status}): ${body.slice(0, 300)}`);
  }

  const data = await res.json();
  const msg = data?.choices?.[0]?.message ?? {};
  // reasoning models may put the answer in `content`; fall back to `reasoning`.
  const text = msg.content || msg.reasoning || "";
  let parsed;
  try {
    parsed = JSON.parse(stripFence(text));
  } catch (e) {
    throw new Error(`Could not parse model output as JSON: ${text.slice(0, 300)}`);
  }

  // defensive normalization
  parsed.items = (parsed.items || [])
    .map((it) => ({
      name: String(it.name || "Item"),
      price: Number(it.price) || 0,
      desc: String(it.desc || ""),
    }))
    .slice(0, 12);
  parsed.shopName = parsed.shopName || "My Kitchen";
  parsed.cuisine = parsed.cuisine || "Home Food";
  parsed.tagline = parsed.tagline || "Made with love.";
  return parsed;
}
