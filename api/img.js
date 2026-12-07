// Vercel serverless function: /api/img?url=https://...  (aircraft/airline images)
const HOSTS = ["gstatic.com", "google.com", "images.kiwi.com", "pics.avs.io"];
const UA = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36" };

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  try {
    const u = new URL(req.query.url || "");
    const ok = u.protocol === "https:" && HOSTS.some((h) => u.hostname === h || u.hostname.endsWith("." + h));
    if (!ok) return res.status(403).json({ error: "host not allowed" });
    const r = await fetch(u.href, { headers: UA, signal: AbortSignal.timeout(9000) });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const buf = Buffer.from(await r.arrayBuffer());
    res.setHeader("Content-Type", r.headers.get("content-type") || "image/png");
    res.setHeader("Cache-Control", "public, max-age=86400");
    return res.status(200).send(buf);
  } catch (e) {
    return res.status(502).json({ error: String(e.message || e) });
  }
};
