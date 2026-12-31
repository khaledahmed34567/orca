// Error messages: line, column, the source line with a caret, and the advice.
import { run, parse, formatError, formatErrorHtml, errorReport, explainError } from "../engine/orca-lang.js";

let pass = 0, fail = 0;
const check = (name, got, want) => {
  if (got === want) { pass++; return; }
  fail++;
  console.log(`FAIL  ${name}\n      want ${JSON.stringify(want)}\n      got  ${JSON.stringify(got)}`);
};
const threw = (src) => { try { parse(src); return null; } catch (e) { return e; } };

// a tokenizer error: the column points at the semicolon, and the advice is about semicolons
check("semicolon, English", formatError(threw("let x = 1;"), "let x = 1;", { file: "x.orca" }),
`x.orca:1:10: error E0005: unexpected character ";"
  1 | let x = 1;
    |          ^
  what happened: Orca has no semicolons: a line ends at its last character.
  what to do: Delete the ; and keep one statement per line.`);

// a runtime error: the caret sits under the name, and a typo gets a suggestion
const runtime = run("let count = 1\nsay coutn");
check("typo, English", formatError(runtime.error, "let count = 1\nsay coutn", { file: "y.orca" }),
`y.orca:2:5: error E1301: "coutn" is not defined
  2 | say coutn
    |     ^^^^^
  what happened: The name "coutn" is used here, and the program never declares it.
  what to do: Declare it first with let, or fix the spelling. Did you mean "count"?`);

// the same error in Arabic
const ar = formatError(runtime.error, "let count = 1\nsay coutn", { file: "y.orca", lang: "ar" });
check("arabic header", ar.split("\n")[0], `y.orca:2:5: خطأ E1301: "coutn" is not defined`);
check("arabic advice", ar.includes("إيه اللي حصل:") && ar.includes("يمكن تقصد \"count\"؟"), true);

// assigning a const: the caret sits under the name, and the advice names let
const constRun = run("const total = 1\ntotal = 2");
check("const, English", formatError(constRun.error, "const total = 1\ntotal = 2", { file: "c.orca" }),
`c.orca:2:1: error E1302: "total" is a const, so it cannot be assigned again
  2 | total = 2
    | ^^^^^
  what happened: This name was declared with const, so its value is fixed.
  what to do: Declare it with let if it has to change, or give the new value its own name.`);
const constAr = formatError(constRun.error, "const total = 1\ntotal = 2", { file: "c.orca", lang: "ar" });
check("const, Arabic", constAr.includes("إيه اللي حصل:") && constAr.includes("let"), true);

// a parser error points at the token that was expected next
const noThen = threw("match 1\n    0 \"zero\"\n");
check("parser code", noThen && noThen.code, "E0025");
check("parser column", noThen && noThen.col, 7);

// a method name that does not exist suggests the close one
const badMethod = run('let s = "abc"\nsay s.lenth()');
check("method suggestion", badMethod.error.suggestion, "len");
check("method caret width", badMethod.error.len, 5);

// an error with no line has no snippet
check("no line, no snippet", formatError({ code: "E9000", message: "boom", line: null }, "say 1", { file: "z.orca" }),
`z.orca: error E9000: boom
  what happened: The program stopped itself: an assertion failed or panic was called.
  what to do: Read the message above it, then fix the value or the expectation.`);

// an unknown code still explains itself
const generic = explainError({ code: "E9999", message: "?" }, "en");
check("unknown code", generic.what.length > 10 && generic.fix.length > 10, true);

// the caret follows the column on a line with a long prefix
const deep = run("let a = 1\nlet b = 2\nsay a + b + missing");
const deepText = formatError(deep.error, "let a = 1\nlet b = 2\nsay a + b + missing", { file: "d.orca" });
check("caret column", deepText.split("\n")[2].indexOf("^"), 18);
check("error line", deep.error.line, 3);

// the HTML block carries the same report, with every piece escaped
const html = formatErrorHtml(runtime.error, "let count = 1\nsay coutn", { file: "y.orca" });
check("html opens as a pre", html.startsWith('<pre class="orca-error">'), true);
check("html has the caret", html.includes('<span class="orca-error-caret">^^^^^</span>'), true);
check("html escapes the message", html.includes("&quot;coutn&quot;"), true);
const hostile = formatErrorHtml({ code: "E9000", message: 'a < b & "c"', line: 1, col: 1 }, "say 1 < 2", { file: "x<y>.orca" });
check("html escapes every piece", hostile.includes("x&lt;y&gt;.orca") && hostile.includes("say 1 &lt; 2") && hostile.includes("a &lt; b &amp; &quot;c&quot;"), true);
check("html has no raw angle bracket from the program", /say 1 < 2/.test(hostile), false);
const arHtml = formatErrorHtml(runtime.error, "let count = 1\nsay coutn", { file: "y.orca", lang: "ar" });
check("html in arabic", arHtml.includes("تحذير") || arHtml.includes("خطأ"), true);
check("report is data", errorReport(runtime.error, "let count = 1\nsay coutn", { file: "y.orca" }).snippet.caretAt, 4);

// division by zero is an error for /, // and %, and the caret sits on the operator
for (const [name, src] of [["slash", "say 1 / 0"], ["integer divide", "say 1 // 0"], ["modulo", "say 1 % 0"]]) {
  const r = run(src);
  check(`${name} is E1305`, r.error && r.error.code, "E1305");
  check(`${name} column`, r.error && r.error.col, 7);
  check(`${name} says zero`, formatError(r.error, src, { file: "t.orca" }).includes("Division by zero"), true);
}
check("integer divide still works", run("say 7 // 2").out.join(""), "3");

console.log(`errors: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
