// std.escape: text that has to survive a trip through another format.
import { run } from "../engine/orca-lang.js";

const cases = [
  ["escape: html", `say escape.html("<a href=\\"x\\">a & b</a>")`, ["&lt;a href=&quot;x&quot;&gt;a &amp; b&lt;/a&gt;"]],
  ["escape: html apostrophe", `say escape.html("it's")`, ["it&#39;s"]],
  ["escape: html round trip", `say escape.html_unescape(escape.html("<b>a & b</b>"))`, ["<b>a & b</b>"]],
  ["escape: numeric entities", `say escape.html_unescape("&#65;&#x42;")`, ["AB"]],
  ["escape: json", `say escape.json("a\\"b\\nc")`, ['a\\"b\\nc']],
  ["escape: json tab", `say escape.json("\\t")`, ['\\t']],
  ["escape: shell keeps a space", `say escape.shell("a b")`, ["'a b'"]],
  ["escape: shell quote", `say escape.shell("it's")`, ["'it'\\''s'"]],
  ["escape: shell plain word", `say escape.shell("abc")`, ["'abc'"]],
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
console.log(`std.escape: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
