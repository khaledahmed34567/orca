// std.glob: the shell's wildcards, without the shell.
import { run } from "../engine/orca-lang.js";

const cases = [
  ["glob: star stays inside a segment", `say glob.match("*", "a")\nsay glob.match("*", "a/b")`, ["true", "false"]],
  ["glob: double star crosses segments", `say glob.match("**", "a/b/c")`, ["true"]],
  ["glob: nested pattern", `say glob.match("src/**/*.mjs", "src/a/b.mjs")\nsay glob.match("src/**/*.mjs", "src/x.mjs")\nsay glob.match("src/**/*.mjs", "lib/x.mjs")`, ["true", "true", "false"]],
  ["glob: question mark", `say glob.match("?.mjs", "a.mjs")\nsay glob.match("?.mjs", "ab.mjs")`, ["true", "false"]],
  ["glob: class", `say glob.match("[abc].txt", "b.txt")\nsay glob.match("[abc].txt", "d.txt")`, ["true", "false"]],
  ["glob: negated class", `say glob.match("[!abc].txt", "d.txt")\nsay glob.match("[!abc].txt", "a.txt")`, ["true", "false"]],
  ["glob: range class", `say glob.match("[0-9].txt", "7.txt")\nsay glob.match("[0-9].txt", "x.txt")`, ["true", "false"]],
  ["glob: a dot is a dot", `say glob.match("a.b", "axb")\nsay glob.match("a.b", "a.b")`, ["false", "true"]],
  ["glob: is_glob", `say glob.is_glob("*.mjs")\nsay glob.is_glob("a.mjs")`, ["true", "false"]],
  ["glob: filter", `say glob.filter("*.mjs", ["a.mjs", "b.txt", "c.mjs"])`, ["[a.mjs, c.mjs]"]],
];

let pass = 0, fail = 0;
for (const [name, code, want] of cases) {
  let got, ok = false;
  try {
    const r = run(code);
    if (!r.ok) { got = r.error.code + " " + r.error.message; ok = want.length === 1 && want[0] === got; }
    else {
      const out = (r.out || []).map(String);
      got = out.join(" / ");
      ok = out.length === want.length && want.every((w, i) => out[i] === w);
    }
  } catch (e) { got = "THROW " + (e && e.message); }
  if (ok) pass++; else { fail++; console.log(`FAIL  ${name}\n      want ${JSON.stringify(want)}\n      got  ${JSON.stringify(got)}`); }
}
console.log(`std.glob: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
