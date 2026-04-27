import prismaPackage from "@prisma/client";
import {
  addStreamToMatch,
  createMatch,
  deleteMatch,
  disableStreamByUrl,
  findMatchById,
  listMatches,
  updateMatch
} from "../models/matchModel.js";

const { MatchStatus, MatchType } = prismaPackage;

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
    streams: (match.streams || [])
      .filter(Boolean)
      .map((stream) => ({
        id: stream?.id,
        label: stream?.label,
        iframe_url: stream?.iframeUrl || null,
        url: stream?.iframeUrl || null,
        source_type: detectStreamSourceType(stream),
        quality: stream?.quality || null,
        is_active: stream?.isActive ?? true,
        display_order: stream?.displayOrder ?? null,
        is_primary: stream?.isPrimary ?? false
      }))
  };
}

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeStatus(status) {
  const value = String(status || "").toUpperCase();
  if (!MatchStatus[value]) {
    return null;
  }
  return MatchStatus[value];
}

function normalizeMatchType(matchType) {
  const value = String(matchType || "").toUpperCase();
  if (!MatchType[value]) {
    return null;
  }
  return MatchType[value];
}

function normalizeStreams(body) {
  if (Array.isArray(body.streams)) {
    return body.streams
      .filter((stream) => stream?.iframeUrl || stream?.iframe_url || stream?.url)
      .map((stream, index) => ({
        label: stream.label || `Stream ${index + 1}`,
        iframeUrl: stream.iframeUrl || stream.iframe_url || stream.url,
        sourceType: detectStreamSourceType(stream),
        quality: stream.quality || null,
        isActive: stream.isActive ?? stream.is_active ?? true,
        isPrimary: stream.isPrimary ?? stream.is_primary ?? index === 0,
        displayOrder: Number(stream.displayOrder ?? stream.display_order ?? index + 1)
      }));
  }

  const primary = body.iframe_url || body.primary_iframe_url || body.iframeUrl;
  const backup = body.backup_iframe_url || body.backupIframeUrl;
  const sources = [];

  if (primary) {
    sources.push({
      label: "Stream 1",
      iframeUrl: primary,
      sourceType: detectStreamSourceType({ iframeUrl: primary }),
      isActive: true,
      isPrimary: true,
      displayOrder: 1
    });
  }

  if (backup) {
    sources.push({
      label: "Stream 2",
      iframeUrl: backup,
      sourceType: detectStreamSourceType({ iframeUrl: backup }),
      isActive: true,
      isPrimary: false,
      displayOrder: 2
    });
  }

  return sources;
}

function normalizeMatchPayload(body = {}, existingMatch) {
  const safeBody = body || {};
  const team1 = (safeBody.team1 || safeBody.teamA || "").trim();
  const team2 = (safeBody.team2 || safeBody.teamB || "").trim();
  const matchType = normalizeMatchType(safeBody.match_type || safeBody.matchType);
  const status = normalizeStatus(safeBody.status);
  const venue = (safeBody.venue || "").trim();
  const startTime = safeBody.start_time || safeBody.startTime;
  const slugBase = safeBody.slug || `${team1}-vs-${team2}`;

  if (!team1 || !team2 || !matchType || !status || !venue || !startTime) {
    const error = new Error("team1, team2, match_type, venue, start_time and status are required");
    error.statusCode = 400;
    throw error;
  }

  return {
    slug: slugify(slugBase),
    title: safeBody.title?.trim() || `${team1} vs ${team2}`,
    team1,
    team2,
    matchType,
    venue,
    startTime: new Date(startTime),
    status,
    thumbnail: safeBody.thumbnail || safeBody.thumbnail_url || existingMatch?.thumbnail || null,
    summary: safeBody.summary || existingMatch?.summary || null,
    score: safeBody.score || existingMatch?.score || null,
    liveScore: safeBody.live_score || safeBody.liveScore || existingMatch?.liveScore || null,
    streams: normalizeStreams(safeBody)
  };
}

export async function adminListMatches(_req, res, next) {
  try {
    const matches = await listMatches();
    res.json({ matches: matches.map(serializeMatch) });
  } catch (error) {
    next(error);
  }
}

export async function createMatchController(req, res, next) {
  try {
    const payload = normalizeMatchPayload(req.body);
    const match = await createMatch(payload);
    res.status(201).json({
      message: "Match created successfully",
      match: serializeMatch(match)
    });
  } catch (error) {
    next(error);
  }
}

export async function updateMatchController(req, res, next) {
  try {
    const existingMatch = await findMatchById(req.params.id);

    if (!existingMatch) {
      const error = new Error("Match not found");
      error.statusCode = 404;
      throw error;
    }

    const payload = normalizeMatchPayload(req.body, existingMatch);
    const match = await updateMatch(req.params.id, payload);

    res.json({
      message: "Match updated successfully",
      match: serializeMatch(match)
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteMatchController(req, res, next) {
  try {
    const existingMatch = await findMatchById(req.params.id);

    if (!existingMatch) {
      const error = new Error("Match not found");
      error.statusCode = 404;
      throw error;
    }

    await deleteMatch(req.params.id);

    res.json({
      message: "Match deleted successfully"
    });
  } catch (error) {
    next(error);
  }
}

export async function addStream(req, res, next) {
  try {
    const { id } = req.params;
    const match = await findMatchById(id);

    if (!match) {
      const error = new Error("Match not found");
      error.statusCode = 404;
      throw error;
    }

    const iframeUrl = req.body.iframeUrl || req.body.iframe_url || req.body.url;
    const displayOrder = Number(req.body.displayOrder ?? req.body.display_order ?? req.body.priority ?? 1);

    if (!iframeUrl || !Number.isFinite(displayOrder)) {
      const error = new Error("Valid iframe URL and display order are required");
      error.statusCode = 400;
      throw error;
    }

    const stream = await addStreamToMatch(id, {
      label: req.body.label,
      iframeUrl,
      quality: req.body.quality,
      displayOrder,
      isActive: req.body.isActive ?? true,
      isPrimary: req.body.isPrimary ?? false
    });

    res.status(201).json({
      message: "Stream added successfully",
      stream: {
        id: stream?.id,
        label: stream?.label || "Stream",
        iframe_url: stream?.iframeUrl || iframeUrl,
        url: stream?.iframeUrl || iframeUrl,
        source_type: detectStreamSourceType(stream),
        quality: stream?.quality || null,
        is_active: stream?.isActive ?? true,
        display_order: stream?.displayOrder ?? displayOrder,
        is_primary: stream?.isPrimary ?? false
      }
    });
  } catch (error) {
    next(error);
  }
}

export async function disableStream(req, res, next) {
  try {
    const { id } = req.params;
    const iframeUrl = req.body.iframeUrl || req.body.iframe_url || req.body.url;

    if (!iframeUrl) {
      const error = new Error("Stream URL is required");
      error.statusCode = 400;
      throw error;
    }

    const match = await findMatchById(id);

    if (!match) {
      const error = new Error("Match not found");
      error.statusCode = 404;
      throw error;
    }

    const result = await disableStreamByUrl(id, iframeUrl);

    if (result.count === 0) {
      const error = new Error("Stream not found for this match");
      error.statusCode = 404;
      throw error;
    }

    res.json({
      message: "Stream disabled successfully",
      matchId: id,
      iframeUrl
    });
  } catch (error) {
    next(error);
  }
}
