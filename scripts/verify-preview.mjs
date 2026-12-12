import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const OUT_DIR = process.env.OUT_DIR
  ? path.resolve(process.env.OUT_DIR)
  : path.join(ROOT_DIR, "out");

const MAIN_ROUTES = [
  "/",
  "/manifesto/",
  "/historia/",
  "/arquivo-vivo/",
  "/projetos/",
  "/cultura/",
  "/tecnologia/",
  "/social/",
  "/solucoes/",
  "/entrar/",
  "/membro/",
  "/admin/",
  "/projetos/ver/",
];

const INITIATIVE_SLUGS = [
  "festa-inspira",
  "projeto-inspira-2020",
  "carnaboia",
  "tarore",
  "coletivo-cuida",
  "yoga-em-bonito",
  "mulheres-viajantes",
  "cinema-e-sessoes-de-filmes",
  "passeios-e-experiencias-em-bonito",
  "desafio-liga-jovem",
  "meu-bloquinho",
  "desapego",
  "guavira-photo",
  "olhares",
  "canto-dos-passaros",
  "respira-e-inspira",
  "rede-inspireelas",
  "hudi-pages",
  "lino",
  "vitrine-inspira",
  "lino-b2b",
  "presenca-negocios-locais",
  "producao-cultural-eventos",
];

const PROJECT_ROUTES = INITIATIVE_SLUGS.map((slug) => `/projetos/${slug}/`);
const ALL_HTML_ROUTES = [...MAIN_ROUTES, ...PROJECT_ROUTES];

const BROWSER_CANDIDATES = [
  process.env.BROWSER_PATH,
  "C:\\Users\\atene.adm\\AppData\\Local\\ms-playwright\\chromium-1254\\chrome-win64\\chrome.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/usr/bin/google-chrome",
].filter(Boolean);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".map": "application/json; charset=utf-8",
};

function walkFiles(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkFiles(fullPath));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }
  return files;
}

function inspectPngMetadataChunks(buffer) {
  const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (buffer.subarray(0, 8).compare(pngSignature) !== 0) {
    throw new Error("Invalid PNG signature");
  }
  const flagged = [];
  const sensitive = new Set(["eXIf", "tEXt", "iTXt", "zTXt"]);
  let offset = 8;
  while (offset + 8 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString("ascii", offset + 4, offset + 8);
    if (sensitive.has(type)) flagged.push(type);
    offset += 12 + length;
    if (type === "IEND") break;
  }
  return flagged;
}

function hasJpegExifApp1Marker(buffer) {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
    throw new Error("Invalid JPEG SOI");
  }
  let offset = 2;
  while (offset + 4 <= buffer.length) {
    if (buffer[offset] !== 0xff) break;
    const marker = buffer[offset + 1];
    if (marker === 0xd9 || marker === 0xda) break;
    if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    const segmentLength = buffer.readUInt16BE(offset + 2);
    if (marker === 0xe1) return true;
    offset += 2 + segmentLength;
  }
  return false;
}

