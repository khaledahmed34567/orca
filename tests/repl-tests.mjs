// orca repl: a session keeps its names, its files and its tables between lines.
import { execFileSync } from "node:child_process";
import { createSession, fmt } from "../engine/orca-lang.js";

let pass = 0, fail = 0;
const check = (name, got, want) => {
  if (got === want) { pass++; return; }
  fail++;
  console.log(`FAIL  ${name}\n      want ${JSON.stringify(want)}\n      got  ${JSON.stringify(got)}`);
};

const s = createSession();
check("a binding survives", s.run("let x = 41").ok, true);
check("the next line reads it", fmt(s.run("x + 1").value), "42");
check("say prints, it is not a value", `${s.run('say "hi"').out.join("")}|${s.run('say "hi"').value}`, "hi|undefined");
check("a function defined on one line", s.run("fn twice(n: Int) -> Int = n * 2").ok, true);
check("is callable on the next", fmt(s.run("twice(21)").value), "42");
check("a struct and its use", s.run('struct P\n    x: Int\n').ok && s.run("P(x = 3).x").value, 3);
check("an error leaves the session alive", s.run("nope").error.code, "E1301");
check("and the old names still work", fmt(s.run("x").value), "41");

// a block arrives as one chunk, the way the REPL sends it
const block = s.run("fn greet(name: String) -> String\n    \"hello, \" + name\n");
check("a multi-line block", block.ok, true);
check("the block's function runs", fmt(s.run('greet("sara")').value), "hello, sara");

// the in-memory file system and the db stay with the session
s.run('fs.write_text("note.txt", "kept")');
check("a file survives", s.run('fs.read_text("note.txt")').value.value, "kept");
s.run('use std.db\nlet d = db.open("repl")');
s.run('d.insert("t", {"v": 1})');
check("a db row survives", fmt(s.run('d.count("t")').value), "ok(1)");

// names() lists what the user wrote, not the language's own names
const names = s.names();
check("user names listed", names.includes("x") && names.includes("greet"), true);
check("builtins not listed", names.includes("say") || names.includes("json"), false);
s.reset();
check("reset forgets", s.names().length, 0);
check("reset keeps working", s.run("let y = 1").ok, true);

// end to end through the CLI, the way a user types it
const typed = [
  "let a = 2",
  "a * 21",
  "fn sq(n: Int) -> Int",
  "    n * n",
  "",
  "sq(9)",
  ":vars",
  ":quit",
].join("\n") + "\n";
const out = execFileSync(process.execPath, ["cli/orca.mjs", "repl"], { input: typed, encoding: "utf8" });
check("cli prints the value", out.includes("42"), true);
check("cli prints a block result", out.includes("81"), true);
check("cli lists the names", /a sq/.test(out), true);

console.log(`repl: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
