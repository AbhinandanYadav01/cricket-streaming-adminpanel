import { spawn } from "node:child_process";

const existingNodeOptions = process.env.NODE_OPTIONS?.trim() || "";
const depWarningFlag = "--disable-warning=DEP0060";
const nodeOptions = existingNodeOptions.includes(depWarningFlag)
  ? existingNodeOptions
  : [existingNodeOptions, depWarningFlag].filter(Boolean).join(" ");

const child = spawn("node", ["--watch", "src/server.js"], {
  stdio: ["inherit", "pipe", "pipe"],
  env: {
    ...process.env,
    NODE_OPTIONS: nodeOptions,
  },
});

let opened = false;
const port = Number(process.env.PORT) || 4000;
const adminUrl = `http://localhost:${port}/admin/login`;

function forwardOutput(data, writer) {
  const text = data.toString();
  writer.write(text);

  if (!opened && text.includes("Open API health:")) {
    opened = true;
    process.stdout.write(`\nOpen Admin panel: ${adminUrl}\n`);
    setTimeout(() => {
      spawn("cmd", ["/c", "start", "", adminUrl], {
        stdio: "ignore"
      });
    }, 2000);
  }
}

child.stdout.on("data", (data) => forwardOutput(data, process.stdout));
child.stderr.on("data", (data) => forwardOutput(data, process.stderr));

child.on("exit", (code) => {
  process.exit(code ?? 0);
});

process.on("SIGINT", () => child.kill("SIGINT"));
process.on("SIGTERM", () => child.kill("SIGTERM"));
