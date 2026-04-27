import crypto from "node:crypto";
import jwt from "jsonwebtoken";

const ACCESS_TOKEN_EXPIRES_IN = process.env.ACCESS_TOKEN_EXPIRES_IN || "7d";
const REFRESH_TOKEN_EXPIRES_IN = process.env.REFRESH_TOKEN_EXPIRES_IN || "30d";

function parseDurationToMs(value) {
  if (!value || typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  const match = /^(\d+)([smhd])$/i.exec(trimmed);
  if (!match) {
    return null;
  }

  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();

  switch (unit) {
    case "s":
      return amount * 1000;
    case "m":
      return amount * 60 * 1000;
    case "h":
      return amount * 60 * 60 * 1000;
    case "d":
      return amount * 24 * 60 * 60 * 1000;
    default:
      return null;
  }
}

function requireSecret(secret, name) {
  if (!secret) {
    throw new Error(`${name} is not configured`);
  }
}

export function signAccessToken(user) {
  requireSecret(process.env.JWT_ACCESS_SECRET, "JWT_ACCESS_SECRET");

  return jwt.sign(
    { sub: user.id, email: user.email, name: user.name },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: ACCESS_TOKEN_EXPIRES_IN }
  );
}

export function signRefreshToken(user) {
  requireSecret(process.env.JWT_REFRESH_SECRET, "JWT_REFRESH_SECRET");

  return jwt.sign(
    { sub: user.id, type: "refresh" },
    process.env.JWT_REFRESH_SECRET,
    {
      expiresIn: REFRESH_TOKEN_EXPIRES_IN,
      jwtid: crypto.randomUUID(),
    }
  );
}

export function verifyAccessToken(token) {
  requireSecret(process.env.JWT_ACCESS_SECRET, "JWT_ACCESS_SECRET");
  return jwt.verify(token, process.env.JWT_ACCESS_SECRET);
}

export function verifyRefreshToken(token) {
  requireSecret(process.env.JWT_REFRESH_SECRET, "JWT_REFRESH_SECRET");
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
}

export function getRefreshTokenExpiryDate() {
  const expiresAt = new Date();
  const durationMs = parseDurationToMs(REFRESH_TOKEN_EXPIRES_IN);
  if (durationMs) {
    expiresAt.setTime(expiresAt.getTime() + durationMs);
    return expiresAt;
  }
  expiresAt.setDate(expiresAt.getDate() + 30);
  return expiresAt;
}
