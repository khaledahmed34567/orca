// std.rand: a seeded generator, so a run that is repeated is repeated exactly.
import { run } from "../engine/orca-lang.js";

const cases = [
  ["rand: the same seed gives the same run", `rand.seed(42)\nlet a = rand.int(1, 1000)\nrand.seed(42)\nsay rand.int(1, 1000) == a`, ["true"]],
  ["rand: a different seed gives a different run", `rand.seed(1)\nlet a = rand.int(1, 1000000)\nrand.seed(2)\nsay rand.int(1, 1000000) == a`, ["false"]],
  ["rand: int stays in range", `rand.seed(7)\nlet ok = true\nfor i in 0..300\n    let n = rand.int(3, 9)\n    if n < 3 or n > 9\n        ok = false\nsay ok`, ["true"]],
  ["rand: int of one value", `say rand.int(5, 5)`, ["5"]],
  ["rand: int swaps a reversed range", `rand.seed(3)\nsay rand.int(9, 4) >= 4 and rand.int(9, 4) <= 9`, ["true"]],
  ["rand: float is in [0, 1)", `rand.seed(11)\nlet ok = true\nfor i in 0..200\n    let f = rand.float()\n    if f < 0.0 or f >= 1.0\n        ok = false\nsay ok`, ["true"]],
  ["rand: bool is a Bool", `rand.seed(5)\nlet b = rand.bool()\nsay b == true or b == false`, ["true"]],
  ["rand: pick is a member", `rand.seed(9)\nlet xs = ["a", "b", "c"]\nsay xs.contains(rand.pick(xs))`, ["true"]],
  ["rand: pick of nothing is none", `say rand.pick([])`, ["none"]],
  ["rand: shuffle keeps the elements", `rand.seed(13)\nlet xs = [1, 2, 3, 4, 5]\nlet s = rand.shuffle(xs)\nsay s.len()\nsay s.sorted()\nsay xs`, ["5", "[1, 2, 3, 4, 5]", "[1, 2, 3, 4, 5]"]],
  ["rand: sample takes n", `rand.seed(17)\nsay rand.sample([1, 2, 3, 4, 5], 2).len()\nsay rand.sample([1, 2], 9).len()\nsay rand.sample([1, 2], 0).len()`, ["2", "2", "0"]],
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
console.log(`std.rand: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
