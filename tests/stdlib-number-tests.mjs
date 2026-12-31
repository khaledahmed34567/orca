// std.number: the way people write numbers.
import { run } from "../engine/orca-lang.js";

const cases = [
  ["number: thousands", `say number.format(1234567.891, 2)`, ["1,234,567.89"]],
  ["number: no decimals", `say number.format(1000)`, ["1,000"]],
  ["number: negative", `say number.format(-1234.5, 1)`, ["-1,234.5"]],
  ["number: another separator", `say number.format(1234567, 0, " ")`, ["1 234 567"]],
  ["number: a small one keeps its places", `say number.format(0.5, 2)`, ["0.50"]],
  ["number: parse with separators", `say number.parse("1,234.5")`, ["ok(1234.5)"]],
  ["number: parse with spaces", `say number.parse("  12 ")`, ["ok(12)"]],
  ["number: parse junk", `say number.parse("12abc")`, [`err(not a number: "12abc")`]],
  ["number: parse nothing", `say number.parse("")`, ["err(no number in empty text)"]],
  ["number: round", `say number.round(1.25, 1)`, ["1.3"]],
  ["number: round away from zero", `say number.round(-1.25, 1)`, ["-1.3"]],
  ["number: round to a whole", `say number.round(2.5)`, ["3"]],
  ["number: base sixteen", `say number.base(255, 16)`, ["ff"]],
  ["number: base two", `say number.base(5, 2)`, ["101"]],
  ["number: a base that makes no sense", `say number.base(255, 99)`, ["E9002 number.base: base must be 2 to 36, got 99"]],
  ["number: from_base", `say number.from_base("ff", 16)`, ["ok(255)"]],
  ["number: from_base junk", `say number.from_base("z", 10)`, [`err(not a base 10 number: "z")`]],
  ["number: ordinal", `say number.ordinal(1)\nsay number.ordinal(2)\nsay number.ordinal(3)\nsay number.ordinal(11)\nsay number.ordinal(21)\nsay number.ordinal(112)`, ["1st", "2nd", "3rd", "11th", "21st", "112th"]],
  ["number: clamp", `say number.clamp(15, 0, 10)`, ["10"]],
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
console.log(`std.number: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
