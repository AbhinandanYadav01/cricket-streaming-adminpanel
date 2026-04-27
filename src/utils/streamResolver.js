const RESOLUTION_TTL_MS = 5 * 60 * 1000;
const resolutionCache = new Map();

function getCached(url) {
  const cached = resolutionCache.get(url);

  if (!cached) {
    return null;
  }

  if (cached.expiresAt < Date.now()) {
    resolutionCache.delete(url);
    return null;
  }

  return cached.value;
}

function setCached(url, value) {
  resolutionCache.set(url, {
    value,
    expiresAt: Date.now() + RESOLUTION_TTL_MS,
  });
}

function absolutizeUrl(candidate, baseUrl) {
  try {
    return new URL(candidate, baseUrl).toString();
  } catch {
    return "";
  }
}

function scoreIframeCandidate(tag, src) {
  const normalizedTag = String(tag || "").toLowerCase();
  const normalizedSrc = String(src || "").toLowerCase();
  let score = 0;

  if (
    normalizedSrc.includes("facebook.com/plugins") ||
    normalizedSrc.includes("doubleclick") ||
    normalizedSrc.includes("googlesyndication") ||
    normalizedSrc.includes("chat") ||
    normalizedSrc.includes("ads") ||
    normalizedSrc.includes("banner")
  ) {
    score -= 100;
  }

  if (
    normalizedSrc.includes("willow") ||
    normalizedSrc.includes("player") ||
    normalizedSrc.includes("stream") ||
    normalizedSrc.includes("live") ||
    normalizedSrc.includes("embed")
  ) {
    score += 40;
  }

  const widthMatch = normalizedTag.match(/width=["']?(\d+)/i);
  const heightMatch = normalizedTag.match(/height=["']?(\d+)/i);
  const width = Number(widthMatch?.[1] || 0);
  const height = Number(heightMatch?.[1] || 0);

  if (width >= 600) {
    score += 25;
  }

  if (height >= 350) {
    score += 25;
  }

  if (normalizedTag.includes("allowfullscreen")) {
    score += 10;
  }

  return score;
}

function findPlayableUrlInHtml(html, baseUrl) {
  if (!html) {
    return null;
  }

  const hlsMatch =
    html.match(/https?:\/\/[^"'`\s]+\.m3u8[^"'`\s]*/i) ||
    html.match(/["'`](\/[^"'`\s]+\.m3u8[^"'`\s]*)["'`]/i);

  if (hlsMatch?.[0]) {
    const raw = hlsMatch[1] || hlsMatch[0].replace(/^["'`]|["'`]$/g, "");
    return {
      url: absolutizeUrl(raw, baseUrl),
      sourceType: "hls",
    };
  }

  const iframeMatches = Array.from(html.matchAll(/(<iframe[^>]+src=["']([^"']+)["'][^>]*>)/gi));
  const bestIframe = iframeMatches
    .map((match) => ({
      tag: match[1],
      src: match[2],
      score: scoreIframeCandidate(match[1], match[2]),
    }))
    .sort((a, b) => b.score - a.score)[0];

  if (bestIframe?.src) {
    return {
      url: absolutizeUrl(bestIframe.src, baseUrl),
      sourceType: "iframe",
    };
  }

  const videoSourceMatch = html.match(/<source[^>]+src=["']([^"']+)["']/i);
  if (videoSourceMatch?.[1]) {
    const resolvedUrl = absolutizeUrl(videoSourceMatch[1], baseUrl);
    return {
      url: resolvedUrl,
      sourceType: resolvedUrl.toLowerCase().includes(".m3u8") ? "hls" : "iframe",
    };
  }

  return null;
}

function isThinPlayerWrapper(html) {
  const normalized = String(html || "").toLowerCase();

  return (
    normalized.includes("hucaster.js") &&
    normalized.includes("channel=") &&
    !normalized.includes("scorecard") &&
    !normalized.includes("ranking") &&
    !normalized.includes("results")
  );
}

function extractScriptConfigValue(html, key) {
  const pattern = new RegExp(`${key}\\s*=\\s*['"]?([^;,'"\\s]+)['"]?`, "i");
  return html.match(pattern)?.[1] || "";
}

async function findScriptGeneratedPlayerUrl(html, baseUrl) {
  const scriptSources = Array.from(
    html.matchAll(/<script[^>]+src=['"]([^'"]+)['"][^>]*><\/script>/gi),
  ).map((match) => absolutizeUrl(match[1], baseUrl));

  const channel = extractScriptConfigValue(html, "channel");
  const group = extractScriptConfigValue(html, "g");
  const width = extractScriptConfigValue(html, "width") || "850";
  const height = extractScriptConfigValue(html, "height") || "480";

  for (const scriptUrl of scriptSources) {
    try {
      const response = await fetch(scriptUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/136.0 Safari/537.36",
        },
      });

      if (!response.ok) {
        continue;
      }

      const scriptText = await response.text();

      const iframeBase =
        scriptText.match(/src=https?:\/\/[^/'"]+/i)?.[0]?.replace(/^src=/i, "") ||
        scriptText.match(/https?:\/\/[^/'"]+/i)?.[0] ||
        "";

      const embeddedMatch = scriptText.match(/var\s+embedded\s*=\s*["']([^"']+)["']/i);
      const embedded = embeddedMatch?.[1] || "hembedplayer";

      if (iframeBase && channel && group) {
        return {
          url: `${iframeBase.replace(/\/$/, "")}/${embedded}/${channel}/${group}/${width}/${height}`,
          sourceType: "iframe",
        };
      }
    } catch {
      // ignore script fetch errors and fall back to normal resolution
    }
  }

  return null;
}

export async function resolveStreamSource(url, sourceType) {
  return resolveStreamSourceRecursive(url, sourceType, 0);
}

async function resolveStreamSourceRecursive(url, sourceType, depth) {
  const normalizedUrl = String(url || "").trim();

  if (!normalizedUrl) {
    return {
      resolvedUrl: "",
      resolvedSourceType: sourceType || "iframe",
      wasResolved: false,
    };
  }

  if ((sourceType || "").toLowerCase() === "hls" || normalizedUrl.toLowerCase().includes(".m3u8")) {
    return {
      resolvedUrl: normalizedUrl,
      resolvedSourceType: "hls",
      wasResolved: false,
    };
  }

  const cached = getCached(normalizedUrl);
  if (cached) {
    return cached;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    const response = await fetch(normalizedUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/136.0 Safari/537.36",
      },
      redirect: "follow",
      signal: controller.signal,
    });

    clearTimeout(timeout);

    const contentType = response.headers.get("content-type") || "";
    if (!response.ok || !contentType.includes("text/html")) {
      const fallback = {
        resolvedUrl: normalizedUrl,
        resolvedSourceType: sourceType || "iframe",
        wasResolved: false,
      };
      setCached(normalizedUrl, fallback);
      return fallback;
    }

    const html = await response.text();

    if (isThinPlayerWrapper(html)) {
      const wrapped = {
        resolvedUrl: response.url || normalizedUrl,
        resolvedSourceType: sourceType || "iframe",
        wasResolved: response.url !== normalizedUrl,
      };
      setCached(normalizedUrl, wrapped);
      return wrapped;
    }

    const found =
      (await findScriptGeneratedPlayerUrl(html, response.url || normalizedUrl)) ||
      findPlayableUrlInHtml(html, response.url || normalizedUrl);

    const resolved = found?.url
      ? {
          resolvedUrl: found.url,
          resolvedSourceType: found.sourceType,
          wasResolved: found.url !== normalizedUrl,
        }
      : {
          resolvedUrl: normalizedUrl,
          resolvedSourceType: sourceType || "iframe",
          wasResolved: false,
        };

    if (resolved.wasResolved && depth < 2) {
      const nested = await resolveStreamSourceRecursive(
        resolved.resolvedUrl,
        resolved.resolvedSourceType,
        depth + 1,
      );

      const finalResolved = {
        resolvedUrl: nested.resolvedUrl || resolved.resolvedUrl,
        resolvedSourceType: nested.resolvedSourceType || resolved.resolvedSourceType,
        wasResolved: true,
      };
      setCached(normalizedUrl, finalResolved);
      return finalResolved;
    }

    setCached(normalizedUrl, resolved);
    return resolved;
  } catch {
    const fallback = {
      resolvedUrl: normalizedUrl,
      resolvedSourceType: sourceType || "iframe",
      wasResolved: false,
    };
    setCached(normalizedUrl, fallback);
    return fallback;
  }
}
