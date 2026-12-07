// Vercel serverless function: /api/flights?lat=..&lon=..&nm=..
const UA = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36",
  "Accept": "application/json,*/*",
};

function fromFr24(j) {
  const ac = [];
  for (const a of Object.values(j || {})) {
    if (!Array.isArray(a) || a.length < 17 || typeof a[1] !== "number") continue;
    ac.push({ hex: a[0], lat: a[1], lon: a[2], track: a[3], alt_baro: a[14] ? "ground" : a[4],
      gs: a[5], t: a[8], r: a[9], baro_rate: a[15], flight: a[16] || a[13] || "", _o: a[11], _d: a[12] });
  }
  return ac;
}

function fromOpenSky(j) {
  const ac = [];
  for (const s of j.states || []) {
    if (s[5] == null || s[6] == null) continue;
    const alt = s[7] != null ? s[7] : s[13];
    ac.push({ hex: s[0], flight: (s[1] || "").trim(), lat: s[6], lon: s[5],
      alt_baro: s[8] ? "ground" : (alt != null ? Math.round(alt * 3.28084) : null),
      gs: s[9] != null ? Math.round(s[9] * 1.94384) : null, track: s[10],
      baro_rate: s[11] != null ? Math.round(s[11] * 196.85) : 0 });
  }
  return ac;
}

function sources(lat, lon, nm) {
  const km = nm * 1.852;
  const dlat = km / 110.57;
  const dlon = km / (111.32 * Math.max(0.05, Math.cos((lat * Math.PI) / 180)));
  const v2 = (j) => j.ac || j.aircraft || [];
  return [
    ["Flightradar24",
      `https://data-cloud.flightradar24.com/zones/fcgi/feed.js?faa=1&satellite=1&mlat=1&flarm=1&adsb=1&gnd=0&air=1&vehicles=0&estimated=0&gliders=0&stats=0&maxage=14400&limit=300&bounds=${(lat + dlat).toFixed(3)},${(lat - dlat).toFixed(3)},${(lon - dlon).toFixed(3)},${(lon + dlon).toFixed(3)}`,
      fromFr24],
    ["adsb.lol", `https://api.adsb.lol/v2/point/${lat}/${lon}/${nm}`, v2],
    ["airplanes.live", `https://api.airplanes.live/v2/point/${lat}/${lon}/${nm}`, v2],
    ["adsb.fi", `https://opendata.adsb.fi/api/v2/lat/${lat}/lon/${lon}/dist/${nm}`, v2],
    ["adsb.one", `https://api.adsb.one/v2/point/${lat}/${lon}/${nm}`, v2],
    ["OpenSky",
      `https://opensky-network.org/api/states/all?lamin=${(lat - dlat).toFixed(3)}&lamax=${(lat + dlat).toFixed(3)}&lomin=${(lon - dlon).toFixed(3)}&lomax=${(lon + dlon).toFixed(3)}`,
      fromOpenSky],
  ];
}

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  const lat = parseFloat(req.query.lat), lon = parseFloat(req.query.lon);
  let nm = Math.max(5, Math.min(250, Math.round(parseFloat(req.query.nm))));
  if (!isFinite(lat) || !isFinite(lon) || !isFinite(nm)) return res.status(400).json({ error: "bad parameters" });

  const log = [];
  for (const [name, url, conv] of sources(lat, lon, nm)) {
    try {
      const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(7000) });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const ac = conv(await r.json());
      res.setHeader("Cache-Control", "public, s-maxage=4, stale-while-revalidate=10");
      return res.status(200).json({ ac, src: name, log });
    } catch (e) {
      log.push(`${name}: ${e.message}`);
    }
  }
  return res.status(200).json({ ac: [], src: null, log, error: "all sources failed" });
};
