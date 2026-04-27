import cors from "cors";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import express from "express";
import morgan from "morgan";
import { adminRoutes, authRoutes, matchRoutes } from "../api/index.js";
import { errorHandler, notFoundHandler } from "../middleware/errorMiddleware.js";
import { attachAdminProxy } from "../proxy/adminProxy.js";

dotenv.config();

const app = express();
app.disable("x-powered-by");
const isProd = process.env.NODE_ENV === "production";

function parseAllowedOrigins() {
  const raw = String(process.env.CORS_ORIGINS || "").trim();
  if (!raw) {
    return ["http://localhost:5173", "http://localhost:4000"];
  }

  return raw
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
}

app.use(
  cors({
    origin: isProd
      ? (origin, callback) => {
          if (!origin) return callback(null, true);
          const allowed = parseAllowedOrigins();
          return callback(null, allowed.includes(origin));
        }
      : true,
    credentials: true,
  }),
);
app.use(cookieParser());
app.use(express.json());
app.use(
  morgan("dev", {
    skip(req) {
      return (
        req.url.startsWith("/admin") ||
        req.url.startsWith("/_next") ||
        req.url === "/favicon.ico"
      );
    },
  }),
);

attachAdminProxy(app);

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api/auth", authRoutes);
app.use("/api", matchRoutes);
app.use("/api/admin", adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
