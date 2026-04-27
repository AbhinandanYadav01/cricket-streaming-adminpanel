import bcrypt from "bcryptjs";
import prismaPackage from "@prisma/client";
import {
  createUser,
  deleteAllUserRefreshTokens,
  deleteRefreshToken,
  findRefreshToken,
  findUserByEmail
} from "../models/authModel.js";
import {
  getRefreshTokenExpiryDate,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken
} from "../utils/tokens.js";

const { UserRole } = prismaPackage;

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
  };
}

function setRefreshTokenCookie(res, refreshToken) {
  const isProd = process.env.NODE_ENV === "production";
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/api/auth/refresh",
    maxAge: 7 * 24 * 60 * 60 * 1000
  });
}

function clearRefreshTokenCookie(res) {
  const isProd = process.env.NODE_ENV === "production";
  res.clearCookie("refreshToken", {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/api/auth/refresh"
  });
}

async function createRefreshSession(userId, token) {
  const { storeRefreshToken } = await import("../models/authModel.js");
  return storeRefreshToken({
    token,
    userId,
    expiresAt: getRefreshTokenExpiryDate()
  });
}

export async function register(req, res, next) {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      const error = new Error("Name, email, and password are required");
      error.statusCode = 400;
      throw error;
    }

    const existingUser = await findUserByEmail(email.toLowerCase().trim());

    if (existingUser) {
      const error = new Error("User already exists");
      error.statusCode = 409;
      throw error;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await createUser({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      role: role === "ADMIN" ? UserRole.ADMIN : UserRole.USER
    });

    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken(user);

    await deleteAllUserRefreshTokens(user.id);
    await createRefreshSession(user.id, refreshToken);
    setRefreshTokenCookie(res, refreshToken);

    res.status(201).json({
      message: "Registered successfully",
      accessToken,
      user: sanitizeUser(user)
    });
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      const error = new Error("Email and password are required");
      error.statusCode = 400;
      throw error;
    }

    const user = await findUserByEmail(email.toLowerCase().trim());

    if (!user || user.isBanned) {
      const error = new Error("Invalid credentials");
      error.statusCode = 401;
      throw error;
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);

    if (!passwordMatches) {
      const error = new Error("Invalid credentials");
      error.statusCode = 401;
      throw error;
    }

    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken(user);

    await deleteAllUserRefreshTokens(user.id);
    await createRefreshSession(user.id, refreshToken);
    setRefreshTokenCookie(res, refreshToken);

    res.json({
      message: "Logged in successfully",
      accessToken,
      user: sanitizeUser(user)
    });
  } catch (error) {
    next(error);
  }
}

export async function logout(req, res, next) {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (refreshToken) {
      await deleteRefreshToken(refreshToken);
    }

    clearRefreshTokenCookie(res);

    res.json({
      message: "Logged out successfully"
    });
  } catch (error) {
    next(error);
  }
}

export async function refresh(req, res, next) {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      const error = new Error("Refresh token missing");
      error.statusCode = 401;
      throw error;
    }

    const payload = verifyRefreshToken(refreshToken);
    const storedToken = await findRefreshToken(refreshToken);

    if (!storedToken || storedToken.userId !== payload.sub || storedToken.user.isBanned) {
      const error = new Error("Invalid refresh token");
      error.statusCode = 401;
      throw error;
    }

    if (storedToken.expiresAt.getTime() < Date.now()) {
      await deleteRefreshToken(refreshToken);
      const error = new Error("Refresh token expired");
      error.statusCode = 401;
      throw error;
    }

    const accessToken = signAccessToken(storedToken.user);
    const nextRefreshToken = signRefreshToken(storedToken.user);

    await deleteRefreshToken(refreshToken);
    await createRefreshSession(storedToken.user.id, nextRefreshToken);
    setRefreshTokenCookie(res, nextRefreshToken);

    res.json({
      accessToken,
      user: sanitizeUser(storedToken.user)
    });
  } catch (error) {
    next(error);
  }
}

export async function me(req, res) {
  res.json({
    user: req.user
  });
}
