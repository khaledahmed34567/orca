// orca lint: the four smells, and the cases that must stay quiet.
import fs from "node:fs";
import { lint, formatError } from "../engine/orca-lang.js";

let pass = 0, fail = 0;
const codes = (src) => lint(src).findings.map((f) => f.code).join(",");
const check = (name, got, want) => {
  if (got === want) { pass++; return; }
  fail++;
  console.log(`FAIL  ${name}\n      want ${JSON.stringify(want)}\n      got  ${JSON.stringify(got)}`);
};

check("an unused name is flagged", codes("let unused = 1\nsay 2\n"), "L1001");
check("a used name is quiet", codes("let used = 1\nsay used\n"), "L1004");
check("use inside an interpolation counts", codes('let who = "x"\nsay "hi ${who}"\n'), "L1004");
check("use inside a function counts", codes("let n = 1\nfn f() -> Int\n    n\nsay f()\n"), "L1004");
check("a name starting with _ is left alone", codes("let _tmp = 1\nsay 2\n"), "");
check("a Result that nobody handles", codes('fn f() -> Result<Int, String>\n    ok(1)\nf()\n'), "L1002");
check("a Result caught", codes('fn f() -> Result<Int, String>\n    ok(1)\nlet x = f() catch |e| 0\nsay x\n'), "");
check("a Result propagated", codes('fn f() -> Result<Int, String>\n    ok(1)\nfn g() -> Result<Int, String>\n    let x = f()?\n    ok(x)\n'), "");
check("a Result asserted", codes('fn f() -> Result<Int, String>\n    ok(1)\nassert_ok(f())\n'), "");
check("comparing a Result with none", codes('fn f() -> Result<Int, String>\n    ok(1)\nlet r = f()\nif r == none\n    say 1\n'), "L1003");
check("comparing an Option with none is fine", codes('let xs = [1]\nif xs.get(0) == none\n    say 1\n'), "");
check("comparing a literal with none", codes("if 1 == none\n    say 1\n"), "L1003");
check("a let that never changes", codes("let a = 1\nsay a\n"), "L1004");
check("a let that is reassigned", codes("let a = 1\na = 2\nsay a\n"), "");
check("a let used as a receiver", codes('let xs = [1]\nxs.push(2)\nsay xs\n'), "");
check("a let passed to a function", codes("let n = 1\nsay abs(n)\n"), "");
check("a clean program", codes('const K = 2\nfn area(r: Int) -> Int\n    r * K\nsay area(3)\n'), "");
check("the book's library program", codes(fs.readFileSync(new URL("../examples/library.orca", import.meta.url), "utf8")), "");

// the finding points at the name and renders as a warning
const src = "let unused = 1\nsay 2\n";
const first = lint(src).findings[0];
check("finding column", first.col, 5);
check("finding length", first.len, 6);
check("finding renders", formatError(first, src, { file: "t.orca" }).split("\n")[0], 't.orca:1:5: warning L1001: "unused" is declared here and never used');
check("findings are sorted", lint("let b = 2\nlet a = 1\nsay a\n").findings.map((f) => f.line).join(","), "1,2");

console.log(`lint: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
