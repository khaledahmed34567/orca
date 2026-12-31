#!/usr/bin/env node
/* orca — run an Orca program from the terminal.
 *   node cli/orca.mjs run examples/library.orca
 *   node cli/orca.mjs test examples/library.orca     # runs the `test` blocks
 *   node cli/orca.mjs check examples/library.orca    # parse only
 *   node cli/orca.mjs new my-app                     # a folder ready to run and test
 *   node cli/orca.mjs doc examples/ports.orca        # its comments as a Markdown page
 *   node cli/orca.mjs explain E1301                  # what an error code means
 *   node cli/orca.mjs version
 *   --lang ar|en chooses the language of an error message (default: $ORCA_LANG,
 *   then the shell's $LANG, then English).
 */
import fs from "node:fs";
import { run, parse, format, lint, formatError, explainError, VERSION } from "../engine/orca-lang.js";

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
if (cmd === "repl") {
  const { startRepl } = await import("./repl.mjs");
  await startRepl(flags);
  process.exit(0);
}
if (cmd === "version" || argv.includes("--version")) {
  console.log(`orca ${VERSION}`);
  process.exit(0);
}
if (cmd === "explain" && file) {
  const code = file.toUpperCase();
  const known = explainError({ code, message: "" }, flags.lang);
  const blank = explainError({ code: "E0000", message: "" }, flags.lang);
  if (known.what === blank.what) {
    console.error(`orca: no error code ${code}`);
    process.exit(2);
  }
  console.log(`${code}\n  ${known.what}\n  ${known.fix}`);
  process.exit(0);
}
if (cmd === "new" && file) {
  const { createProject } = await import("./project.mjs");
  process.exit(createProject(file));
}
if (!cmd || !file) {
  console.error("usage: orca run|test|check|lint|doc <file.orca> | orca new <name> | orca explain <code> | orca version | orca fmt [--check] <file.orca> | orca repl | use - for stdin  [--lang ar|en]");
  process.exit(2);
}
const label = file === "-" ? "<stdin>" : file;
let src;
try {
  src = file === "-" ? fs.readFileSync(0, "utf8") : fs.readFileSync(file, "utf8");
} catch (e) {
  console.error(`orca: cannot read ${label}`);
  process.exit(2);
}

const show = (err) => console.error(formatError(err, src, { file: label, lang: flags.lang, color: flags.color }));

if (cmd === "check") {
  try {
    parse(src);
    console.log(`${label}: ok`);
    process.exit(0);
  } catch (e) {
    show(e);
    process.exit(1);
  }
}

if (cmd === "doc") {
  const { documentOf } = await import("./project.mjs");
  try {
    process.stdout.write(documentOf(src, file === "-" ? "program" : file));
    process.exit(0);
  } catch (e) {
    show(e);
    process.exit(1);
  }
}

if (cmd === "lint") {
  let report;
  try {
    report = lint(src);
  } catch (e) {
    show(e);
    process.exit(1);
  }
  for (const finding of report.findings) show(finding);
  console.log(`${label}: ${report.count} warning${report.count === 1 ? "" : "s"}`);
  process.exit(report.count ? 1 : 0);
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
  if (file === "-") {
    process.stdout.write(formatted);
    process.exit(0);
  }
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

if (cmd !== "run" && cmd !== "test") {
  console.error(`orca: no command called ${cmd}`);
  process.exit(2);
}
const result = run(src, { reportTests: cmd === "test" });
for (const line of result.out || []) console.log(line);
if (result.error) {
  show(result.error);
  process.exit(result.error.code === "E9000" ? 101 : 1);
}
