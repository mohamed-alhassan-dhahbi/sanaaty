import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const E2E_DIR = path.resolve(HERE, "..");
const REPO_ROOT = path.resolve(E2E_DIR, "..");
const BACKEND_DIR = path.join(REPO_ROOT, "sanaaty-back-end");
const FRONTEND_DIR = path.join(REPO_ROOT, "sanaaty-front-end");
const BACKEND_JAR = path.join(
  BACKEND_DIR,
  "target",
  "sanaaty-back-end-0.0.1-SNAPSHOT.jar",
);
const COMPOSE_FILE = path.join(E2E_DIR, "docker-compose.yml");
const LOGS_DIR = path.join(E2E_DIR, ".logs");
const UPLOADS_DIR = path.join(E2E_DIR, ".uploads");
const SEED_FILE = path.join(E2E_DIR, ".seed.json");

const BACKEND_PORT = 18081;
const FRONTEND_PORT = 3100;
const FRONTEND_DOWN_PORT = 3102;
const MAILPIT_PORT = 18080;
const DB_PORT = 55433;
const DEAD_URL = "http://127.0.0.1:39999";

const children = [];
let cleaned = false;

function log(message) {
  console.log(`[e2e] ${message}`);
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    stdio: "inherit",
    ...options,
  });
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(
      `Commande échouée (${result.status}): ${command} ${args.join(" ")}`,
    );
  }
}

function newestMtime(target) {
  if (!fs.existsSync(target)) {
    return 0;
  }
  const stat = fs.statSync(target);
  if (stat.isFile()) {
    return stat.mtimeMs;
  }
  let newest = 0;
  for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
    newest = Math.max(newest, newestMtime(path.join(target, entry.name)));
  }
  return newest;
}

function backendJarIsStale() {
  if (!fs.existsSync(BACKEND_JAR)) {
    return true;
  }
  const jarMtime = fs.statSync(BACKEND_JAR).mtimeMs;
  const sources = [path.join(BACKEND_DIR, "src", "main"), path.join(BACKEND_DIR, "pom.xml")];
  return sources.some((source) => newestMtime(source) > jarMtime);
}

function frontendBuildIsStale() {
  const buildId = path.join(FRONTEND_DIR, ".next", "BUILD_ID");
  if (!fs.existsSync(buildId)) {
    return true;
  }
  const buildMtime = fs.statSync(buildId).mtimeMs;
  const sources = [
    path.join(FRONTEND_DIR, "src"),
    path.join(FRONTEND_DIR, "public"),
    path.join(FRONTEND_DIR, "package.json"),
    path.join(FRONTEND_DIR, "next.config.ts"),
    path.join(FRONTEND_DIR, "tsconfig.json"),
    path.join(FRONTEND_DIR, "postcss.config.mjs"),
  ];
  return sources.some((source) => newestMtime(source) > buildMtime);
}

async function waitForHttp(url, timeoutMs, { anyStatus = false } = {}) {
  const deadline = Date.now() + timeoutMs;
  let lastError = null;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (anyStatus || response.ok) {
        return response;
      }
      lastError = new Error(`HTTP ${response.status} sur ${url}`);
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  throw new Error(`Timeout en attendant ${url}: ${lastError?.message ?? "inconnu"}`);
}

function spawnLogged(name, command, args, { cwd, env }) {
  const logPath = path.join(LOGS_DIR, `${name}.log`);
  fs.writeFileSync(logPath, "", "utf8");
  const stream = fs.createWriteStream(logPath, { flags: "a" });
  const child = spawn(command, args, {
    cwd,
    env,
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });
  child.stdout.pipe(stream);
  child.stderr.pipe(stream);
  child.on("exit", () => {
    stream.end();
  });
  children.push({ name, child, logPath });
  return child;
}

function killChild(child) {
  if (!child || child.exitCode !== null) {
    return;
  }
  if (process.platform === "win32") {
    spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
      stdio: "ignore",
    });
    return;
  }
  child.kill("SIGTERM");
  setTimeout(() => {
    if (child.exitCode === null) {
      child.kill("SIGKILL");
    }
  }, 3000).unref();
}

function tailLog(filePath, lines = 30) {
  try {
    const content = fs.readFileSync(filePath, "utf8").trimEnd().split(/\r?\n/);
    return content.slice(-lines).join("\n");
  } catch {
    return "";
  }
}

