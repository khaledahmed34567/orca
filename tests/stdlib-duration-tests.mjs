// std.duration: milliseconds in, words and ISO 8601 out.
import { run } from "../engine/orca-lang.js";

const cases = [
  ["duration: hours and minutes", `say duration.parse("1h30m")`, ["ok(5400000)"]],
  ["duration: milliseconds", `say duration.parse("250ms")`, ["ok(250)"]],
  ["duration: fraction", `say duration.parse("1.5s")`, ["ok(1500)"]],
  ["duration: long unit name", `say duration.parse("2 days")`, ["ok(172800000)"]],
  ["duration: unknown unit", `say duration.parse("1x")`, [`err(unknown unit "x")`]],
  ["duration: no unit", `say duration.parse("12")`, [`err(no duration in "12")`]],
  ["duration: leftover digits", `say duration.parse("1h30")`, [`err(cannot read "30")`]],
  ["duration: empty", `say duration.parse("")`, ["err(no duration in empty text)"]],
  ["duration: format", `say duration.format(5400000)`, ["1h 30m"]],
  ["duration: format zero", `say duration.format(0)`, ["0ms"]],
  ["duration: format every unit", `say duration.format(90061001)`, ["1d 1h 1m 1s 1ms"]],
  ["duration: format negative", `say duration.format(-1500)`, ["-1s 500ms"]],
  ["duration: iso out", `say duration.format_iso(5400000)`, ["PT1H30M"]],
  ["duration: iso zero", `say duration.format_iso(0)`, ["PT0S"]],
  ["duration: iso fractional", `say duration.format_iso(90061001)`, ["P1DT1H1M1.001S"]],
  ["duration: iso in", `say duration.parse_iso("PT1H30M")`, ["ok(5400000)"]],
  ["duration: iso round trip", `let ms = duration.parse_iso("P1DT2H") catch |e| {}\nsay duration.format(ms)`, ["1d 2h"]],
  ["duration: iso junk", `say duration.parse_iso("nope")`, [`err(not an ISO 8601 duration: "nope")`]],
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
console.log(`std.duration: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
