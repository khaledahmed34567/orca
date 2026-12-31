// std.case: one set of words, several spellings.
import { run } from "../engine/orca-lang.js";

const cases = [
  ["case: words", `say case.words("helloWorld HTTPServer v2")`, ["[hello, world, http, server, v2]"]],
  ["case: snake", `say case.snake("Hello World!")`, ["hello_world"]],
  ["case: kebab", `say case.kebab("parseHTTPResponse")`, ["parse-http-response"]],
  ["case: constant", `say case.constant("retry count")`, ["RETRY_COUNT"]],
  ["case: camel", `say case.camel("user_id")`, ["userId"]],
  ["case: camel from spaces", `say case.camel("user id")`, ["userId"]],
  ["case: pascal", `say case.pascal("user id")`, ["UserId"]],
  ["case: title", `say case.title("the quick brown fox")`, ["The Quick Brown Fox"]],
  ["case: arabic passes through", `say case.snake("سارة أحمد")`, ["سارة_أحمد"]],
  ["case: empty is empty", `say case.camel("")`, [""]],
  ["case: extra separators", `say case.snake("  spaced   out  ")`, ["spaced_out"]],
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
console.log(`std.case: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
