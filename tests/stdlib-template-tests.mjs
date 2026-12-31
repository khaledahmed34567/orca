// std.template: named holes in a text, and a body repeated over a list.
import { run } from "../engine/orca-lang.js";

const cases = [
  ["template: a name", `say template.render("hi {{name}}", {"name": "khaled"})`, ["hi khaled"]],
  ["template: a dotted name", `say template.render("{{user.name}}", {"user": {"name": "s"}})`, ["s"]],
  ["template: an optional name that is missing", `say template.render("a{{x?}}b", {})`, ["ab"]],
  ["template: a missing name says so", `say template.render("{{x}}", {})`, [`E9002 template: no value for "x"`]],
  ["template: spaces inside the braces", `say template.render("{{ name }}", {"name": 5})`, ["5"]],
  ["template: each over values", `say template.render("{{#each xs}}[{{.}}]{{/each}}", {"xs": [1, 2, 3]})`, ["[1][2][3]"]],
  ["template: each over tables", `say template.render("{{#each xs}}{{n}}{{/each}}", {"xs": [{"n": 1}, {"n": 2}]})`, ["12"]],
  ["template: the outer values still read", `say template.render("{{#each xs}}{{label}}-{{.}} {{/each}}", {"xs": [1, 2], "label": "n"})`, ["n-1 n-2 "]],
  ["template: an empty list repeats nothing", `say template.render("{{#each xs}}x{{/each}}", {"xs": []})`, [""]],
  ["template: each inside each", `say template.render("{{#each xs}}{{#each .}}{{.}}{{/each}}|{{/each}}", {"xs": [[1, 2], [3]]})`, ["12|3|"]],
  ["template: each over something that is not a list", `say template.render("{{#each n}}x{{/each}}", {"n": 5})`, [`E9002 template: "n" is not a list`]],
  ["template: each that is never closed", `say template.render("{{#each xs}}oops", {"xs": [1]})`, ["E9002 template: an {{#each}} was never closed"]],
  ["template: html escapes the values", `say template.render_html("{{v}}", {"v": "<b>"})`, ["&lt;b&gt;"]],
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
console.log(`std.template: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
