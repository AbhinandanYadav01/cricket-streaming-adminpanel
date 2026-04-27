import prismaPackage from "@prisma/client";
import { prisma } from "../lib/prisma.js";

const { MatchStatus } = prismaPackage;

const matchInclude = {
  streams: {
    orderBy: {
      displayOrder: "asc"
    }
  }
};

export function listMatches() {
  return prisma.match.findMany({
    include: matchInclude,
    orderBy: [
      { status: "asc" },
      { startTime: "desc" }
    ]
  });
}

export function listLiveMatches() {
  return prisma.match.findMany({
    where: {
      status: MatchStatus.LIVE
    },
    include: matchInclude,
    orderBy: {
      startTime: "asc"
    }
  });
}

export function findMatchById(matchId) {
  return prisma.match.findUnique({
    where: { id: matchId },
    include: matchInclude
  });
}

export function findMatchBySlug(slug) {
  return prisma.match.findUnique({
    where: { slug },
    include: matchInclude
  });
}

export async function getActiveStreamsByMatchId(matchId) {
  return prisma.match.findUnique({
    where: { id: matchId },
    include: {
      streams: {
        where: { isActive: true },
        orderBy: { displayOrder: "asc" }
      }
    }
  });
}

export function createMatch(data) {
  const { streams = [], ...matchData } = data;

  return prisma.match.create({
    data: {
      ...matchData,
      streams: {
        create: streams.map((stream, index) => ({
          label: stream.label || `Stream ${index + 1}`,
          iframeUrl: stream.iframeUrl,
          quality: stream.quality || null,
          isActive: stream.isActive ?? true,
          isPrimary: stream.isPrimary ?? index === 0,
          displayOrder: stream.displayOrder ?? index + 1
        }))
      }
    },
    include: matchInclude
  });
}

export function updateMatch(matchId, data) {
  const { streams, ...matchData } = data;

  return prisma.$transaction(async (tx) => {
    if (Array.isArray(streams)) {
      await tx.stream.deleteMany({
        where: { matchId }
      });
    }

    return tx.match.update({
      where: { id: matchId },
      data: {
        ...matchData,
        ...(Array.isArray(streams)
          ? {
              streams: {
                create: streams.map((stream, index) => ({
                  label: stream.label || `Stream ${index + 1}`,
                  iframeUrl: stream.iframeUrl,
                  quality: stream.quality || null,
                  isActive: stream.isActive ?? true,
                  isPrimary: stream.isPrimary ?? index === 0,
                  displayOrder: stream.displayOrder ?? index + 1
                }))
              }
            }
          : {})
      },
      include: matchInclude
    });
  });
}

export function deleteMatch(matchId) {
  return prisma.match.delete({
    where: { id: matchId }
  });
}

export function addStreamToMatch(matchId, streamData) {
  return prisma.stream.create({
    data: {
      matchId,
      label: streamData.label || "Stream",
      iframeUrl: streamData.iframeUrl,
      quality: streamData.quality || null,
      displayOrder: streamData.displayOrder,
      isActive: streamData.isActive ?? true,
      isPrimary: streamData.isPrimary ?? false
    }
  });
}

export function updateStream(streamId, data) {
  return prisma.stream.update({
    where: { id: streamId },
    data
  });
}

export function disableStreamByUrl(matchId, iframeUrl) {
  return prisma.stream.updateMany({
    where: {
      matchId,
      iframeUrl
    },
    data: {
      isActive: false
    }
  });
}

export function logStreamWatch({ matchId, userId, ipAddress }) {
  return prisma.streamLog.create({
    data: {
      matchId,
      userId,
      ipAddress
    }
  });
}
