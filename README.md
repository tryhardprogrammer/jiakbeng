# JiakBeng 🍜

**Snap your menu → get a live food storefront in 60 seconds.** No hardware, no POS, no setup. Built for hawkers and home cooks at AgentForge SG.

A menu-digitizing **agent** (SenseNova U1 multimodal, routed through TokenRouter) turns a photo into a structured storefront with a shareable QR. Buyers order from any phone and get a digital queue ticket.

## Run it (works immediately in mock mode)

```bash
npm install
npm run dev
```

Open http://localhost:3000 → upload a menu photo → "Build my shop" → scan the QR.

With **no API keys**, it returns a sample menu so the full flow is demoable offline.

## Go live (real menu reading)

```bash
cp .env.local.example .env.local   # then fill in TOKENROUTER_API_KEY
npm run dev
```

The agent calls SenseNova U1 **through TokenRouter** (OpenAI-compatible). One code path = two sponsor integrations. See `lib/menuAgent.js`.

## Demo on real phones (the wow moment)

`npm run dev` then expose it so judges can scan the QR with their own phones:

```bash
npx ngrok http 3000
```

Use the ngrok https URL as your origin. (QR is generated from `window.location.origin`, so just open the app via the ngrok URL.)

## Architecture

- `app/page.js` — upload + QR success screen
- `app/api/build/route.js` — photo → agent → store, returns shop id
- `lib/menuAgent.js` — **the agent**: SenseNova-via-TokenRouter + mock fallback
- `app/shop/[id]/` — buyer storefront, cart, order → queue ticket
- `lib/store.js` — in-memory shop/order store (no DB by design)

## Roadmap (pitch these, don't build today)
- Bright Data: "import from my Instagram/Facebook" auto-onboarding
- VideoDB: short-video food discovery feed (hunt for homemade food)
- Terminal 3: light KYC + payment authorization for home kitchens
- Kimi: agent swarm for descriptions, pricing suggestions, daily Excel sales report (SenseNova)
