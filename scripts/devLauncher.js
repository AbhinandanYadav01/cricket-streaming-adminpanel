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
const adminUrl = "http://localhost:3001/admin/login";

function forwardOutput(data, writer) {
  const text = data.toString();
  writer.write(text);

  if (!opened && text.includes("Open API health:")) {
    opened = true;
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