function resolveOutFile(urlPath) {
  const cleanPath = decodeURIComponent(urlPath.split("?")[0].split("#")[0]);
  const safeRelative = path.normalize(cleanPath).replace(/^([/\\])+/, "");
  const resolvedBase = path.resolve(OUT_DIR);
  const candidate = path.resolve(resolvedBase, safeRelative);

  if (!candidate.startsWith(resolvedBase)) {
    return null;
  }

  if (cleanPath.endsWith("/")) {
    const indexCandidate = path.join(candidate, "index.html");
    return fs.existsSync(indexCandidate) && fs.statSync(indexCandidate).isFile()
      ? indexCandidate
      : null;
  }

  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    return candidate;
  }

  const nestedIndex = path.join(candidate, "index.html");
  if (fs.existsSync(nestedIndex) && fs.statSync(nestedIndex).isFile()) {
    return nestedIndex;
  }

  const htmlFallback = `${candidate}.html`;
  if (fs.existsSync(htmlFallback) && fs.statSync(htmlFallback).isFile()) {
    return htmlFallback;
  }

  return null;
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const targetFile = resolveOutFile(req.url || "/");
      if (!targetFile) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Not Found");
        return;
      }
      const ext = path.extname(targetFile).toLowerCase();
      const contentType = MIME_TYPES[ext] || "application/octet-stream";
      res.writeHead(200, { "Content-Type": contentType });
      fs.createReadStream(targetFile).pipe(res);
    });

    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${address.port}`,
      });
    });
  });
}

function findBrowserExecutable() {
  for (const candidate of BROWSER_CANDIDATES) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error(
    `No Chromium/Chrome/Edge executable found. Checked:\n${BROWSER_CANDIDATES.join("\n")}`,
  );
}

function extractAnchorHrefs(html) {
  const hrefs = [];
  const regex = /<a\b[^>]*\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
  let match;
  while ((match = regex.exec(html)) !== null) {
    hrefs.push(match[1] ?? match[2] ?? "");
  }
  return hrefs;
}

function verifyCnameIntegrity() {
  const rootCnamePath = path.join(ROOT_DIR, "CNAME");
  const publicCnamePath = path.join(ROOT_DIR, "public", "CNAME");
  const outCnamePath = path.join(OUT_DIR, "CNAME");

  assert.ok(fs.existsSync(rootCnamePath), "Root CNAME file is missing");
  assert.ok(fs.existsSync(publicCnamePath), "public/CNAME file is missing");

  const rootCname = fs.readFileSync(rootCnamePath, "utf8").trim();
  const publicCname = fs.readFileSync(publicCnamePath, "utf8").trim();
  assert.equal(rootCname, "inspira.dev.br", `Unexpected root CNAME: ${rootCname}`);
  assert.equal(publicCname, "inspira.dev.br", `Unexpected public/CNAME: ${publicCname}`);

  if (fs.existsSync(outCnamePath)) {
    const outCname = fs.readFileSync(outCnamePath, "utf8").trim();
    assert.equal(outCname, "inspira.dev.br", `Unexpected out/CNAME: ${outCname}`);
  }

  console.log("✓ CNAME integrity verified (CNAME, public/CNAME and out/CNAME === inspira.dev.br)");
}

async function auditPrivacyInOut() {
  const publicDir = path.join(ROOT_DIR, "public");
  const dirsToScan = fs.existsSync(publicDir) ? [OUT_DIR, publicDir] : [OUT_DIR];
  const forbiddenExts = new Set([".xlsx", ".xls", ".csv", ".pdf", ".docx", ".eml"]);

  for (const dir of dirsToScan) {
    const dirFiles = walkFiles(dir);
    const forbiddenFiles = dirFiles.filter((filePath) =>
      forbiddenExts.has(path.extname(filePath).toLowerCase()),
    );
    assert.deepEqual(
      forbiddenFiles,
      [],
      `Sensitive files exposed in ${path.basename(dir)}/: ${forbiddenFiles.join(", ")}`,
    );

    for (const filePath of dirFiles) {
      const ext = path.extname(filePath).toLowerCase();
      if (ext === ".png") {
        const flagged = inspectPngMetadataChunks(fs.readFileSync(filePath));
        assert.deepEqual(
          flagged,
          [],
          `PNG metadata chunks found in ${filePath}: ${flagged.join(", ")}`,
        );
      } else if (ext === ".jpg" || ext === ".jpeg") {
        assert.equal(
          hasJpegExifApp1Marker(fs.readFileSync(filePath)),
          false,
          `JPEG EXIF APP1 marker found in ${filePath}`,
        );
      }
    }
  }

  const files = walkFiles(OUT_DIR);
  const forbiddenSecretKey = ["service", "role"].join("_");
  for (const filePath of files) {
    const ext = path.extname(filePath).toLowerCase();
    if (ext === ".html" || ext === ".js" || ext === ".mjs") {
      const content = fs.readFileSync(filePath, "utf8");
      assert.equal(
        /(?:lh\d+\.googleusercontent\.com|photos\.google\.com|photos\.app\.goo\.gl)/i.test(
          content,
        ),
        false,
        `Ephemeral Google Photos URL found in built output: ${filePath}`,
      );
      assert.equal(
        content.toLowerCase().includes(forbiddenSecretKey),
        false,
        `Forbidden ${forbiddenSecretKey} reference found in built output: ${filePath}`,
      );
    }
  }

  console.log(`✓ Privacy, EXIF & secret audit passed (${files.length} files scanned in out/)`);
}

async function verifyRoutesAndLinks(baseUrl) {
  const htmlByRoute = new Map();
  for (const route of ALL_HTML_ROUTES) {
    const res = await fetch(`${baseUrl}${route}`);
    assert.equal(res.status, 200, `Expected 200 OK for ${route}, got ${res.status}`);
    const html = await res.text();
    assert.ok(html.length > 200, `Empty or truncated HTML for ${route}`);
    htmlByRoute.set(route, html);
  }
  console.log(`✓ All ${ALL_HTML_ROUTES.length} routes returned 200 OK`);

  const internalTargets = new Set();
  for (const [route, html] of htmlByRoute.entries()) {
    const pageUrl = `${baseUrl}${route}`;
    for (const rawHref of extractAnchorHrefs(html)) {
      const trimmed = rawHref.trim();
      if (
        !trimmed ||
        trimmed.startsWith("#") ||
        trimmed.startsWith("mailto:") ||
        trimmed.startsWith("tel:") ||
        trimmed.startsWith("javascript:")
      ) {
        continue;
      }
      const parsed = new URL(trimmed, pageUrl);
      if (parsed.origin !== baseUrl) {
        continue;
      }
      internalTargets.add(parsed.pathname);
    }
  }

  for (const targetPath of internalTargets) {
    const resolvedFile = resolveOutFile(targetPath);
    assert.ok(resolvedFile, `Broken internal link target missing in out/: ${targetPath}`);
    const res = await fetch(`${baseUrl}${targetPath}`);
    assert.equal(
      res.status,
      200,
      `Broken internal link ${targetPath} returned HTTP ${res.status}`,
    );
  }
  console.log(
    `✓ Internal link crawl passed (${internalTargets.size} unique internal targets verified)`,
  );
}

class CdpSession {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
  }

  async connect() {
    await new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;
      ws.addEventListener("open", () => resolve());
      ws.addEventListener("error", (err) => reject(err));
      ws.addEventListener("message", (event) => {
        const msg = JSON.parse(String(event.data));
        if (msg.id) {
          const entry = this.pending.get(msg.id);
          if (entry) {
            this.pending.delete(msg.id);
            clearTimeout(entry.timer);
            if (msg.error) {
              entry.reject(new Error(`CDP error (${entry.method}): ${msg.error.message}`));
            } else {
              entry.resolve(msg.result);
            }
          }
        } else if (msg.method) {
          const handlers = this.listeners.get(msg.method);
          if (handlers) {
            for (const handler of handlers) handler(msg.params);
          }
        }
      });
    });
  }

  on(method, handler) {
    if (!this.listeners.has(method)) {
      this.listeners.set(method, new Set());
    }
    this.listeners.get(method).add(handler);
  }

  send(method, params = {}, timeoutMs = 15000) {
    return new Promise((resolve, reject) => {
      const id = this.nextId++;
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP timeout after ${timeoutMs}ms on ${method}`));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer, method });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression) {
    const result = await this.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (result.exceptionDetails) {
      throw new Error(
        `Page evaluation exception: ${
          result.exceptionDetails.exception?.description ||
          result.exceptionDetails.text
        }`,
      );
    }
    return result.result?.value;
  }

  async waitForEvent(method, timeoutMs = 15000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.listeners.get(method)?.delete(handler);
        reject(new Error(`Timed out waiting for CDP event ${method}`));
      }, timeoutMs);
      const handler = (params) => {
        clearTimeout(timer);
        this.listeners.get(method)?.delete(handler);
        resolve(params);
      };
      this.on(method, handler);
    });
  }

  async close() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.close();
    }
  }
}

