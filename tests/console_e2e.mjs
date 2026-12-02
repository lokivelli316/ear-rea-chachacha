// Console resilience + import backup (Duet review 2026-12-02).
// npm i playwright && npx playwright install chromium && node tests/console_e2e.mjs "$PWD/gui/EAR-REA-ChaChaCha-Operator-Console.html"
import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
const FILE = process.argv[2];
const b = await chromium.launch({ args: ["--no-sandbox", "--allow-file-access-from-files"] });
let fail = 0; const check = (n, ok, d = "") => { console.log(`${ok ? "PASS" : "FAIL"} ${n}${d ? " — " + d : ""}`); if (!ok) fail++; };
try {
  const ctx = await b.newContext(); const p = await ctx.newPage();
  const errors = []; p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("file://" + FILE);
  await p.evaluate(() => { localStorage.setItem("ear.ui", "{not json"); localStorage.setItem("ear.features", "[[[broken"); });
  await p.reload(); await p.waitForTimeout(500);
  const rows = await p.evaluate(() => document.querySelectorAll("#featureList *, [id*=feature] tr, .feature").length);
  check("corrupt saved settings no longer crash the console", errors.length === 0, errors.join(" | ") || `ui rendered`);
  const kept = await p.evaluate(() => Object.keys(localStorage).filter((k) => k.includes(".corrupt.")).length);
  check("corrupt values are set aside, not deleted", kept === 2, `${kept} kept`);
  // import: cancel keeps the old register, accept keeps a backup
  writeFileSync("/tmp/reg.json", JSON.stringify({ features: [{ id: "X-1", capability: "imported", strategy: "REUSE", status: "NEW", note: "" }] }));
  const before = await p.evaluate(() => localStorage.getItem("ear.features"));
  p.once("dialog", (d) => d.dismiss());
  await p.setInputFiles("#importRegister", "/tmp/reg.json"); await p.waitForTimeout(400);
  check("cancelling the import changes nothing", (await p.evaluate(() => localStorage.getItem("ear.features"))) === before);
  p.once("dialog", (d) => d.accept());
  await p.setInputFiles("#importRegister", "/tmp/reg.json"); await p.waitForTimeout(400);
  const st = await p.evaluate(() => ({ now: JSON.parse(localStorage.getItem("ear.features")), backups: Object.keys(localStorage).filter((k) => k.startsWith("ear.features.backup.")) }));
  check("accepted import replaces the register and keeps a backup", st.now.length === 1 && st.backups.length === 1, JSON.stringify(st.backups));
} finally { await b.close(); }
process.exit(fail ? 1 : 0);
