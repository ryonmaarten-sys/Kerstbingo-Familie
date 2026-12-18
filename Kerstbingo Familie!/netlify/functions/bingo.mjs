import { getStore } from "@netlify/blobs";

const json = (o, status = 200) =>
  new Response(JSON.stringify(o), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

const okTopic = (t) => typeof t === "string" && /^[A-Za-z0-9]{3,40}$/.test(t);
const okBalls = (d) =>
  Array.isArray(d) && d.length <= 75 && d.every((n) => Number.isInteger(n) && n >= 1 && n <= 75);

export default async (req) => {
  const store = getStore("bingo");
  const url = new URL(req.url);

  if (req.method === "GET") {
    const t = url.searchParams.get("t");
    if (!okTopic(t)) return json({ error: "bad topic" }, 400);
    const v = await store.get(t, { type: "json" });
    return json(v || { d: [], next: null, v: 0 });
  }

  if (req.method === "POST") {
    let body;
    try { body = await req.json(); } catch { return json({ error: "bad json" }, 400); }
    const { t, d, old } = body || {};
    if (!okTopic(t) || !okBalls(d)) return json({ error: "bad input" }, 400);
    const now = Date.now();
    await store.setJSON(t, { d, next: null, v: now });
    // Nieuw spel: laat de oude code doorverwijzen naar de nieuwe
    if (okTopic(old) && old !== t) await store.setJSON(old, { d: [], next: t, v: now });
    return json({ ok: true, v: now });
  }

  return json({ error: "method" }, 405);
};

export const config = { path: "/api/bingo" };