async function launchBrowser() {
  const executable = findBrowserExecutable();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "inspira-preview-"));
  const args = [
    "--headless=new",
    // Apenas no runner Linux descartável do CI, que não oferece sandbox Chromium utilizável.
    ...(process.platform === "linux" && process.env.GITHUB_ACTIONS === "true" &&
      process.env.PREVIEW_CI_NO_SANDBOX === "1" ? ["--no-sandbox"] : []),
    "--disable-gpu",
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-extensions",
    "--disable-background-networking",
    "--remote-debugging-port=0",
    `--user-data-dir=${userDataDir}`,
    "about:blank",
  ];

  const proc = spawn(executable, args, { stdio: ["ignore", "pipe", "pipe"] });
  const wsEndpoint = await new Promise((resolve, reject) => {
    let stderrText = "";
    const timer = setTimeout(() => {
      reject(new Error(`Timed out waiting for Chromium DevTools port. stderr:\n${stderrText}`));
    }, 15000);

    proc.stderr.on("data", (chunk) => {
      stderrText += chunk.toString("utf8");
      const match = stderrText.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) {
        clearTimeout(timer);
        resolve(match[1]);
      }
    });

    proc.on("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`Browser exited prematurely with code ${code}:\n${stderrText}`));
    });
  });

  const parsedWs = new URL(wsEndpoint);
  const targetsRes = await fetch(`http://127.0.0.1:${parsedWs.port}/json/list`);
  const targets = await targetsRes.json();
  const pageTarget = targets.find((t) => t.type === "page") ?? targets[0];
  assert.ok(pageTarget?.webSocketDebuggerUrl, "No page target found in DevTools");

  const cdp = new CdpSession(pageTarget.webSocketDebuggerUrl);
  await cdp.connect();
  await cdp.send("Page.enable");
  await cdp.send("Runtime.enable");
  await cdp.send("Log.enable");
  await cdp.send("Network.enable");
  await cdp.send("Emulation.setScriptExecutionDisabled", { value: false });

  return {
    cdp,
    async dispose() {
      await cdp.close();
      if (!proc.killed) {
        proc.kill("SIGTERM");
        await new Promise((r) => setTimeout(r, 350));
        if (!proc.killed) proc.kill("SIGKILL");
        await new Promise((r) => setTimeout(r, 150));
      }
      try {
        fs.rmSync(userDataDir, {
          recursive: true,
          force: true,
          maxRetries: 6,
          retryDelay: 200,
        });
      } catch {
        // Ignore transient Windows temp-dir lock on browser shutdown
      }
    },
  };
}

async function navigateAndWait(cdp, url, errorBucket, resetPageState) {
  errorBucket.length = 0;
  resetPageState?.();
  const loadPromise = cdp.waitForEvent("Page.loadEventFired", 15000);
  await cdp.send("Page.navigate", { url });
  await loadPromise;
  await cdp.evaluate(`
    new Promise((resolve) => {
      const finish = () => requestAnimationFrame(() => requestAnimationFrame(resolve));
      if (document.readyState === "complete") finish();
      else window.addEventListener("load", finish, { once: true });
    })
  `);
}

