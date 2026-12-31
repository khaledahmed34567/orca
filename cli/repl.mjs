/* orca repl — one line at a time, with the names kept between lines.
 *   node cli/orca.mjs repl
 * A line that opens a block keeps reading until the block is closed (an indented
 * body). Any expression prints its value, so `say` is not needed.
 */
import readline from "node:readline";
import { createSession, parse, fmt, formatError } from "../engine/orca-lang.js";

export async function startRepl(opts = {}) {
  const lang = opts.lang || "en";
  const color = Boolean(opts.color);
  const session = createSession();
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: "orca> ",
    historySize: 200,
    terminal: Boolean(process.stdin.isTTY),
  });
  let buffer = "";
  let block = false;

  const report = (err) => console.error(formatError(err, buffer, { file: "<repl>", lang, color }));
  const resetPrompt = () => { rl.setPrompt("orca> "); rl.prompt(); };

  /* does this chunk still need lines? a block that has not started, a match
     with no arms, a struct with no fields */
  const incomplete = (src) => {
    let ast;
    try {
      ast = parse(src);
    } catch (e) {
      return Boolean(e && (e.code === "E0022" || e.code === "E0024" || e.code === "E0025"));
    }
    const last = ast[ast.length - 1];
    if (!last) return false;
    const empty = (list) => !Array.isArray(list) || list.length === 0;
    if (last.k === "fn") return empty(last.body);
    if (last.k === "struct") return empty(last.fields);
    if (last.k === "enum") return empty(last.variants);
    if (last.k === "impl") return empty(last.methods);
    if (last.k === "trait") return empty(last.methods);
    return false;
  };

  const evaluate = () => {
    const src = buffer;
    buffer = "";
    block = false;
    try {
      parse(src);
    } catch (e) {
      report(e);
      resetPrompt();
      return;
    }
    let result;
    try {
      result = session.run(src);
    } catch (e) {
      report(e);
      resetPrompt();
      return;
    }
    for (const line of result.out || []) console.log(line);
    if (result.error) report(result.error);
    else if (result.value !== undefined) console.log(fmt(result.value));
    resetPrompt();
  };

  console.log(`Orca ${"0.1.0-beta"} — :help for the commands, :quit to leave`);
  rl.prompt();

  rl.on("line", (line) => {
    const text = line.replace(/\s+$/, "");
    if (!buffer && text.startsWith(":")) {
      const [cmd, ...rest] = text.slice(1).trim().split(/\s+/);
      if (cmd === "q" || cmd === "quit" || cmd === "exit") { rl.close(); return; }
      if (cmd === "help" || cmd === "h") {
        console.log([
          ":help          this list",
          ":vars          the names you have defined",
          ":reset         forget every name and start again",
          ":quit          leave",
          "An expression prints its value; a line that opens a block keeps reading.",
        ].join("\n"));
        resetPrompt();
        return;
      }
      if (cmd === "vars") {
        const names = session.names();
        console.log(names.length ? names.join(" ") : "(no names yet)");
        resetPrompt();
        return;
      }
      if (cmd === "reset") {
        session.reset();
        buffer = "";
        console.log("(reset)");
        resetPrompt();
        return;
      }
      console.log(`unknown command :${cmd} — try :help`);
      resetPrompt();
      return;
    }
    if (block) {
      /* inside a block, an empty line is what says the block is done */
      if (line.trim() === "") { evaluate(); return; }
      buffer = `${buffer}\n${line}`;
      rl.setPrompt("   ... ");
      rl.prompt();
      return;
    }
    if (text === "") { resetPrompt(); return; }
    buffer = line;
    if (incomplete(buffer)) {
      block = true;
      rl.setPrompt("   ... ");
      rl.prompt();
      return;
    }
    evaluate();
  });

  rl.on("SIGINT", () => {
    if (buffer) { buffer = ""; rl.write(null, { ctrl: true, name: "u" }); }
    console.log("");
    resetPrompt();
  });

  await new Promise((resolve) => rl.on("close", resolve));
  return session;
}
