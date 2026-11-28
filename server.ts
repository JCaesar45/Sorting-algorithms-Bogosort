import { createServer, IncomingMessage, ServerResponse } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { bogosort } from "./bogosort";
import { WaitlistStore } from "./store";

const PORT = Number(process.env.PORT ?? 3000);
const ROOT = resolve(__dirname, "..");
const PUBLIC_DIR = join(ROOT, "public");
const store = new WaitlistStore(process.env.DATA_FILE ?? join(ROOT, "data", "waitlist.json"));

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon"
};

const MAX_ITEMS = 9;
const MAX_BUDGET = 5_000_000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const hits = new Map<string, { count: number; resetAt: number }>();
function limited(ip: string): boolean {
  const now = Date.now();
  const slot = hits.get(ip);
  if (!slot || slot.resetAt < now) {
    hits.set(ip, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  slot.count++;
  return slot.count > 30;
}

function send(res: ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": MIME[".json"] as string,
    "Content-Length": Buffer.byteLength(payload),
    "X-Content-Type-Options": "nosniff"
  });
  res.end(payload);
}

function readJson(req: IncomingMessage): Promise<unknown> {
  return new Promise((ok, fail) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > 10_000) {
        fail(new Error("payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        ok(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        fail(new Error("invalid JSON"));
      }
    });
    req.on("error", fail);
  });
}

async function handleApi(req: IncomingMessage, res: ServerResponse, path: string): Promise<void> {
  if (path === "/api/health" && req.method === "GET") {
    return send(res, 200, { status: "ok", uptime: Math.round(process.uptime()), waitlist: await store.count() });
  }

  if (req.method !== "POST") return send(res, 405, { error: "method not allowed" });

  const ip = req.socket.remoteAddress ?? "unknown";
  if (limited(ip)) return send(res, 429, { error: "too many requests, try again in a minute" });

  let body: unknown;
  try {
    body = await readJson(req);
  } catch (err) {
    return send(res, 400, { error: (err as Error).message });
  }
  const data = (body ?? {}) as Record<string, unknown>;

  if (path === "/api/waitlist") {
    const email = typeof data.email === "string" ? data.email.trim() : "";
    if (email.length > 254 || !EMAIL_RE.test(email)) {
      return send(res, 422, { error: "enter a valid email address" });
    }
    const outcome = await store.add(email);
    return send(res, outcome === "added" ? 201 : 200, { status: outcome });
  }

  if (path === "/api/bogosort") {
    const values = data.values;
    if (
      !Array.isArray(values) ||
      values.length < 1 ||
      values.length > MAX_ITEMS ||
      !values.every((v) => typeof v === "number" && Number.isFinite(v))
    ) {
      return send(res, 422, { error: `values must be 1 to ${MAX_ITEMS} finite numbers` });
    }
    const seed = typeof data.seed === "number" && Number.isFinite(data.seed) ? data.seed : Date.now();
    const asked = typeof data.maxShuffles === "number" && data.maxShuffles > 0 ? Math.floor(data.maxShuffles) : 1_000_000;
    const started = process.hrtime.bigint();
    const result = bogosort(values as number[], seed, Math.min(asked, MAX_BUDGET));
    const ms = Number(process.hrtime.bigint() - started) / 1e6;
    return send(res, result.exhausted ? 408 : 200, { ...result, seed, ms: Math.round(ms * 100) / 100 });
  }

  return send(res, 404, { error: "not found" });
}

async function handleStatic(res: ServerResponse, path: string): Promise<void> {
  const rel = path === "/" ? "/index.html" : path;
  let decoded: string;
  try {
    decoded = decodeURIComponent(rel);
  } catch {
    return send(res, 400, { error: "bad path" });
  }
  const file = resolve(PUBLIC_DIR, "." + decoded);
  if (file !== PUBLIC_DIR && !file.startsWith(PUBLIC_DIR + sep)) {
    return send(res, 403, { error: "forbidden" });
  }
  try {
    const bytes = await readFile(file);
    res.writeHead(200, {
      "Content-Type": MIME[extname(file)] ?? "application/octet-stream",
      "Content-Length": bytes.length,
      "X-Content-Type-Options": "nosniff"
    });
    res.end(bytes);
  } catch {
    send(res, 404, { error: "not found" });
  }
}

const server = createServer((req, res) => {
  const path = new URL(req.url ?? "/", "http://localhost").pathname;
  const job = path.startsWith("/api/")
    ? handleApi(req, res, path)
    : req.method === "GET" || req.method === "HEAD"
      ? handleStatic(res, path)
      : Promise.resolve(send(res, 405, { error: "method not allowed" }));
  job.catch(() => {
    if (!res.headersSent) send(res, 500, { error: "server error" });
    else res.end();
  });
});

server.listen(PORT, () => {
  console.log(`Maison Bogo listening on http://localhost:${PORT}`);
});
