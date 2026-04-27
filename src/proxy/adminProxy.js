import { createProxyMiddleware } from "http-proxy-middleware";

const adminProxyTarget = process.env.ADMIN_PROXY_TARGET || "http://localhost:3002";

const adminProxy = createProxyMiddleware({
  target: adminProxyTarget,
  changeOrigin: true,
  ws: true,
  logLevel: "silent",
});

export function attachAdminProxy(app) {
  app.get("/", (_req, res) => {
    res.redirect("/admin");
  });

  app.get("/favicon.ico", (_req, res) => {
    res.status(204).end();
  });

  app.use((req, res, next) => {
    if (req.url.startsWith("/admin") || req.url.startsWith("/_next")) {
      return adminProxy(req, res, next);
    }

    return next();
  });
}
