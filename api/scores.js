import { kv } from "@vercel/kv";

const KEY = "leaderboard";
const MAX = 3;

// Keep the whole top-3 board as a single JSON value. Traffic is tiny, so a
// read-modify-write is simpler and safer than juggling a Redis sorted set.
export default async function handler(req, res) {
  try {
    if (req.method === "GET") {
      const board = (await kv.get(KEY)) || [];
      return res.status(200).json({ board });
    }

    if (req.method === "POST") {
      const { name, score } = req.body || {};

      const s = Number(score);
      if (!Number.isFinite(s) || s < 0 || s > 100000) {
        return res.status(400).json({ error: "invalid score" });
      }

      let clean = String(name ?? "").replace(/[<>]/g, "").trim().slice(0, 16);
      if (!clean) clean = "anon";

      const board = (await kv.get(KEY)) || [];
      board.push({ name: clean, score: s, date: new Date().toISOString().slice(0, 10) });
      board.sort((a, b) => b.score - a.score);
      const top = board.slice(0, MAX);

      await kv.set(KEY, top);
      return res.status(200).json({ board: top });
    }

    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "method not allowed" });
  } catch (e) {
    return res.status(500).json({ error: "leaderboard unavailable" });
  }
}
