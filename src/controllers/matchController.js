import {
  findMatchById,
  findMatchBySlug,
  getActiveStreamsByMatchId,
  listLiveMatches,
  listMatches,
  logStreamWatch
} from "../models/matchModel.js";
import { resolveStreamSource } from "../utils/streamResolver.js";
import { fetchCricapiScores } from "../services/cricapiScores.js";

function detectStreamSourceType(stream = {}) {
  const explicitType = String(
    stream.sourceType || stream.source_type || stream.type || "",
  ).toLowerCase();

  if (explicitType === "hls" || explicitType === "iframe") {
    return explicitType;
  }

  const url = String(stream.iframeUrl || stream.iframe_url || stream.url || "").toLowerCase();
  return url.includes(".m3u8") ? "hls" : "iframe";
}

function serializeStream(stream) {
  return {
    id: stream?.id,
    label: stream?.label,
    iframe_url: stream?.iframeUrl || null,
    url: stream?.iframeUrl || null,
    source_type: detectStreamSourceType(stream),
    quality: stream?.quality || null,
    is_active: stream?.isActive ?? true,
    display_order: stream?.displayOrder ?? null,
    is_primary: stream?.isPrimary ?? false
  };
}

async function serializeResolvedStream(stream) {
  const originalType = detectStreamSourceType(stream);
  const resolution = await resolveStreamSource(stream.iframeUrl, originalType);

  return {
    id: stream?.id,
    label: stream?.label,
    iframe_url: stream?.iframeUrl || null,
    url: resolution.resolvedUrl || stream?.iframeUrl || null,
    original_url: stream?.iframeUrl || null,
    source_type: resolution.resolvedSourceType || originalType,
    original_source_type: originalType,
    was_resolved: resolution.wasResolved,
    quality: stream?.quality || null,
    is_active: stream?.isActive ?? true,
    display_order: stream?.displayOrder ?? null,
    is_primary: stream?.isPrimary ?? false
  };
}

function serializeMatch(match) {
  return {
    id: match.id,
    slug: match.slug,
    title: match.title,
    team1: match.team1,
    team2: match.team2,
    match_type: match.matchType,
    venue: match.venue,
    start_time: match.startTime,
    status: match.status.toLowerCase(),
    thumbnail: match.thumbnail,
    summary: match.summary,
    score: match.score,
    live_score: match.liveScore,
    iframe_url:
      (match.streams || []).find((stream) => stream?.isPrimary)?.iframeUrl ||
      match.streams?.[0]?.iframeUrl ||
      null,
    backup_iframe_url: (match.streams || []).find((stream) => !stream?.isPrimary)?.iframeUrl || null,
    streams: (match.streams || []).filter(Boolean).map(serializeStream)
  };
}

export async function getMatches(_req, res, next) {
  try {
    const matches = await listMatches();
    res.json({
      matches: matches.map(serializeMatch)
    });
  } catch (error) {
    next(error);
  }
}

export async function getLiveMatches(_req, res, next) {
  try {
    const matches = await listLiveMatches();
    res.json({
      matches: matches.map(serializeMatch)
    });
  } catch (error) {
    next(error);
  }
}

export async function getMatchById(req, res, next) {
  try {
    const match = await findMatchById(req.params.id);

    if (!match) {
      const error = new Error("Match not found");
      error.statusCode = 404;
      throw error;
    }

    res.json({
      match: serializeMatch(match)
    });
  } catch (error) {
    next(error);
  }
}

export async function getMatchBySlugController(req, res, next) {
  try {
    const match = await findMatchBySlug(req.params.slug);

    if (!match) {
      const error = new Error("Match not found");
      error.statusCode = 404;
      throw error;
    }

    const resolvedStreams = await Promise.all((match.streams || []).filter(Boolean).map(serializeResolvedStream));

    res.json({
      match: {
        ...serializeMatch(match),
        streams: resolvedStreams,
        iframe_url:
          resolvedStreams.find((stream) => stream.is_primary)?.url ||
          resolvedStreams[0]?.url ||
          null,
        backup_iframe_url:
          resolvedStreams.find((stream) => !stream.is_primary)?.url || null
      }
    });
  } catch (error) {
    next(error);
  }
}

export async function getMatchStreams(req, res, next) {
  try {
    const match = await getActiveStreamsByMatchId(req.params.id);

    if (!match) {
      const error = new Error("Match not found");
      error.statusCode = 404;
      throw error;
    }

    const streams = await Promise.all(
      match.streams.filter(Boolean).map(async (stream) => {
        const originalType = detectStreamSourceType(stream);
        const resolution = await resolveStreamSource(stream.iframeUrl, originalType);

        return {
          id: stream.id,
          label: stream.label,
          url: resolution.resolvedUrl || stream.iframeUrl,
          original_url: stream.iframeUrl,
          source_type: resolution.resolvedSourceType || originalType,
          original_source_type: originalType,
          was_resolved: resolution.wasResolved,
          priority: stream.displayOrder,
          quality: stream.quality
        };
      }),
    );

    res.json({
      matchId: match.id,
      streams
    });
  } catch (error) {
    next(error);
  }
}

export async function logWatchEvent(req, res, next) {
  try {
    const { id } = req.params;
    const match = await findMatchById(id);

    if (!match) {
      const error = new Error("Match not found");
      error.statusCode = 404;
      throw error;
    }

    await logStreamWatch({
      matchId: id,
      userId: req.user?.id || null,
      ipAddress: req.ip
    });

    res.status(201).json({
      message: "Watch logged"
    });
  } catch (error) {
    next(error);
  }
}

export async function getLiveScores(_req, res, next) {
  try {
    const payload = await fetchCricapiScores();
    res.json(payload);
  } catch (error) {
    next(error);
  }
}
