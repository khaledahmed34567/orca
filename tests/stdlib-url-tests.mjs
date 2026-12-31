// std.url: encoding a piece, taking a URL apart, and building a query.
import { run } from "../engine/orca-lang.js";

const cases = [
  ["url: encode", `say url.encode("a b&c")\nsay url.encode("س")`, ["a%20b%26c", "%D8%B3"]],
  ["url: decode", `say url.decode("a%20b")\nsay url.decode("a%2Bb")`, ["ok(a b)", "ok(a+b)"]],
  ["url: a broken escape is an error", `say url.decode("%E0%A4%A")`, ["err(invalid percent-encoding)"]],
  ["url: round trip", `say url.decode(url.encode("x y/z?q=1"))`, ["ok(x y/z?q=1)"]],
  ["url: parse a full URL", `say url.parse("https://example.com:8080/a/b?x=1#top")`, ["ok({scheme: https, host: example.com, port: 8080, path: /a/b, query: x=1, fragment: top})"]],
  ["url: parse without port", `let u = url.parse("https://example.com/a") catch |e| {}\nsay u.host\nsay u.port\nsay u.path\nsay u.query`, ["example.com", "", "/a", ""]],
  ["url: parse junk", `say url.parse("not a url")`, ["err(not a url: not a url)"]],
  ["url: query from a URL", `say url.query("https://e.com/?a=1&b=2")`, ["{a: 1, b: 2}"]],
  ["url: query from a bare string", `say url.query("a=1&b=2")`, ["{a: 1, b: 2}"]],
  ["url: query of nothing", `say url.query("")`, ["{}"]],
  ["url: build a query", `say url.build_query({"a": 1, "b": "x y"})`, ["a=1&b=x+y"]],
  ["url: build then read back", `say url.query(url.build_query({"q": "orca lang"}))`, ["{q: orca lang}"]],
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
console.log(`std.url: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
