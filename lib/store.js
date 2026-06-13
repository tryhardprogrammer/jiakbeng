// File-backed restaurant/order store. No DB on purpose — a single JSON file is
// enough for the demo AND survives Next.js dev running route handlers and
// Server Components in separate workers (in-memory wouldn't be shared).
import fs from "node:fs";
import path from "node:path";

const DIR = path.join(process.cwd(), ".data");
const FILE = path.join(DIR, "store.json");

function load() {
  try {
    return JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch {
    return { shops: {}, orders: {} };
  }
}

function save(db) {
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(db));
}

// short, human-friendly id like "k3f9"
function makeId() {
  return Math.random().toString(36).slice(2, 6);
}

export function createShop(shop) {
  const db = load();
  let id = makeId();
  while (db.shops[id]) id = makeId();
  const record = {
    id,
    createdAt: Date.now(),
    status: "draft", // draft until the owner confirms & publishes
    ...shop,
  };
  db.shops[id] = record;
  db.orders[id] = [];
  save(db);
  return record;
}

export function getShop(id) {
  return load().shops[id] || null;
}

export function updateShop(id, patch) {
  const db = load();
  if (!db.shops[id]) return null;
  db.shops[id] = { ...db.shops[id], ...patch };
  save(db);
  return db.shops[id];
}

export function listPublishedShops() {
  return Object.values(load().shops).filter((s) => s.status === "published");
}

// Strip heavy base64 image fields before sending to the client; expose flags +
// image route URLs instead. Keeps discovery/list payloads tiny.
export function publicShop(s) {
  if (!s) return null;
  const { photo, heroImage, ...rest } = s;
  return {
    ...rest,
    hasPhoto: !!photo,
    hasHero: !!heroImage,
  };
}

export function addOrder(shopId, order) {
  const db = load();
  const list = db.orders[shopId] || [];
  const ticket = list.length + 1;
  const record = { ticket, status: "new", createdAt: Date.now(), ...order };
  list.push(record);
  db.orders[shopId] = list;
  save(db);
  return record;
}

export function getOrders(shopId) {
  return load().orders[shopId] || [];
}

// All orders placed by one anonymous customer, across every shop (newest first).
export function getOrdersByCustomer(customerId) {
  const db = load();
  const out = [];
  for (const [shopId, list] of Object.entries(db.orders)) {
    for (const o of list) {
      if (o.customerId === customerId) {
        out.push({ ...o, shopId, shopName: db.shops[shopId]?.shopName || "Restaurant" });
      }
    }
  }
  out.sort((a, b) => b.createdAt - a.createdAt);
  return out;
}

export function setOrderStatus(shopId, ticket, status) {
  const db = load();
  const list = db.orders[shopId] || [];
  const o = list.find((x) => x.ticket === ticket);
  if (!o) return null;
  o.status = status;
  db.orders[shopId] = list;
  save(db);
  return o;
}
