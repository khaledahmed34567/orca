// std.term: colour for a terminal, and a way to switch it off.
import { run } from "../engine/orca-lang.js";

const ESC = "\u001b";

const cases = [
  ["term: one style", `say term.style("hi", "red")`, [`${ESC}[31mhi${ESC}[0m`]],
  ["term: several styles", `say term.style("hi", ["bold", "green"])`, [`${ESC}[1;32mhi${ESC}[0m`]],
  ["term: hyphen or underscore", `say term.style("hi", "bright-red")`, [`${ESC}[91mhi${ESC}[0m`]],
  ["term: strip", `say term.strip(term.style("hi", "red"))`, ["hi"]],
  ["term: width ignores the codes", `say term.width(term.style("سارة", "blue"))`, ["4"]],
  ["term: is_styled", `say term.is_styled(term.style("hi", "red"))\nsay term.is_styled("hi")`, ["true", "false"]],
  ["term: switched off", `term.enable(false)\nsay term.style("hi", "red")\nsay term.enabled()`, ["hi", "false"]],
  ["term: no styles means the text", `say term.style("hi")`, ["hi"]],
  ["term: an unknown style says so", `say term.style("hi", "pink")`, [`E9002 term.style: unknown style "pink"`]],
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
console.log(`std.term: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
