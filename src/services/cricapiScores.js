const DEFAULT_BASE_URL = "https://api.cricapi.com/v1";
const CACHE_TTL_MS = Number(process.env.CRICAPI_CACHE_TTL_MS) || 45_000;

const cache = {
  ts: 0,
  payload: null,
};

function normalizeBaseUrl(value) {
  const trimmed = String(value || "").trim();
  if (!trimmed) return DEFAULT_BASE_URL;
  return trimmed.endsWith("/") ? trimmed.slice(0, -1) : trimmed;
}

function mapScoreItem(item = {}) {
  return {
    id: item.id || item.unique_id || null,
    dateTimeGMT: item.dateTimeGMT || item.dateTimeGMTString || item.dateTime || null,
    matchType: item.matchType || item.matchtype || item.type || null,
    status: item.status || item.stat || "",
    ms: item.ms || item.matchStatus || "",
    t1: item.t1 || item.team1 || "",
    t2: item.t2 || item.team2 || "",
    t1s: item.t1s || item.team1Score || "",
    t2s: item.t2s || item.team2Score || "",
    t1img: item.t1img || item.team1Img || item.team1img || "",
    t2img: item.t2img || item.team2Img || item.team2img || "",
  };
}

export async function fetchCricapiScores() {
  const now = Date.now();
  if (cache.payload && now - cache.ts < CACHE_TTL_MS) {
    return cache.payload;
  }

  const apiKey = String(process.env.CRICAPI_API_KEY || "").trim();
  if (!apiKey) {
    const error = new Error("CRICAPI_API_KEY is not set on the server.");
    error.statusCode = 501;
    throw error;
  }

  const baseUrl = normalizeBaseUrl(process.env.CRICAPI_BASE_URL);
  const url = `${baseUrl}/cricScore?apikey=${encodeURIComponent(apiKey)}`;

  const response = await fetch(url, {
    headers: {
      "Accept": "application/json",
    },
  });

  const json = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = json?.message || json?.error || `CricAPI request failed (${response.status})`;
    const error = new Error(message);
    error.statusCode = 502;
    error.data = json;
    throw error;
  }

  const items = Array.isArray(json?.data)
    ? json.data
    : Array.isArray(json)
      ? json
      : [];

  const payload = {
    source: "cricapi",
    matches: items.map(mapScoreItem),
    fetchedAt: new Date().toISOString(),
  };

  cache.ts = now;
  cache.payload = payload;

  return payload;
}

