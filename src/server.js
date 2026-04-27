import app from "./server-app/index.js";

const port = Number(process.env.PORT) || 4000;
const host = "http://localhost";

app.listen(port, () => {
  console.log(`CricWave backend running at ${host}:${port}`);
  console.log(`Open API health: ${host}:${port}/api/health`);
  console.log(`Open Admin panel: ${host}:${port}/admin/login`);
});