async function runBrowserChecks(baseUrl) {
  const browser = await launchBrowser();
  const { cdp } = browser;
  const errors = [];
  let sawExternalGithub403 = false;
  const requestUrls = new Map();

  cdp.on("Network.requestWillBeSent", (params) => {
    if (params.requestId && params.request?.url) {
      requestUrls.set(params.requestId, params.request.url);
    }
  });
  cdp.on("Network.responseReceived", (params) => {
    const status = params.response?.status;
    const reqUrl = params.response?.url || "";
    if (status >= 400) {
      if (reqUrl.startsWith("https://api.github.com/") && status === 403) {
        sawExternalGithub403 = true;
        return;
      }
      errors.push(`http.${status}: ${reqUrl}`);
    }
  });
  cdp.on("Network.loadingFailed", (params) => {
    if (params.canceled) return;
    const reqUrl = requestUrls.get(params.requestId) || "";
    if (reqUrl.startsWith("https://api.github.com/")) return;
    errors.push(`network.failed: ${reqUrl} (${params.errorText})`);
  });
  cdp.on("Runtime.consoleAPICalled", (params) => {
    if (params.type === "error") {
      const text = (params.args || []).map((a) => a.value ?? a.description ?? "").join(" ");
      errors.push(`console.error: ${text}`);
    }
  });
  cdp.on("Runtime.exceptionThrown", (params) => {
    errors.push(
      `pageerror: ${
        params.exceptionDetails?.exception?.description || params.exceptionDetails?.text
      }`,
    );
  });
  cdp.on("Log.entryAdded", (params) => {
    if (params.entry?.level === "error") {
      const entryUrl = params.entry.url || "";
      const isExpectedGithubRateLimit =
        params.entry.source === "network" &&
        /status of 403/i.test(params.entry.text || "") &&
        (entryUrl.startsWith("https://api.github.com/") || sawExternalGithub403);
      if (isExpectedGithubRateLimit) {
        return;
      }
      errors.push(`log.error: ${params.entry.text}`);
    }
  });

  const resetNavigationState = () => {
    sawExternalGithub403 = false;
    requestUrls.clear();
  };

  try {
    const viewports = [
      { name: "desktop", width: 1440, height: 900, mobile: false },
      { name: "mobile", width: 390, height: 844, mobile: true },
    ];

    const keyRoutes = [
      ...MAIN_ROUTES,
      "/projetos/festa-inspira/",
      "/projetos/tarore/",
      "/projetos/carnaboia/",
      "/projetos/desafio-liga-jovem/",
      "/projetos/hudi-pages/",
    ];

    for (const vp of viewports) {
      await cdp.send("Emulation.setDeviceMetricsOverride", {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: vp.mobile ? 2 : 1,
        mobile: vp.mobile,
      });

      for (const route of keyRoutes) {
        await navigateAndWait(cdp, `${baseUrl}${route}`, errors, resetNavigationState);
        assert.deepEqual(
          errors,
          [],
          `Console/page errors on ${route} (${vp.name}): ${errors.join(" | ")}`,
        );

        const metrics = await cdp.evaluate(`(() => {
          const h1s = document.querySelectorAll("h1");
          const metaDesc = document.querySelector('meta[name="description"]');
          return {
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
            h1Count: h1s.length,
            title: document.title.trim(),
            description: (metaDesc?.getAttribute("content") || "").trim(),
          };
        })()`);

        assert.ok(
          metrics.scrollWidth <= metrics.innerWidth,
          `Horizontal overflow on ${route} (${vp.name}): scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`,
        );
        assert.equal(
          metrics.h1Count,
          1,
          `Expected exactly 1 <h1> on ${route} (${vp.name}), got ${metrics.h1Count}`,
        );
        assert.ok(metrics.title.length > 0, `Empty <title> on ${route}`);
        assert.ok(
          metrics.description.length > 0,
          `Empty <meta name="description"> on ${route}`,
        );
      }
    }
    console.log(
      `✓ Desktop (1440x900) & Mobile (390x844) layout/a11y/error checks passed on ${keyRoutes.length} routes`,
    );

    // Desktop checks for keyboard focus, reduced motion, editorial compliance, and /arquivo-vivo/
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });

    // Keyboard focusability on "/"
    await navigateAndWait(cdp, `${baseUrl}/`, errors, resetNavigationState);
    const focusHits = [];
    for (let i = 0; i < 6; i++) {
      await cdp.send("Input.dispatchKeyEvent", {
        type: "rawKeyDown",
        key: "Tab",
        code: "Tab",
        windowsVirtualKeyCode: 9,
        nativeVirtualKeyCode: 9,
      });
      await cdp.send("Input.dispatchKeyEvent", {
        type: "keyUp",
        key: "Tab",
        code: "Tab",
        windowsVirtualKeyCode: 9,
        nativeVirtualKeyCode: 9,
      });
      const active = await cdp.evaluate(`(() => {
        const el = document.activeElement;
        if (!el || el === document.body) return null;
        const style = getComputedStyle(el);
        return {
          tag: el.tagName,
          focusVisible: el.matches(":focus-visible"),
          outlineStyle: style.outlineStyle,
          outlineWidth: style.outlineWidth,
          boxShadow: style.boxShadow,
        };
      })()`);
      if (active) focusHits.push(active);
    }
    assert.ok(
      focusHits.length >= 3,
      `Expected Tab navigation to reach >=3 interactive elements on "/", got ${focusHits.length}`,
    );
    assert.ok(
      focusHits.some(
        (h) =>
          h.focusVisible &&
          ((h.outlineStyle !== "none" && h.outlineWidth !== "0px") ||
            h.boxShadow !== "none"),
      ),
      `Expected visible focus indicator on Tab navigation: ${JSON.stringify(focusHits)}`,
    );
    console.log("✓ Keyboard focusability & visible focus verified via Tab navigation");

    // prefers-reduced-motion emulation check
    await cdp.send("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-reduced-motion", value: "reduce" }],
    });
    const reducedMotionCheck = await cdp.evaluate(`(() => {
      const matches = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const htmlStyle = getComputedStyle(document.documentElement);
      const parseMs = (val) => {
        if (!val) return 0;
        const first = val.split(",")[0].trim();
        if (first.endsWith("ms")) return parseFloat(first);
        if (first.endsWith("s")) return parseFloat(first) * 1000;
        return 0;
      };
      const samples = [...document.querySelectorAll("a, button, [class*='orb'], [class*='trail']")].slice(0, 12);
      const maxAnimMs = Math.max(0, ...samples.map((el) => parseMs(getComputedStyle(el).animationDuration)));
      const maxTransMs = Math.max(0, ...samples.map((el) => parseMs(getComputedStyle(el).transitionDuration)));
      return {
        matches,
        scrollBehavior: htmlStyle.scrollBehavior,
        maxAnimMs,
        maxTransMs,
      };
    })()`);
    await cdp.send("Emulation.setEmulatedMedia", { features: [] });

    assert.equal(
      reducedMotionCheck.matches,
      true,
      "prefers-reduced-motion media query did not match",
    );
    assert.equal(
      reducedMotionCheck.scrollBehavior,
      "auto",
      `Expected scroll-behavior: auto under reduced motion, got ${reducedMotionCheck.scrollBehavior}`,
    );
    assert.ok(
      reducedMotionCheck.maxAnimMs <= 1 && reducedMotionCheck.maxTransMs <= 1,
      `Animations/transitions not reduced under prefers-reduced-motion: ${JSON.stringify(reducedMotionCheck)}`,
    );
    console.log("✓ prefers-reduced-motion: reduce emulation verified");

    // Editorial compliance checks in rendered DOM
    await navigateAndWait(cdp, `${baseUrl}/projetos/festa-inspira/`, errors, resetNavigationState);
    const festaText = await cdp.evaluate("document.body.innerText");
    assert.match(
      festaText,
      /Representa[çc][ãa]o editorial/i,
      "/projetos/festa-inspira/ must display 'Representação editorial'",
    );

    await navigateAndWait(cdp, `${baseUrl}/projetos/tarore/`, errors, resetNavigationState);
    const taroreText = await cdp.evaluate("document.body.innerText");
    assert.match(
      taroreText,
      /Representa[çc][ãa]o editorial/i,
      "/projetos/tarore/ must display 'Representação editorial'",
    );
    assert.match(
      taroreText,
      /A confirmar/i,
      "/projetos/tarore/ must show status 'A confirmar'",
    );
    const taroreStatusTexts = await cdp.evaluate(`(() => {
      const main = document.querySelector("main") || document.body;
      return [...main.querySelectorAll("span, p, dd, div, li")]
        .map((el) => el.textContent?.trim())
        .filter((txt) => txt && /^(Ativo|A confirmar|Histórico|Em desenvolvimento|Concluído|Sazonal)$/i.test(txt));
    })()`);
    assert.ok(
      !taroreStatusTexts.some((txt) => /^Ativo$/i.test(txt)),
      `/projetos/tarore/ must NOT be marked 'Ativo', found status badges: ${JSON.stringify(taroreStatusTexts)}`,
    );

    await navigateAndWait(cdp, `${baseUrl}/projetos/desafio-liga-jovem/`, errors, resetNavigationState);
    const ligaText = await cdp.evaluate("document.body.innerText");
    assert.match(ligaText, /agosto de 2024/i);
    assert.doesNotMatch(
      ligaText.toLowerCase(),
      /campe[ãa]o|1[ºo]\s*lugar|p[óo]dio|vencedor|premia[çc][ãa]o/,
    );

    await navigateAndWait(cdp, `${baseUrl}/historia/`, errors, resetNavigationState);
    const historiaCheck = await cdp.evaluate(`(() => {
      const h1 = document.querySelector("h1")?.textContent?.trim() || "";
      const chapterIds = [
        "capitulo-01",
        "capitulo-02",
        "capitulo-03",
        "capitulo-04",
        "capitulo-05",
        "capitulo-06",
        "capitulo-07",
      ];
      const missing = chapterIds.filter((id) => !document.getElementById(id));
      const timelineNav = document.querySelector('nav[aria-label="Linha do tempo da história"]');
      const timelineLinks = timelineNav ? timelineNav.querySelectorAll("ol a").length : 0;
      const timelinePosition = timelineNav ? getComputedStyle(timelineNav).position : "";
      return { title: document.title, h1, missing, timelineLinks, timelinePosition };
    })()`);
    assert.match(historiaCheck.title, /Hist[óo]ria/i);
    assert.equal(
      historiaCheck.h1,
      "Antes de sermos coletivo, a gente já era movimento.",
      `Unexpected /historia/ <h1>: ${historiaCheck.h1}`,
    );
    assert.deepEqual(
      historiaCheck.missing,
      [],
      `/historia/ missing chapter anchors: ${historiaCheck.missing.join(", ")}`,
    );
    assert.equal(
      historiaCheck.timelineLinks,
      7,
      `Expected 7 timeline links on /historia/, got ${historiaCheck.timelineLinks}`,
    );
    assert.equal(
      historiaCheck.timelinePosition,
      "sticky",
      `Expected fixed/sticky timeline nav on /historia/, got ${historiaCheck.timelinePosition}`,
    );

    // Fallback check on "/" and "/projetos/"
    await navigateAndWait(cdp, `${baseUrl}/`, errors, resetNavigationState);
    const homeFallback = await cdp.evaluate("document.body.innerText");
    assert.match(homeFallback, /Coletivo Inspira/i);
    assert.match(homeFallback, /\b23\b/);

    await navigateAndWait(cdp, `${baseUrl}/projetos/`, errors, resetNavigationState);
    const projectsFallback = await cdp.evaluate(`(() => {
      const main = document.querySelector("main") || document.body;
      const statusText = main.querySelector('[role="status"]')?.textContent?.trim() || "";
      const cardCount = main.querySelectorAll("article[data-kind]").length;
      return { statusText, cardCount };
    })()`);
    assert.match(
      projectsFallback.statusText,
      /Exibindo 23 de 23 iniciativas/,
      `Unexpected /projetos/ fallback counter: ${projectsFallback.statusText}`,
    );
    assert.equal(
      projectsFallback.cardCount,
      23,
      `Expected 23 initiatives on /projetos/ in fallback mode, got ${projectsFallback.cardCount}`,
    );

    // Auth route (/entrar/) in fallback mode
    await navigateAndWait(cdp, `${baseUrl}/entrar/`, errors, resetNavigationState);
    assert.deepEqual(errors, [], `Console/network errors on /entrar/: ${errors.join(" | ")}`);
    const entrarCheck = await cdp.evaluate(`(() => {
      const emailInput = document.querySelector('#auth-email[type="email"]');
      const buttons = [...document.querySelectorAll("button")].map((b) => b.textContent?.trim() || "");
      const bodyText = document.body.innerText;
      return {
        hasEmailInput: Boolean(emailInput),
        hasMagicLinkBtn: buttons.some((txt) => /Enviar link m[áa]gico/i.test(txt)),
        hasGoogleBtn: buttons.some((txt) => /Entrar com Google/i.test(txt)),
        hasFallbackNotice: /Modo de pr[ée]via est[áa]tica/i.test(bodyText),
      };
    })()`);
    assert.equal(entrarCheck.hasEmailInput, true, "/entrar/ must render email input for magic link");
    assert.equal(entrarCheck.hasMagicLinkBtn, true, "/entrar/ must render magic link submit button");
    assert.equal(entrarCheck.hasGoogleBtn, true, "/entrar/ must render Google OAuth button");
    assert.equal(entrarCheck.hasFallbackNotice, true, "/entrar/ must render Portuguese fallback notice");

    // Member portal (/membro/) in unauthenticated fallback mode
    await navigateAndWait(cdp, `${baseUrl}/membro/`, errors, resetNavigationState);
    assert.deepEqual(errors, [], `Console/network errors on /membro/: ${errors.join(" | ")}`);
    const membroCheck = await cdp.evaluate(`(() => {
      const bodyText = document.body.innerText;
      const hasTablist = Boolean(document.querySelector('[role="tablist"]'));
      const hasLoginLink = Boolean(document.querySelector('a[href*="/entrar"]'));
      return {
        hasGateHeading: /Acesso exclusivo para membros autenticados/i.test(bodyText),
        hasPendingRule: /Pendente/i.test(bodyText),
        hasPrivacyRule: /privad/i.test(bodyText),
        hasFallbackNotice: /Modo de pr[ée]via est[áa]tica/i.test(bodyText),
        hasTablist,
        hasLoginLink,
      };
    })()`);
    assert.equal(membroCheck.hasGateHeading, true, "/membro/ must show authentication gate when logged out");
    assert.equal(membroCheck.hasPendingRule, true, "/membro/ must explain pending approval flow in Portuguese");
    assert.equal(membroCheck.hasPrivacyRule, true, "/membro/ must explain privacy rules in Portuguese");
    assert.equal(membroCheck.hasFallbackNotice, true, "/membro/ must explain fallback mode in Portuguese");
    assert.equal(membroCheck.hasLoginLink, true, "/membro/ gate must link to /entrar/");
    assert.equal(membroCheck.hasTablist, false, "/membro/ must not expose member tabs when unauthenticated");

    // Admin panel (/admin/) in unauthenticated fallback mode
    await navigateAndWait(cdp, `${baseUrl}/admin/`, errors, resetNavigationState);
    assert.deepEqual(errors, [], `Console/network errors on /admin/: ${errors.join(" | ")}`);
    const adminCheck = await cdp.evaluate(`(() => {
      const main = document.querySelector("main") || document.body;
      const bodyText = main.innerText;
      return {
        hasAdminGate: /Acesso restrito a administradores/i.test(bodyText),
        hasFallbackNotice: /Modo de pr[ée]via est[áa]tica/i.test(bodyText),
        hasTablist: Boolean(main.querySelector('[role="tablist"]')),
        formCount: main.querySelectorAll("form").length,
      };
    })()`);
    assert.equal(adminCheck.hasAdminGate, true, "/admin/ must render admin-restricted gate when unauthenticated");
    assert.equal(adminCheck.hasFallbackNotice, true, "/admin/ must show fallback notice without credentials");
    assert.equal(adminCheck.hasTablist, false, "/admin/ must NOT expose admin tabs when unauthenticated");
    assert.equal(adminCheck.formCount, 0, "/admin/ must NOT expose admin forms when unauthenticated");

    // Dynamic query route (/projetos/ver/?slug=...) valid, empty, and invalid cases
    await navigateAndWait(
      cdp,
      `${baseUrl}/projetos/ver/?slug=festa-inspira`,
      errors,
      resetNavigationState,
    );
    assert.deepEqual(
      errors,
      [],
      `Console/network errors on /projetos/ver/?slug=festa-inspira: ${errors.join(" | ")}`,
    );
    const verValidCheck = await cdp.evaluate(`(() => {
      const h1 = document.querySelector("h1")?.textContent?.trim() || "";
      const text = document.body.innerText;
      return { h1, h1Count: document.querySelectorAll("h1").length, text };
    })()`);
    assert.equal(verValidCheck.h1Count, 1);
    assert.equal(verValidCheck.h1, "Festa Inspira");
    assert.match(verValidCheck.text, /Representa[çc][ãa]o editorial/i);

    await navigateAndWait(cdp, `${baseUrl}/projetos/ver/`, errors, resetNavigationState);
    assert.deepEqual(errors, [], `Console/network errors on /projetos/ver/: ${errors.join(" | ")}`);
    const verEmptyCheck = await cdp.evaluate(`(() => {
      const h1 = document.querySelector("h1")?.textContent?.trim() || "";
      return { h1, h1Count: document.querySelectorAll("h1").length };
    })()`);
    assert.equal(verEmptyCheck.h1Count, 1);
    assert.match(verEmptyCheck.h1, /Selecione uma iniciativa do cat[áa]logo/i);

    await navigateAndWait(
      cdp,
      `${baseUrl}/projetos/ver/?slug=iniciativa-inexistente`,
      errors,
      resetNavigationState,
    );
    assert.deepEqual(
      errors,
      [],
      `Console/network errors on /projetos/ver/?slug=iniciativa-inexistente: ${errors.join(" | ")}`,
    );
    const verInvalidCheck = await cdp.evaluate(`(() => {
      const h1 = document.querySelector("h1")?.textContent?.trim() || "";
      const text = document.body.innerText;
      return { h1, h1Count: document.querySelectorAll("h1").length, text };
    })()`);
    assert.equal(verInvalidCheck.h1Count, 1);
    assert.match(verInvalidCheck.h1, /Iniciativa n[ãa]o encontrada/i);
    assert.match(verInvalidCheck.text, /iniciativa-inexistente/);

    console.log("✓ Editorial, fallback, auth/member/admin gate & /projetos/ver/ checks passed");

    // Interactive /arquivo-vivo/ test: filters + Limpar filtros + Carregar mais + Lightbox + sequence + Escape
    await navigateAndWait(cdp, `${baseUrl}/arquivo-vivo/`, errors, resetNavigationState);
    const initialState = await cdp.evaluate(`(() => {
      const main = document.querySelector("main") || document.body;
      const cards = main.querySelectorAll("article button[aria-label^='Abrir registro:']");
      const statusText = main.querySelector('[role="status"]')?.textContent?.trim() || "";
      return { cardCount: cards.length, statusText };
    })()`);
    assert.equal(
      initialState.cardCount,
      12,
      `Expected initial batch of 12 archive items rendered on /arquivo-vivo/, got ${initialState.cardCount}`,
    );
    assert.match(
      initialState.statusText,
      /Exibindo 12 de 27 registros/,
      `Unexpected initial /arquivo-vivo/ counter: ${initialState.statusText}`,
    );

    const filterSetup = await cdp.evaluate(`(() => {
      const projSel = document.getElementById("archive-filter-project");
      const yearSel = document.getElementById("archive-filter-year");
      const catGroup = document.querySelector('[role="group"][aria-label="Filtrar por categoria"]');
      const terrGroup = document.querySelector('[role="group"][aria-label="Filtrar por território"]');
      if (!projSel || !yearSel || !catGroup || !terrGroup) {
        return { ok: false, reason: "Missing one or more /arquivo-vivo/ filter controls" };
      }
      const setSelect = (selectEl, matcher) => {
        const opt = [...selectEl.options].find(matcher);
        if (!opt) return null;
        const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set;
        setter.call(selectEl, opt.value);
        selectEl.dispatchEvent(new Event("change", { bubbles: true }));
        return opt.value;
      };
      const clickPill = (groupEl, matcher) => {
        const btn = [...groupEl.querySelectorAll("button")].find((b) =>
          matcher.test(b.textContent || ""),
        );
        if (!btn) return null;
        btn.click();
        return btn.textContent?.trim() || "";
      };

      return {
        ok: true,
        applied: {
          proj: setSelect(projSel, (o) => o.value === "festa-inspira"),
          year: setSelect(yearSel, (o) => o.value === "2016"),
          cat: clickPill(catGroup, /Documento e mem/i),
          terr: clickPill(terrGroup, /Bonito-MS/i),
        },
      };
    })()`);
    assert.equal(filterSetup.ok, true, filterSetup.reason || "Filter setup failed");
    assert.ok(
      filterSetup.applied.proj &&
        filterSetup.applied.year &&
        filterSetup.applied.cat &&
        filterSetup.applied.terr,
      `Failed to apply all 4 archive filters: ${JSON.stringify(filterSetup.applied)}`,
    );

    const filteredState = await cdp.evaluate(`
      new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => {
        const main = document.querySelector("main") || document.body;
        const count = main.querySelectorAll("article button[aria-label^='Abrir registro:']").length;
        const statusText = main.querySelector('[role="status"]')?.textContent?.trim() || "";
        resolve({ count, statusText, text: main.innerText });
      })))
    `);
    assert.equal(
      filteredState.count,
      1,
      `Combined filters should reduce visible items to 1, got ${filteredState.count}`,
    );
    assert.match(filteredState.statusText, /Exibindo 1 de 1 registro/);
    assert.match(filteredState.text, /INSPIRA - BONITO MS/i);

    // Click "Limpar filtros"
    const cleared = await cdp.evaluate(`(() => {
      const btn = [...document.querySelectorAll("button")].find((b) =>
        /limpar filtros/i.test(b.textContent || ""),
      );
      if (!btn) return false;
      btn.click();
      return true;
    })()`);
    assert.equal(cleared, true, "Could not find 'Limpar filtros' button on /arquivo-vivo/");

    const restoredState = await cdp.evaluate(`
      new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => {
        const main = document.querySelector("main") || document.body;
        resolve({
          count: main.querySelectorAll("article button[aria-label^='Abrir registro:']").length,
          statusText: main.querySelector('[role="status"]')?.textContent?.trim() || "",
        });
      })))
    `);
    assert.equal(restoredState.count, initialState.cardCount);
    assert.equal(restoredState.statusText, initialState.statusText);

    // Click "Carregar mais registros" to confirm pagination expands beyond initial batch
    const loadedMore = await cdp.evaluate(`(() => {
      const btn = [...document.querySelectorAll("button")].find((b) =>
        /carregar mais registros/i.test(b.textContent || ""),
      );
      if (!btn) return false;
      btn.click();
      return true;
    })()`);
    assert.equal(loadedMore, true, "Expected 'Carregar mais registros' button on /arquivo-vivo/");

    const afterLoadMore = await cdp.evaluate(`
      new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => {
        const main = document.querySelector("main") || document.body;
        resolve({
          count: main.querySelectorAll("article button[aria-label^='Abrir registro:']").length,
          statusText: main.querySelector('[role="status"]')?.textContent?.trim() || "",
        });
      })))
    `);
    assert.equal(afterLoadMore.count, 24);
    assert.match(afterLoadMore.statusText, /Exibindo 24 de 27 registros/);

    // Open an item from a multi-item event group (Festa Inspira) in Lightbox
    const opened = await cdp.evaluate(`(() => {
      const main = document.querySelector("main") || document.body;
      const triggers = [...main.querySelectorAll("article button[aria-label^='Abrir registro:']")];
      const trigger = triggers.find((b) => /Ingresso f[íi]sico/i.test(b.textContent || "")) || triggers[0];
      if (!trigger) return { ok: false, reason: "No lightbox trigger button found on archive card" };
      trigger.setAttribute("data-test-lightbox-trigger", "true");
      trigger.focus();
      trigger.click();
      return { ok: true };
    })()`);
    assert.equal(opened.ok, true, opened.reason);

    const dialogInitial = await cdp.evaluate(`
      new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => {
        const dlg = document.querySelector("dialog[open], [role='dialog']");
        if (!dlg) return resolve({ open: false });
        const heading = dlg.querySelector("h2, h3, [data-lightbox-title]")?.textContent?.trim() || "";
        const text = dlg.innerText;
        const hasNext = !![...dlg.querySelectorAll("button")].find((b) => /pr[óo]xima/i.test(b.textContent || "") && !b.disabled);
        const hasPrev = !![...dlg.querySelectorAll("button")].find((b) => /anterior/i.test(b.textContent || "") && !b.disabled);
        resolve({ open: true, heading, text, hasNext, hasPrev });
      })))
    `);
    assert.equal(dialogInitial.open, true, "Lightbox <dialog> did not open");
    assert.ok(
      dialogInitial.text.trim().length > 20,
      "Lightbox should display contextual caption/metadata",
    );
    assert.ok(
      dialogInitial.hasNext || dialogInitial.hasPrev,
      "Lightbox should expose Próxima or Anterior within the event sequence",
    );

    // Navigate within the event sequence
    const navDir = dialogInitial.hasNext ? "próxima" : "anterior";
    await cdp.evaluate(`(() => {
      const dlg = document.querySelector("dialog[open], [role='dialog']");
      const btn = [...dlg.querySelectorAll("button")].find((b) =>
        new RegExp("${navDir === "próxima" ? "pr[óo]xima" : "anterior"}", "i").test(b.textContent || ""),
      );
      btn?.click();
    })()`);

    const dialogAfterStep = await cdp.evaluate(`
      new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => {
        const dlg = document.querySelector("dialog[open], [role='dialog']");
        const heading = dlg?.querySelector("h2, h3, [data-lightbox-title]")?.textContent?.trim() || "";
        const text = dlg?.innerText || "";
        resolve({ heading, text });
      })))
    `);
    assert.notEqual(
      dialogAfterStep.text,
      dialogInitial.text,
      "Navigating Próxima/Anterior inside Lightbox did not advance the event item",
    );

    // Navigate back
    const backRegex = dialogInitial.hasNext ? "anterior" : "pr[óo]xima";
    await cdp.evaluate(`(() => {
      const dlg = document.querySelector("dialog[open], [role='dialog']");
      const btn = [...dlg.querySelectorAll("button")].find((b) =>
        new RegExp("${backRegex}", "i").test(b.textContent || ""),
      );
      btn?.click();
    })()`);

    // Close with Escape and check focus restoration
    await cdp.send("Input.dispatchKeyEvent", {
      type: "rawKeyDown",
      key: "Escape",
      code: "Escape",
      windowsVirtualKeyCode: 27,
      nativeVirtualKeyCode: 27,
    });
    await cdp.send("Input.dispatchKeyEvent", {
      type: "keyUp",
      key: "Escape",
      code: "Escape",
      windowsVirtualKeyCode: 27,
      nativeVirtualKeyCode: 27,
    });

    const afterEscape = await cdp.evaluate(`
      new Promise((resolve) => setTimeout(() => {
        const dlg = document.querySelector("dialog[open], [role='dialog']");
        const active = document.activeElement;
        resolve({
          stillOpen: Boolean(dlg),
          activeTag: active?.tagName || null,
          returnedToTrigger: active?.getAttribute?.("data-test-lightbox-trigger") === "true",
        });
      }, 60))
    `);
    assert.equal(afterEscape.stillOpen, false, "Escape did not close the Lightbox");
    assert.notEqual(afterEscape.activeTag, "BODY", "Focus was lost to BODY after closing Lightbox");
    assert.equal(
      afterEscape.returnedToTrigger,
      true,
      "Closing Lightbox with Escape should restore focus to the trigger element",
    );
    console.log("✓ Interactive /arquivo-vivo/ filters, Lightbox sequence, and Escape focus restore passed");

    assert.deepEqual(
      errors,
      [],
      `Unexpected runtime console/page errors: ${errors.join(" | ")}`,
    );
  } finally {
    await browser.dispose();
  }
}

