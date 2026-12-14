import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";

const envPath = path.resolve(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  const parsed = dotenv.parse(fs.readFileSync(envPath));
  for (const [key, value] of Object.entries(parsed)) {
    if (value.trim() !== "") {
      process.env[key] = value;
    }
  }
}

const args = process.argv.slice(2);
const mode = args[0] === "start" ? "start" : "dev";

let port = process.env.PORT || "3000";
let host = "0.0.0.0";
const passthrough = [];

for (let i = 1; i < args.length; i++) {
  const arg = args[i];
  if (arg === "--port" || arg === "-p") {
    if (args[i + 1]) {
      port = args[i + 1];
      i++;
    }
  } else if (arg.startsWith("--port=")) {
    port = arg.slice("--port=".length);
  } else if (arg === "--host" || arg === "--hostname" || arg === "-H") {
    if (args[i + 1]) {
      host = args[i + 1];
      i++;
    }
  } else if (arg.startsWith("--host=")) {
    host = arg.slice("--host=".length);
  } else if (arg.startsWith("--hostname=")) {
    host = arg.slice("--hostname=".length);
  } else {
    passthrough.push(arg);
  }
}

const nextBin = path.resolve(process.cwd(), "node_modules/next/dist/bin/next");
const child = spawn(
  process.execPath,
  [nextBin, mode, "-p", port, "-H", host, ...passthrough],
  { stdio: "inherit" }
);

const forwardSignal = (signal) => {
  if (!child.killed) {
    child.kill(signal);
  }
};

process.on("SIGINT", () => forwardSignal("SIGINT"));
process.on("SIGTERM", () => forwardSignal("SIGTERM"));

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});
