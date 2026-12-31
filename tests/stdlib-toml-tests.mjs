// std.toml: the config format, read and written.
import { run } from "../engine/orca-lang.js";

const cases = [
  ["toml: scalars", `say toml.parse("a = 1\\nb = \\"x\\"")`, ["ok({a: 1, b: x})"]],
  ["toml: bool and float", `say toml.parse("c = true\\nd = 1.5")`, ["ok({c: true, d: 1.5})"]],
  ["toml: table", `say toml.parse("[server]\\nhost = \\"h\\"\\nport = 80")`, ["ok({server: {host: h, port: 80}})"]],
  ["toml: dotted key", `say toml.parse("a.b = 1")`, ["ok({a: {b: 1}})"]],
  ["toml: array", `say toml.parse("xs = [1, 2, 3]")`, ["ok({xs: [1, 2, 3]})"]],
  ["toml: array over lines", `say toml.parse("xs = [\\n 1,\\n 2,\\n]")`, ["ok({xs: [1, 2]})"]],
  ["toml: array of tables", `say toml.parse("[[p]]\\nn = 1\\n[[p]]\\nn = 2")`, ["ok({p: [{n: 1}, {n: 2}]})"]],
  ["toml: inline table", `say toml.parse("t = {a = 1, b = \\"y\\"}")`, ["ok({t: {a: 1, b: y}})"]],
  ["toml: comments", `say toml.parse("# hi\\na = 1 # there")`, ["ok({a: 1})"]],
  ["toml: underscores in a number", `say toml.parse("n = 1_000")`, ["ok({n: 1000})"]],
  ["toml: literal string", `say toml.parse("p = 'a b'")`, ["ok({p: a b})"]],
  ["toml: a missing value", `say toml.parse("a = ")`, ["err(expected a value at line 1)"]],
  ["toml: a key set twice", `say toml.parse("a = 1\\na = 2")`, [`err("a" is already set at line 2)`]],
  ["toml: is_valid", `say toml.is_valid("a = 1")\nsay toml.is_valid("a =")`, ["true", "false"]],
  ["toml: write it back", `say toml.stringify(toml.parse("a = 1\\n[t]\\nb = \\"x\\""))`, ['a = 1\n\n[t]\nb = "x"\n']],
  ["toml: write an array of tables", `say toml.stringify({"p": [{"n": 1}]})`, ["[[p]]\nn = 1\n"]],
  ["toml: write strings and arrays", `say toml.stringify({"s": "a b", "xs": [1, 2]})`, ['s = "a b"\nxs = [1, 2]\n']],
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
console.log(`std.toml: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