async function runLiveBrowserChecks(baseUrl) {
  const browser = await launchBrowser();
  const { cdp } = browser;
  const errors = [];
  const supabaseOrigin = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin;
  const successfulReads = new Set();
  cdp.on("Network.responseReceived", ({ response }) => {
    const url = new URL(response.url);
    if (url.origin === supabaseOrigin && url.pathname.startsWith("/rest/v1/")) {
      if (response.status >= 200 && response.status < 300) successfulReads.add(url.pathname.split("/").at(-1));
      else if (response.status >= 400) errors.push("Supabase REST " + response.status + ": " + url.pathname);
    }
  });
  cdp.on("Runtime.exceptionThrown", ({ exceptionDetails }) => errors.push(exceptionDetails.text));
  async function waitFor(check, description) {
    for (let i = 0; i < 60; i++) {
      if (await check()) return;
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    throw new Error("Live browser timeout: " + description);
  }
  try {
    await navigateAndWait(cdp, baseUrl + "/historia/", errors);
    await waitFor(() => successfulReads.has("history_chapters") && successfulReads.has("initiatives") && successfulReads.has("archive_items"), "real catalog responses");
    assert.deepEqual(errors, []);
    console.log("Live browser: real Supabase catalog received.");
    await navigateAndWait(cdp, baseUrl + "/entrar/", errors);
    // CSS text-transform: uppercase changes innerText; inspect semantic state instead.
    const readAuthForm = () => cdp.evaluate(`(() => {
      const input = document.querySelector("#auth-email");
      const login = document.querySelector("#auth-login-heading")?.closest("section");
      const badge = login?.querySelector('[data-tone="live"]');
      const submit = login?.querySelector('button[type="submit"]');
      return { inputPresent: !!input, inputEnabled: !!input && !input.disabled,
        liveBadge: !!badge && /supabase auth/i.test(badge.textContent || ""),
        submitEnabled: !!submit && !submit.disabled,
        alertPresent: !!document.querySelector('[role="alert"]') };
    })()`);
    try {
      await waitFor(async () => {
        const state = await readAuthForm();
        return state.inputEnabled && state.liveBadge && state.submitEnabled;
      }, "enabled live authentication form");
    } catch (error) {
      // Only log boolean state, never session tokens, input values or URL parameters.
      console.error("Auth form diagnostics:", JSON.stringify(await readAuthForm()));
      throw error;
    }
    await navigateAndWait(cdp, baseUrl + "/membro/", errors);
    await waitFor(() => cdp.evaluate(`/Acesso exclusivo para membros autenticados/i.test(document.body.innerText) && !document.querySelector("main [role=tablist]")`), "anonymous member gate");
    await navigateAndWait(cdp, baseUrl + "/admin/", errors);
    await waitFor(() => cdp.evaluate(`/Acesso restrito a administradores/i.test(document.body.innerText) && !document.querySelector("main [role=tablist], main form")`), "anonymous admin gate");
    assert.deepEqual(errors, []);
    console.log("Live browser: authentication UI and anonymous gates verified (no sign-in or email sent).");
  } finally {
    await browser.dispose();
  }
}

async function main() {
  if (!fs.existsSync(OUT_DIR) || !fs.existsSync(path.join(OUT_DIR, "index.html"))) {
    throw new Error(
      `Static export directory not found or incomplete: ${OUT_DIR}. Run 'npm run build' first.`,
    );
  }

  verifyCnameIntegrity();
  await auditPrivacyInOut();
  const { server, baseUrl } = await startStaticServer();
  try {
    await verifyRoutesAndLinks(baseUrl);
    if (process.env.PREVIEW_LIVE_SMOKE === "1") await runLiveBrowserChecks(baseUrl);
    else await runBrowserChecks(baseUrl);
    console.log("ALL PREVIEW VERIFICATION GATES PASSED.");
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((err) => {
  console.error("PREVIEW VERIFICATION FAILED:", err);
  process.exitCode = 1;
});
