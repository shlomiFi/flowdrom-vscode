/**
 * Flowdrom SVG Renderer — Playwright-based
 *
 * Uses a headless Chromium browser (via Playwright) to execute the ORIGINAL
 * flowdrom web rendering engine.  This guarantees pixel-identical SVGs
 * compared to the web app at https://inventiview.github.io/flowdrom/
 *
 * The web assets (main.js, json5.min.js) are bundled with the extension
 * and used UNMODIFIED.  To update them run:
 *   node scripts/update-flowdrom.js
 */

import * as path from 'path';
import * as fs from 'fs';

// ---------------------------------------------------------------------------
// Playwright lazy-loading (not bundled — expected in user's environment)
// ---------------------------------------------------------------------------
let pw: any = null;
let browserInstance: any = null;

function getPlaywright(): any {
  if (pw) { return pw; }

  // Try several common package names
  const candidates = ['playwright', 'playwright-chromium', 'playwright-core'];

  // 1. Standard require (works if playwright is in node_modules alongside the extension)
  for (const name of candidates) {
    try {
      pw = require(name);
      return pw;
    } catch {
      // continue
    }
  }

  // 2. Try resolving from the extension's development node_modules
  //    (when installed from .vsix, the extension lives in ~/.vscode/extensions/
  //     but playwright may be in the original project's node_modules)
  const extensionRoot = path.resolve(__dirname, '..');
  for (const name of candidates) {
    try {
      const modPath = path.join(extensionRoot, 'node_modules', name);
      pw = require(modPath);
      return pw;
    } catch {
      // continue
    }
  }

  // 3. Try global npm node_modules paths
  const globalPaths: string[] = [];
  if (process.env.APPDATA) {
    globalPaths.push(path.join(process.env.APPDATA, 'npm', 'node_modules'));
  }
  if (process.env.npm_config_prefix) {
    globalPaths.push(path.join(process.env.npm_config_prefix, 'node_modules'));
  }
  // Common global paths
  globalPaths.push(path.join(process.env.HOME || process.env.USERPROFILE || '', 'node_modules'));
  if (process.platform === 'win32') {
    globalPaths.push(path.join(process.env.APPDATA || '', 'npm', 'node_modules'));
    globalPaths.push('C:\\Program Files\\nodejs\\node_modules');
  } else {
    globalPaths.push('/usr/local/lib/node_modules');
    globalPaths.push('/usr/lib/node_modules');
  }

  for (const globalDir of globalPaths) {
    for (const name of candidates) {
      try {
        const modPath = path.join(globalDir, name);
        if (fs.existsSync(modPath)) {
          pw = require(modPath);
          return pw;
        }
      } catch {
        // continue
      }
    }
  }

  throw new Error(
    'Playwright is required but not found.\n' +
    'Install it with:  npm install -g playwright\n' +
    'or:               npm install playwright\n' +
    'Searched in: ' + [extensionRoot, ...globalPaths].join(', ')
  );
}

async function getBrowser(): Promise<any> {
  if (browserInstance && browserInstance.isConnected()) {
    return browserInstance;
  }
  const playwright = getPlaywright();
  browserInstance = await playwright.chromium.launch({ headless: true });
  return browserInstance;
}

/**
 * Shut down the shared browser instance.
 * Call this from `deactivate()`.
 */
export async function closeBrowser(): Promise<void> {
  if (browserInstance) {
    try { await browserInstance.close(); } catch { /* ignore */ }
    browserInstance = null;
  }
}

// ---------------------------------------------------------------------------
// HTML template (constructed once, cached)
// ---------------------------------------------------------------------------
let cachedHtml: string | null = null;

