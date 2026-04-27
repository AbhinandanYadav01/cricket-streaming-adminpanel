import { findUserById } from "../models/authModel.js";
import { verifyAccessToken } from "../utils/tokens.js";

export async function protect(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      const error = new Error("Unauthorized");
      error.statusCode = 401;
      throw error;
    }

    const token = authHeader.split(" ")[1];
    const payload = verifyAccessToken(token);
    const user = await findUserById(payload.sub);

    if (!user || user.isBanned) {
      const error = new Error("Unauthorized");
      error.statusCode = 401;
      throw error;
    }

    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    };

    next();
  } catch (error) {
    error.statusCode = error.statusCode || 401;
    next(error);
  }
}

export function requireAdmin(req, _res, next) {
  if (!req.user || req.user.role !== "ADMIN") {
    const error = new Error("Admin access required");
    error.statusCode = 403;
    next(error);
    return;
  }

  next();
}