async function composeDown() {
  spawnSync("docker", ["compose", "-f", COMPOSE_FILE, "down", "-v", "--remove-orphans"], {
    stdio: "ignore",
  });
}

async function cleanup() {
  if (cleaned) {
    return;
  }
  cleaned = true;
  for (const { child } of children) {
    killChild(child);
  }
  if (!process.env.E2E_KEEP) {
    await composeDown();
  }
}

function resolvePlaywrightCli() {
  try {
    const require = createRequire(import.meta.url);
    return require.resolve("playwright/cli");
  } catch {
    const candidates = [
      path.join(E2E_DIR, "node_modules", "playwright", "cli.js"),
      path.join(E2E_DIR, "node_modules", "@playwright", "test", "cli.js"),
    ];
    const found = candidates.find((candidate) => fs.existsSync(candidate));
    if (found) {
      return found;
    }
    throw new Error("CLI Playwright introuvable. Lancez `npm install` dans e2e/.");
  }
}

async function main() {
  fs.mkdirSync(LOGS_DIR, { recursive: true });
  fs.rmSync(UPLOADS_DIR, { recursive: true, force: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  fs.rmSync(SEED_FILE, { force: true });

  log("Nettoyage des conteneurs E2E puis démarrage PostgreSQL/PostGIS et Mailpit");
  await composeDown();
  run("docker", ["compose", "-f", COMPOSE_FILE, "up", "-d", "--wait"]);

  const dbDeadline = Date.now() + 45_000;
  while (Date.now() < dbDeadline) {
    const ready = spawnSync(
      "docker",
      ["exec", "sanaaty-e2e-db", "pg_isready", "-U", "sanaaty", "-d", "sanaaty_e2e"],
      { stdio: "ignore" },
    );
    if (ready.status === 0) {
      break;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  await waitForHttp(`http://127.0.0.1:${MAILPIT_PORT}/api/v1/info`, 30_000);

  if (process.env.E2E_REBUILD_BACKEND === "1" || backendJarIsStale()) {
    log("Build du jar backend (Maven Docker, Java 21)");
    const m2 = path.join(os.homedir(), ".m2");
    fs.mkdirSync(m2, { recursive: true });
    const toDockerPath = (value) => value.replaceAll("\\", "/");
    run(
      "docker",
      [
        "run",
        "--rm",
        "-v",
        `${toDockerPath(BACKEND_DIR)}:/app`,
        "-v",
        `${toDockerPath(m2)}:/root/.m2`,
        "-w",
        "/app",
        "maven:3.9-eclipse-temurin-21",
        "mvn",
        "-B",
        "-ntp",
        "-DskipTests",
        "-Dmaven.test.skip=true",
        "-Djava.version=21",
        "-Dmaven.compiler.release=21",
        "clean",
        "package",
      ],
      { cwd: REPO_ROOT },
    );
  }

  log(`Démarrage du backend Spring Boot sur le port ${BACKEND_PORT}`);
  const backend = spawnLogged(
    "backend",
    process.env.JAVA_BIN ?? "java",
    ["-jar", BACKEND_JAR, `--server.port=${BACKEND_PORT}`],
    {
      cwd: BACKEND_DIR,
      env: {
        ...process.env,
        SPRING_DATASOURCE_URL: `jdbc:postgresql://127.0.0.1:${DB_PORT}/sanaaty_e2e`,
        SPRING_DATASOURCE_USERNAME: "sanaaty",
        SPRING_DATASOURCE_PASSWORD: "sanaaty_e2e",
        SPRING_JPA_HIBERNATE_DDL_AUTO: "validate",
        SPRING_MAIL_HOST: "127.0.0.1",
        SPRING_MAIL_PORT: "18025",
        SPRING_MAIL_USERNAME: "",
        SPRING_MAIL_PASSWORD: "",
        SPRING_MAIL_SMTP_AUTH: "false",
        SPRING_MAIL_SMTP_STARTTLS_ENABLE: "false",
        APP_MAIL_FROM: "noreply@sanaaty.test",
        APP_PRODUCTS_UPLOAD_DIR: UPLOADS_DIR,
        JWT_SECRET: "ZTJlLXNhbmFhdHktand0LXNlY3JldC1mb3ItdGVzdHMtMDEyMzQ1Njc4OQ==",
        INTERNAL_SERVICE_API_KEY: "e2e-internal-service-key",
        CORS_ALLOWED_ORIGINS: "http://localhost:8081",
      },
    },
  );

  const backendDeadline = Date.now() + 90_000;
  let backendReady = false;
  while (Date.now() < backendDeadline) {
    if (backend.exitCode !== null) {
      console.error(tailLog(path.join(LOGS_DIR, "backend.log"), 60));
      throw new Error("Le backend E2E s'est arrêté au démarrage");
    }
    try {
      const response = await fetch(`http://127.0.0.1:${BACKEND_PORT}/api/trades`);
      if (response.ok) {
        backendReady = true;
        break;
      }
    } catch {
      // backend still booting
    }
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  if (!backendReady) {
    console.error(tailLog(path.join(LOGS_DIR, "backend.log"), 60));
    throw new Error(`Le backend E2E n'a pas répondu sur le port ${BACKEND_PORT}`);
  }

  log("Seed des données E2E via API + Mailpit + SQL admin");
  run(process.execPath, [path.join(HERE, "seed.mjs")], {
    cwd: E2E_DIR,
    env: {
      ...process.env,
      E2E_API_URL: `http://127.0.0.1:${BACKEND_PORT}`,
      E2E_MAILPIT_URL: `http://127.0.0.1:${MAILPIT_PORT}`,
      E2E_PG_CONTAINER: "sanaaty-e2e-db",
    },
  });

  if (process.env.E2E_REBUILD_FRONTEND === "1" || frontendBuildIsStale()) {
    log("Build Next.js du frontend");
    run(
      process.execPath,
      [path.join(FRONTEND_DIR, "node_modules", "next", "dist", "bin", "next"), "build"],
      {
        cwd: FRONTEND_DIR,
        env: {
          ...process.env,
          NEXT_TELEMETRY_DISABLED: "1",
          API_INTERNAL_URL: `http://127.0.0.1:${BACKEND_PORT}`,
          AI_SERVICE_URL: DEAD_URL,
        },
      },
    );
  }

  const nextBin = path.join(FRONTEND_DIR, "node_modules", "next", "dist", "bin", "next");
  const sharedNextEnv = {
    ...process.env,
    NODE_ENV: "production",
    NEXT_TELEMETRY_DISABLED: "1",
  };

  log(`Démarrage du frontend Next.js sur les ports ${FRONTEND_PORT} et ${FRONTEND_DOWN_PORT}`);
  spawnLogged("frontend", process.execPath, [nextBin, "start", "-p", String(FRONTEND_PORT)], {
    cwd: FRONTEND_DIR,
    env: {
      ...sharedNextEnv,
      API_INTERNAL_URL: `http://127.0.0.1:${BACKEND_PORT}`,
      AI_SERVICE_URL: DEAD_URL,
    },
  });
  spawnLogged(
    "frontend-down",
    process.execPath,
    [nextBin, "start", "-p", String(FRONTEND_DOWN_PORT)],
    {
      cwd: FRONTEND_DIR,
      env: {
        ...sharedNextEnv,
        API_INTERNAL_URL: DEAD_URL,
        AI_SERVICE_URL: DEAD_URL,
      },
    },
  );

  await waitForHttp(`http://localhost:${FRONTEND_PORT}/api/session`, 45_000, {
    anyStatus: true,
  });
  await waitForHttp(`http://localhost:${FRONTEND_DOWN_PORT}/api/session`, 45_000, {
    anyStatus: true,
  });

  log("Exécution de la suite Playwright");
  const cli = resolvePlaywrightCli();
  const channel = process.env.E2E_CHANNEL ?? "chrome";
  const result = spawnSync(process.execPath, [cli, "test", ...process.argv.slice(2)], {
    cwd: E2E_DIR,
    stdio: "inherit",
    env: {
      ...process.env,
      E2E_BASE_URL: `http://localhost:${FRONTEND_PORT}`,
      E2E_DOWN_BASE_URL: `http://localhost:${FRONTEND_DOWN_PORT}`,
      E2E_CHANNEL: channel === "default" ? "" : channel,
    },
  });
  if (result.signal) {
    throw new Error(`Playwright interrompu par ${result.signal}`);
  }
  process.exitCode = result.status ?? 1;
}

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, async () => {
    await cleanup();
    process.exit(130);
  });
}

try {
  await main();
} catch (error) {
  console.error(`[e2e] ÉCHEC: ${error instanceof Error ? error.message : error}`);
  process.exitCode = 1;
} finally {
  await cleanup();
}
