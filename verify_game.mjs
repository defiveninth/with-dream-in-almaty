import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire("/Users/defiveninth/Documents/agy-video/almaty-founder-3d/package.json");
const { chromium } = require("playwright-core");

const ROOT = "/Users/defiveninth/Documents/agy-video/almaty-explorer-game";
const EXEC_PATH =
  "/Users/defiveninth/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || "/").split("?")[0];
      if (urlPath === "/favicon.ico") {
        res.writeHead(204);
        res.end();
        return;
      }
      const rel = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
      const filePath = path.join(ROOT, rel);
      if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      res.writeHead(200, { "Content-Type": MIME[path.extname(filePath)] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });
}

async function main() {
  const { server, port } = await startServer();
  const browser = await chromium.launch({
    executablePath: EXEC_PATH,
    headless: true,
    args: ["--headless=new", "--enable-webgl", "--ignore-gpu-blocklist", "--use-gl=angle", "--use-angle=metal"],
  });

  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on("pageerror", (e) => errors.push(`PAGEERROR: ${e.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`CONSOLE_ERROR: ${msg.text()}`);
  });

  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(700);

  const shotDir = path.join(ROOT, "qa_shots");
  fs.mkdirSync(shotDir, { recursive: true });

  const s0 = await page.evaluate(() => window.__GAME_STATE__());
  await page.screenshot({ path: path.join(shotDir, "01_spawn_republic.jpg"), type: "jpeg", quality: 90 });

  // Test Walk (W)
  await page.keyboard.down("KeyW");
  await page.waitForTimeout(700);
  const sWalk = await page.evaluate(() => window.__GAME_STATE__());
  await page.keyboard.up("KeyW");

  // Test Jump (Space)
  await page.keyboard.press("Space");
  await page.waitForTimeout(180);
  const sJump = await page.evaluate(() => window.__GAME_STATE__());
  await page.waitForTimeout(900);

  // Test Sit on Ground (C) and move while seated (W)
  await page.keyboard.press("KeyC");
  await page.waitForTimeout(350);
  const sSitGround = await page.evaluate(() => window.__GAME_STATE__());
  await page.keyboard.down("KeyW");
  await page.waitForTimeout(600);
  const sSitMove = await page.evaluate(() => window.__GAME_STATE__());
  await page.keyboard.up("KeyW");
  await page.screenshot({ path: path.join(shotDir, "02_sit_moving.jpg"), type: "jpeg", quality: 90 });

  // Test Lie Mode (Z -> PUBG prone), orbit mouse to side angle so profile is visible, and crawl
  await page.keyboard.press("KeyZ");
  await page.waitForTimeout(550);
  const sLie = await page.evaluate(() => window.__GAME_STATE__());
  await page.screenshot({ path: path.join(shotDir, "03_pubg_prone_back.jpg"), type: "jpeg", quality: 90 });

  // Drag mouse sideways to inspect PUBG prone side profile + ground pavers
  await page.mouse.move(700, 450);
  await page.mouse.down();
  await page.mouse.move(940, 470, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(shotDir, "04_pubg_prone_side.jpg"), type: "jpeg", quality: 90 });

  await page.keyboard.down("KeyW");
  await page.waitForTimeout(500);
  const sLieMove = await page.evaluate(() => window.__GAME_STATE__());
  await page.keyboard.up("KeyW");
  await page.keyboard.press("KeyZ");
  await page.waitForTimeout(350);
  const sStandAfterLie = await page.evaluate(() => window.__GAME_STATE__());

  // Inspect Dostyk / Abay intersection asphalt, concrete slabs & curbs
  await page.evaluate(() => window.__ALMATY_WARP__(-2.0, -8.0, Math.PI * 0.85, "Dostyk Avenue"));
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(shotDir, "05_street_curbs_texture.jpg"), type: "jpeg", quality: 90 });

  // Warp near Plaza Bench (-7, -33.2) and sit on Bench (E)
  await page.evaluate(() => window.__ALMATY_WARP__(-7, -33.2, Math.PI, "Republic Square"));
  await page.waitForTimeout(250);
  await page.keyboard.press("KeyE");
  await page.waitForTimeout(400);
  const sSitBench = await page.evaluate(() => window.__GAME_STATE__());

  console.log("QA_RESULTS:", JSON.stringify({
    errors,
    s0,
    sWalk,
    sJump,
    sSitGround,
    sSitMove,
    sLie,
    sLieMove,
    sStandAfterLie,
    sSitBench,
  }, null, 2));

  await browser.close();
  server.close();
  if (errors.length > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
