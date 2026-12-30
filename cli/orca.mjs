#!/usr/bin/env node
/* orca — run an Orca program from the terminal.
 *   node cli/orca.mjs run examples/library.orca
 *   node cli/orca.mjs test examples/library.orca     # runs the `test` blocks
 *   node cli/orca.mjs check examples/library.orca    # parse only
 */
import fs from "node:fs";
import { run, parse } from "../engine/orca-lang.js";

const [cmd, file] = process.argv.slice(2);
if (!cmd || !file) {
  console.error("usage: orca run <file.orca> | orca test <file.orca> | orca check <file.orca>");
  process.exit(2);
}
let src;
try {
  src = fs.readFileSync(file, "utf8");
} catch (e) {
  console.error(`orca: cannot read ${file}`);
  process.exit(2);
}

if (cmd === "check") {
  try {
    parse(src);
    console.log(`${file}: ok`);
    process.exit(0);
  } catch (e) {
    console.error(`${file}:${e.line ?? "?"}: ${e.code ?? "E0000"}: ${e.message}`);
    process.exit(1);
  }
}

const result = run(src, { reportTests: cmd === "test" });
for (const line of result.out || []) console.log(line);
if (result.error) {
  const at = result.error.line ? `${file}:${result.error.line}: ` : "";
  console.error(`${at}${result.error.code}: ${result.error.message}`);
  process.exit(result.error.code === "E9000" ? 101 : 1);
}
