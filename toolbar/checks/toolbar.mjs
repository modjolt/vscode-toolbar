// Starts the built VS Code's own web server with a throwaway profile and opens it in headless Chrome on a
// folder, with the settings a person would write (data/Machine/settings.json, which the window follows live).
// Buttons are pressed with real mouse events, and what the window shows is read back: where the toolbar, the
// title bar and the editor are, which buttons there are, and what a press did. The workbench is the same code
// as in the desktop app.
//
//   node toolbar.mjs stock    without the setting there is no toolbar and nothing moves  (guard)
//   node toolbar.mjs buttons  "workbench.toolbar.items" with three commands and a separator: a bar below the
//                             title bar, above the editor; a button with its own icon, one with the command's
//                             icon, one with text; pressing them runs their commands  (proof)
//   node toolbar.mjs live     the setting added while the window is open shows the bar and moves the editor
//                             down; emptied again, the bar goes and the editor moves back  (proof)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const mode = process.argv[2];
if (!["stock", "buttons", "live"].includes(mode)) {
  console.error("usage: node toolbar.mjs stock|buttons|live");
  process.exit(2);
}
const app = process.cwd();
const main = path.join(app, "out/server-main.js");
if (!fs.existsSync(main)) {
  console.error("no built VS Code in " + app + " (run the build first)");
  process.exit(2);
}
const browser = [
  process.env.CHROME,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
].find((c) => c && fs.existsSync(c));
if (!browser) {
  console.error("no Chrome/Chromium found; set CHROME");
  process.exit(2);
}

// inside the app's own ignored build folder: a short path, which the server needs for its sockets
fs.mkdirSync(path.join(app, ".build"), { recursive: true });
const dir = fs.mkdtempSync(path.join(app, ".build", "tb-"));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "tb-chrome-"));
const settings = path.join(dir, "data/data/Machine/settings.json");
// the folder and the shared settings beside it: in the temporary folder, outside the app
const root = fs.mkdtempSync(path.join(os.tmpdir(), "tb-ws-"));
const work = path.join(root, "work");
fs.mkdirSync(path.dirname(settings), { recursive: true });
fs.mkdirSync(work);
fs.writeFileSync(path.join(work, "a.txt"), "hello\n");
const machine = path.dirname(settings);
const json = (file, value) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(value, null, 2)); };
const base = {
  "workbench.startupEditor": "none", "telemetry.telemetryLevel": "off", "extensions.autoCheckUpdates": false,
  "workbench.secondarySideBar.defaultVisibility": "hidden", "chat.disableAIFeatures": true, "git.enabled": false,
  "security.workspace.trust.enabled": false,
};
if (mode === "user") {
  json(path.join(machine, "base.json"), { "window.title": "from-base ${activeEditorShort}", "workbench.statusBar.visible": false });
  json(settings, { ...base, "extends": "./base.json", "workbench.statusBar.visible": true });
} else if (mode === "folder") {
  json(settings, { ...base, "window.title": "settings-extends-check ${activeEditorShort}" });
  const shared = path.join(root, "shared");
  json(path.join(shared, "team.json"), { "extends": ["./company.json"], "files.exclude": { "**/hidden.txt": true }, "editor.detectIndentation": false, "[plaintext]": { "editor.tabSize": 7 } });
  // extends team.json back: a loop must not hang or fail
  json(path.join(shared, "company.json"), { "extends": "./team.json", "[plaintext]": { "editor.tabSize": 3 } });
  json(path.join(work, ".vscode/settings.json"), { "extends": "../../shared/team.json", "[plaintext]": { "editor.insertSpaces": false } });
} else {
  json(settings, { ...base, "window.title": "settings-extends-check ${activeEditorShort}", "editor.detectIndentation": false, "editor.tabSize": 5 });
  json(path.join(work, ".vscode/settings.json"), { "files.exclude": { "**/hidden.txt": true }, "[plaintext]": { "editor.tabSize": 6, "editor.insertSpaces": false } });
}

