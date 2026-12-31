#!/usr/bin/env node
/* orca — run an Orca program from the terminal.
 *   node cli/orca.mjs run examples/library.orca
 *   node cli/orca.mjs test examples/library.orca     # runs the `test` blocks
 *   node cli/orca.mjs check examples/library.orca    # parse only
 *   --lang ar|en chooses the language of an error message (default: $ORCA_LANG,
 *   then the shell's $LANG, then English).
 */
import fs from "node:fs";
import { run, parse, format, formatError } from "../engine/orca-lang.js";

const argv = process.argv.slice(2);
const shellLang = String(process.env.LANG || "").toLowerCase();
const flags = {
  lang: process.env.ORCA_LANG || (shellLang.startsWith("ar") ? "ar" : "en"),
  color: Boolean(process.stderr.isTTY),
  check: false,
};
const positional = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === "--lang") { flags.lang = argv[++i] || flags.lang; continue; }
  if (a.startsWith("--lang=")) { flags.lang = a.slice("--lang=".length); continue; }
  if (a === "--check") { flags.check = true; continue; }
  if (a === "--color") { flags.color = true; continue; }
  if (a === "--no-color") { flags.color = false; continue; }
  positional.push(a);
}

const [cmd, file] = positional;
if (!cmd || !file) {
  console.error("usage: orca run <file.orca> | orca test <file.orca> | orca check <file.orca> | orca fmt [--check] <file.orca> [--lang ar|en]");
  process.exit(2);
}
let src;
try {
  src = fs.readFileSync(file, "utf8");
} catch (e) {
  console.error(`orca: cannot read ${file}`);
  process.exit(2);
}

const show = (err) => console.error(formatError(err, src, { file, lang: flags.lang, color: flags.color }));

if (cmd === "check") {
  try {
    parse(src);
    console.log(`${file}: ok`);
    process.exit(0);
  } catch (e) {
    show(e);
    process.exit(1);
  }
}

if (cmd === "fmt") {
  /* never reformat a file that does not parse: the layout would be a guess */
  try {
    parse(src);
  } catch (e) {
    show(e);
    process.exit(1);
  }
  const formatted = format(src);
  if (formatted === src) {
    console.log(`${file}: already formatted`);
    process.exit(0);
  }
  if (flags.check) {
    console.log(`${file}: would reformat`);
    process.exit(1);
  }
  fs.writeFileSync(file, formatted);
  console.log(`${file}: formatted`);
  process.exit(0);
}

const result = run(src, { reportTests: cmd === "test" });
for (const line of result.out || []) console.log(line);
if (result.error) {
  show(result.error);
  process.exit(result.error.code === "E9000" ? 101 : 1);
}
