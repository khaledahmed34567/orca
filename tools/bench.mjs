#!/usr/bin/env node
/* orca bench — the numbers behind a performance claim.
 *
 *   node tools/bench.mjs                 # this engine, medians
 *   node tools/bench.mjs --against HEAD~1 # and the engine at that commit, side by side
 *
 * Each workload runs a warm-up, then several timed rounds; the median of the
 * rounds is the number. `--against` reads the older engine out of git into a
 * temporary file, so both run on the same machine in the same process.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const args = process.argv.slice(2);
const againstAt = args.indexOf("--against");
const against = againstAt >= 0 ? args[againstAt + 1] : null;

const enginePath = path.join(root, "engine", "orca-lang.js");
const current = await import(enginePath);
let older = null;
if (against) {
  const source = execFileSync("git", ["show", `${against}:engine/orca-lang.js`], { cwd: root, encoding: "utf8" });
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "orca-bench-")), "engine.mjs");
  fs.writeFileSync(file, source);
  older = await import(file);
}

const lib = fs.readFileSync(path.join(root, "examples", "library.orca"), "utf8");
const tenTimes = Array.from({ length: 10 }, () => lib).join("\n");
const WORKLOADS = [
  ["run examples/library.orca", (e) => e.run(lib), 300],
  ["parse examples/library.orca", (e) => e.parse(lib), 1500],
  ["parse it ten times over", (e) => e.parse(tenTimes), 150],
  ["loop 1M with a modulo", (e) => e.run("let total = 0\nfor i in 1..1000000\n    total += i % 7\nsay total"), 2],
  ["fib(21), 22k calls", (e) => e.run("fn fib(n: Int) -> Int\n    if n < 2\n        return n\n    fib(n - 1) + fib(n - 2)\nsay fib(21)"), 4],
  ["list of 20k, then filter", (e) => e.run("let xs = List.new()\nfor i in 0..20000\n    xs.push(i * 2)\nlet s = 0\nfor x in xs\n    if x % 3 == 0\n        s += x\nsay s"), 4],
];

const median = (list) => { const sorted = [...list].sort((a, b) => a - b); return sorted[Math.floor(sorted.length / 2)]; };
const time = (fn, rounds) => {
  for (let i = 0; i < 5; i++) fn();
  const runs = [];
  for (let i = 0; i < rounds; i++) {
    const started = process.hrtime.bigint();
    fn();
    runs.push(Number(process.hrtime.bigint() - started) / 1e6);
  }
  return median(runs);
};

const label = (ms) => `${ms.toFixed(3)}ms`;
console.log(against ? `workload                        ${against.padStart(10)}   ${"now".padStart(10)}   change` : "workload                                   median");
for (const [name, run, rounds] of WORKLOADS) {
  const now = time(() => run(current), rounds);
  if (!against) { console.log(`${name.padEnd(40)} ${label(now).padStart(10)}`); continue; }
  const before = time(() => run(older), rounds);
  const change = ((now - before) / before) * 100;
  console.log(`${name.padEnd(40)} ${label(before).padStart(12)}   ${label(now).padStart(10)}   ${(change >= 0 ? "+" : "") + change.toFixed(1)}%`);
}
