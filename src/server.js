import app from "./server-app/index.js";

const port = Number(process.env.PORT) || 4000;
const host = "http://localhost";

if (process.env.NODE_ENV === "production") {
  const required = ["DATABASE_URL", "JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"];
  const missing = required.filter((key) => !String(process.env[key] || "").trim());
  if (missing.length) {
    // eslint-disable-next-line no-console
    console.error(`Missing required env vars: ${missing.join(", ")}`);
    process.exit(1);
  }
}

app.listen(port, () => {
  console.log(`CricWave backend running at ${host}:${port}`);
  console.log(`Open API health: ${host}:${port}/api/health`);
  console.log(`Open Admin panel: ${host}:${port}/admin/login`);
});
