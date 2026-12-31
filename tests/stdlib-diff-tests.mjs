// std.diff: what changed between two texts, as a list and as a unified diff.
import { run } from "../engine/orca-lang.js";

const cases = [
  ["diff: equal", `say diff.equal("a", "a")\nsay diff.equal("a", "b")`, ["true", "false"]],
  ["diff: same lines", `say diff.lines("a\\nb", "a\\nb")`, ["[{kind: same, text: a, a_line: 1, b_line: 1}, {kind: same, text: b, a_line: 2, b_line: 2}]"]],
  ["diff: one change", `say diff.lines("a\\nb\\nc", "a\\nx\\nc")`, ["[{kind: same, text: a, a_line: 1, b_line: 1}, {kind: del, text: b, a_line: 2, b_line: none}, {kind: add, text: x, a_line: none, b_line: 2}, {kind: same, text: c, a_line: 3, b_line: 3}]"]],
  ["diff: insertion at the top", `say diff.lines("a\\nb", "z\\na\\nb")`, ["[{kind: add, text: z, a_line: none, b_line: 1}, {kind: same, text: a, a_line: 1, b_line: 2}, {kind: same, text: b, a_line: 2, b_line: 3}]"]],
  ["diff: trailing newline is a line", `say diff.lines("a\\n", "a")`, ["[{kind: same, text: a, a_line: 1, b_line: 1}, {kind: del, text: , a_line: 2, b_line: none}]"]],
  ["diff: unified of equal texts", `say diff.unified("a\\nb", "a\\nb")`, [""]],
  ["diff: unified", `say diff.unified("a\\nb\\nc", "a\\nx\\nc")`, ["--- a\n+++ b\n@@ -1,3 +1,3 @@\n a\n-b\n+x\n c"]],
  ["diff: unified deletion", `say diff.unified("a\\nb\\nc", "a\\nc")`, ["--- a\n+++ b\n@@ -1,3 +1,2 @@\n a\n-b\n c"]],
  ["diff: context one", `say diff.unified("a\\nb", "z\\na\\nb", 1)`, ["--- a\n+++ b\n@@ -1,1 +1,2 @@\n+z\n a"]],
  ["diff: two changes, two hunks", `say regex.count(diff.unified("1\\n2\\n3\\n4\\n5\\n6\\n7\\n8\\n9", "1\\nX\\n3\\n4\\n5\\n6\\n7\\n8\\nY", 1), "@@")`, ["4"]],
];

let pass = 0, fail = 0;
for (const [name, code, want] of cases) {
  let got, ok = false;
  try {
    const r = run(code);
    if (!r.ok) { got = r.error.code + " " + r.error.message; }
    else {
      const out = (r.out || []).map(String);
      got = out.join(" / ");
      ok = out.length === want.length && want.every((w, i) => out[i] === w);
    }
  } catch (e) { got = "THROW " + (e && e.message); }
  if (ok) pass++; else { fail++; console.log(`FAIL  ${name}\n      want ${JSON.stringify(want)}\n      got  ${JSON.stringify(got)}`); }
}
console.log(`std.diff: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
