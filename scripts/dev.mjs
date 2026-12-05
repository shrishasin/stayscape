import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";

const isWin = process.platform === "win32";
const npxBin = isWin ? "npx.cmd" : "npx";

function readDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const envPath = path.join(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return "";
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const match = line.match(/^DATABASE_URL\s*=\s*"?([^"\r\n]+)"?/);
    if (match) return match[1];
  }
  return "";
}

function isPortOpen(host, port) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    socket.setTimeout(1000);
    socket.on("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.on("error", () => resolve(false));
    socket.on("timeout", () => {
      socket.destroy();
      resolve(false);
    });
  });
}

async function ensureLocalPostgres() {
  const dbUrl = readDatabaseUrl();
  if (!dbUrl.includes("localhost:51214") && !dbUrl.includes("127.0.0.1:51214")) {
    return;
  }
  const open = await isPortOpen("127.0.0.1", 51214);
  if (open) {
    console.log("[StayScape] Local PostgreSQL already running on port 51214.");
    return;
  }

  console.log("[StayScape] Starting local Prisma Postgres server (stayscape)...");
  const res = spawnSync(npxBin, ["prisma", "dev", "start", "stayscape"], {
    stdio: "inherit",
    shell: isWin,
  });
  if (res.status !== 0) {
    console.warn(
      "[StayScape] Could not auto-start local Prisma Postgres. Ensure DATABASE_URL is reachable."
    );
  }
}

await ensureLocalPostgres();

const nextProc = spawn(npxBin, ["next", "dev", ...process.argv.slice(2)], {
  stdio: "inherit",
  shell: isWin,
});

nextProc.on("exit", (code) => {
  process.exit(code ?? 0);
});