const ITEMS = ["workbench.files.action.refreshFilesExplorer", "workbench.action.files.save", "|", { "command": "workbench.action.toggleSidebarVisibility", "icon": "layout-sidebar-left", "title": "Toggle Side Bar" }, { "command": "workbench.action.quickOpen", "title": "Go to File" }];
json(settings, { ...base, ...(mode === "buttons" ? { "workbench.toolbar.items": ITEMS } : {}) });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let log = "";
const start = (command, args, env = {}) => {
  const child = spawn(command, args, { cwd: app, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
  child.stdout.on("data", (d) => (log += d));
  child.stderr.on("data", (d) => (log += d));
  return child;
};
const server = start(process.execPath, [main, "--host", "127.0.0.1", "--port", "0", "--without-connection-token", "--accept-server-license-terms",
  "--server-data-dir", path.join(dir, "data"), "--telemetry-level", "off"], { NODE_ENV: "development", VSCODE_DEV: "1" });
// --no-sandbox: a browser cannot start its own sandbox inside the operating-system sandbox this check runs in
const chrome = start(browser, ["--headless=new", "--no-sandbox", "--disable-gpu", "--disable-crash-reporter", "--disable-breakpad",
  "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-background-networking", "--disable-sync",
  "--window-size=1280,800", "--user-data-dir=" + profile, "--remote-debugging-port=0", "about:blank"]);
const end = async (code) => {
  for (const child of [chrome, server]) { try { child.kill("SIGKILL"); } catch {} }
  await sleep(1500);
  for (const d of [dir, profile, root]) { try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 5 }); } catch {} }
  process.exit(code);
};
const fail = (message) => { console.error("FAIL: " + message); return end(1); };
const until = async (what, seconds, f) => {
  for (let i = 0; i < seconds * 4; i++) { const v = await f().catch(() => null); if (v) return v; await sleep(250); }
  console.error(log.slice(-1500));
  await fail(what);
};

const web = await until("the VS Code server did not start", 60, async () => /Extension host agent listening on (\d+)/.exec(log)?.[1]);
const port = await until("the browser did not start", 60, async () => /DevTools listening on ws:\/\/[^:]+:(\d+)/.exec(log)?.[1]);
const page = await until("no browser page", 30, async () => (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page"));
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const waiting = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); waiting.get(d.id)?.(d.result ?? {}); waiting.delete(d.id); };
const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true })).result?.value;
const file = "vscode-remote://127.0.0.1:" + web + path.join(work, "a.txt");
await send("Page.enable");
await send("Page.navigate", { url: `http://127.0.0.1:${web}/?folder=${encodeURIComponent(work)}&payload=${encodeURIComponent(JSON.stringify([["openFile", file]]))}` });
await send("DOM.enable");
await send("CSS.enable");
const box = (selector) => js(`(() => { const e = ${selector}; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; })()`);
const mouse = async (type, x, y, button = "left", clickCount = 1) => send("Input.dispatchMouseEvent", { type, x, y, button, buttons: type === "mouseReleased" ? 0 : (button === "middle" ? 4 : 1), clickCount });
const click = async (b, { button = "left", count = 1 } = {}) => {
  const x = b.x + b.w / 2, y = b.y + b.h / 2;
  await send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  for (let c = 1; c <= count; c++) { await mouse("mousePressed", x, y, button, c); await mouse("mouseReleased", x, y, button, c); }
};

const title = () => js("document.title");
const bar = () => box(`(() => { const t = document.querySelector(".part.toolbar"); return t && t.checkVisibility() && t.getBoundingClientRect().height > 0 ? t : null; })()`);
const titleBar = () => box(`document.querySelector(".part.titlebar")`);
const editor = () => box(`document.querySelector(".part.editor")`);
const buttons = () => js(`[...document.querySelectorAll(".part.toolbar .toolbar-item, .part.toolbar .toolbar-separator")].map(e => e.classList.contains("toolbar-separator") ? "|" : (e.getAttribute("aria-label") + (e.querySelector(".codicon") ? " [" + [...e.querySelector(".codicon").classList].find(c => c.startsWith("codicon-")) + "]" : " (text: " + e.textContent + ")")))`);
const button = (label) => box(`[...document.querySelectorAll(".part.toolbar .toolbar-item")].find(e => e.getAttribute("aria-label") === ${JSON.stringify(label)})`);
const sideBarShown = () => js(`(() => { const s = document.querySelector(".part.sidebar"); return !!s && s.checkVisibility() && s.getBoundingClientRect().width > 20; })()`);
const quickInput = () => js(`(() => { const q = document.querySelector(".quick-input-widget"); return !!q && q.checkVisibility(); })()`);