function buildHtmlPage(extensionPath: string): string {
  if (cachedHtml) { return cachedHtml; }

  const webDir = path.join(extensionPath, 'web');
  const json5Src = fs.readFileSync(path.join(webDir, 'json5.min.js'), 'utf-8');
  const mainSrc  = fs.readFileSync(path.join(webDir, 'main.js'), 'utf-8');

  // Page with the two elements that main.js needs plus ALL CSS styles from the
  // original web app.  These styles MUST be present during renderGraph() because
  // the code measures text with getBBox() — without the correct font-family /
  // font-size the bounding boxes will be wrong, producing undersized white
  // backgrounds behind labels in the legend, messages, info-boxes, etc.
  cachedHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<style>
  body {
    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    margin: 0;
    padding: 0;
  }
  .lane-label        { font-weight: bold; font-size: 18px; text-anchor: middle; fill: #2a5eb2; }
  .sub-lane-label    { font-weight: bold; font-size: 12px; text-anchor: middle; fill: #2a5eb2; }
  .lane-group-label  { font-weight: bold; font-size: 14px; text-anchor: middle; fill: #6699cc; }
  .lane-group-bracket{ stroke: #6699cc; stroke-width: 2; stroke-dasharray: 4,4; fill: none; }
  .message-label     { font-size: 15px; font-family: 'Courier New', monospace; dominant-baseline: middle; font-weight: bold; }
  .label-box         { fill: white; stroke: none; }
  .state-label       { font-size: 11px; fill: black; font-family: sans-serif; text-anchor: middle; }
  .state-box         { fill: #ffffcc; stroke: #aaa; rx: 4; ry: 4; }
  .arrow             { stroke-width: 2; }
  .dashed            { stroke-dasharray: 5,5; }
  .time-label        { font-size: 12px; fill: #666; font-family: sans-serif; }
  .grid-line         { stroke: #eee; stroke-width: 1; }
  .legend-box        { fill: white; stroke: #ccc; stroke-width: 1; rx: 6; ry: 6; }
  .legend-title      { font-weight: bold; font-size: 16px; fill: #2a5eb2; }
  .legend-label      { font-size: 27px; font-family: 'Courier New', monospace; dominant-baseline: middle; }
  .info-box          { fill: white; stroke: #333; stroke-width: 1; rx: 4; ry: 4; }
  .info-box-text     { font-size: 12px; font-family: 'Segoe UI', sans-serif; fill: #333; }
  .info-box-line     { stroke: #333; stroke-width: 1; stroke-dasharray: 3,3; fill: none; }
</style>
</head>
<body>
<textarea id="input" style="display:none"></textarea>
<div id="svg-container"></div>
<script>${json5Src}</script>
<script>${mainSrc}</script>
</body>
</html>`;
  return cachedHtml;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Render a flowdrom JSON5 config string to a standalone SVG string.
 *
 * This exactly replicates what happens when a user:
 *   1. Pastes JSON into the web editor
 *   2. Clicks "Render"
 *   3. Clicks "Export SVG"
 *
 * @param jsonConfig  The JSON5 string (contents of the flowdrom comment block)
 * @param extensionPath  Absolute path to the extension root (for locating web/)
 * @returns  The full SVG file content (with XML header, embedded styles, etc.)
 */
export async function renderFlowdromSvg(
  jsonConfig: string,
  extensionPath: string,
): Promise<string> {
  const html = buildHtmlPage(extensionPath);
  const browser = await getBrowser();
  const page = await browser.newPage();

  try {
    await page.setContent(html, { waitUntil: 'domcontentloaded' });

    // Execute in the browser context — exactly the same path as the web app
    const svgResult: string = await page.evaluate((json: string) => {
      /* eslint-disable no-undef -- these globals come from the loaded scripts */
      const input = document.getElementById('input') as HTMLTextAreaElement;
      input.value = json;

      // renderGraph() creates a temp SVG, draws everything, calls
      // exportSVG(false, tempSvg) internally, and puts the result into
      // svg-container.innerHTML.  The browser then parses it into DOM.
      (globalThis as any).renderGraph();

      // exportSVG(false) re-serialises the SVG from svg-container (exactly
      // what the web "Export SVG" button does), adding CSS, viewBox, and
      // the XML header with the embedded JSON comment.
      return (globalThis as any).exportSVG(false) as string;
      /* eslint-enable no-undef */
    }, jsonConfig);

    return svgResult;
  } finally {
    await page.close();
  }
}

/**
 * Invalidate the cached HTML template so it will be re-read on next render.
 * Useful after running the update script.
 */
export function invalidateCache(): void {
  cachedHtml = null;
}