await until("the editor did not open", 90, async () => (await title())?.includes("a.txt"));
await sleep(1500);
const tb = await titleBar();

if (mode === "stock") {
  if (await bar()) await fail("a toolbar shows without the setting");
  const ed = await editor();
  console.log(`OK stock: no toolbar, the editor starts at y ${Math.round(ed.y)} below the title bar (ends at ${Math.round(tb.y + tb.h)})`);
  await end(0);
}

if (mode === "buttons") {
  const b = await until("no toolbar with workbench.toolbar.items set", 20, bar);
  const ed = await editor();
  if (Math.abs(b.y - (tb.y + tb.h)) > 2) await fail(`the toolbar (y ${b.y}) is not right below the title bar (ends at ${tb.y + tb.h})`);
  if (ed.y < b.y + b.h - 1) await fail(`the editor (y ${ed.y}) is not below the toolbar (ends at ${b.y + b.h})`);
  if (b.w < tb.w - 2) await fail("the toolbar is not as wide as the window");
  const list = await buttons();
  if (list.length !== 5 || list[2] !== "|") await fail("the toolbar shows " + JSON.stringify(list));
  if (list[0] !== "Refresh Explorer [codicon-refresh]") await fail("the Refresh Explorer button does not show the command's own title and icon: " + list[0]);
  if (list[1] !== "Save (text: Save)") await fail("the Save button does not show the command's title from its menu: " + list[1]);
  if (list[3] !== "Toggle Side Bar [codicon-layout-sidebar-left]") await fail("the side bar button does not show the icon it was given: " + list[3]);
  if (list[4] !== "Go to File (text: Go to File)") await fail("the button without an icon does not show its title: " + list[4]);
  const before = await sideBarShown();
  await click(await button("Toggle Side Bar"));
  await until("pressing Toggle Side Bar did not toggle the side bar", 10, async () => (await sideBarShown()) !== before);
  await click(await button("Go to File"));
  await until("pressing Go to File did not open Quick Open", 10, quickInput);
  console.log(`OK buttons: a ${Math.round(b.h)}px bar below the title bar, the editor below it; ${JSON.stringify(list)}; Toggle Side Bar toggled the side bar, Go to File opened Quick Open`);
  await end(0);
}

// live
if (await bar()) await fail("a toolbar shows before the setting is added");
const ed0 = await editor();
json(settings, { ...base, "workbench.toolbar.items": ["workbench.action.showCommands"] });
const b = await until("the toolbar did not show when the setting was added", 20, bar);
const ed1 = await until("the editor did not move down below the toolbar", 10, async () => { const e = await editor(); return e.y >= b.y + b.h - 1 ? e : null; });
await click({ x: b.x + 8, y: b.y + 3, w: 16, h: 24 });
await until("pressing the button did not open the command palette", 10, quickInput);
await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
json(settings, { ...base, "workbench.toolbar.items": [] });
await until("the toolbar did not go when the list was emptied", 20, async () => !(await bar()));
const ed2 = await until("the editor did not move back up to the title bar", 10, async () => { const e = await editor(); const t = await titleBar(); return Math.abs(e.y - (t.y + t.h)) < 2 ? e : null; });
console.log(`OK live: added, the bar showed and the editor moved from y ${Math.round(ed0.y)} to ${Math.round(ed1.y)}; its button opened the command palette; emptied, the bar went and the editor is back at y ${Math.round(ed2.y)}`);
await end(0);
