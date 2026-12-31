// std.hash: the digests against their published vectors, and one order for HMAC.
import { run } from "../engine/orca-lang.js";

const cases = [
  ["hash: md5 known answers", `say hash.md5("")\nsay hash.md5("abc")\nsay hash.md5("The quick brown fox jumps over the lazy dog")`, [
    "d41d8cd98f00b204e9800998ecf8427e",
    "900150983cd24fb0d6963f7d28e17f72",
    "9e107d9d372bb6826bd81d3542a419d6",
  ]],
  ["hash: sha1 known answers", `say hash.sha1("")\nsay hash.sha1("abc")`, [
    "da39a3ee5e6b4b0d3255bfef95601890afd80709",
    "a9993e364706816aba3e25717850c26c9cd0d89d",
  ]],
  ["hash: sha256 known answer", `say hash.sha256("abc")`, ["ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"]],
  ["hash: sha256 is the crypto one", `say hash.sha256("Orca") == crypto.sha256_hex("Orca")`, ["true"]],
  ["hash: hmac known answer", `say hash.hmac_sha256("key", "msg")`, ["2d93cbc1be167bcb1637a4a23cbff01a7878f0c50ee833954ea5221bb1b8c628"]],
  ["hash: hmac has one order", `say hash.hmac_sha256("key", "msg") == crypto.hmac_sha256_hex("key", "msg")\nsay hash.hmac_sha256("msg", "key") == hash.hmac_sha256("key", "msg")`, ["true", "false"]],
  ["hash: text is UTF-8", `say hash.md5("سارة")`, ["3077986935ea015e1be2e1bf54cc4131"]],
  ["hash: an empty digest is still 32 or 40 or 64 hex", `say hash.md5("").len()\nsay hash.sha1("").len()\nsay hash.sha256("").len()`, ["32", "40", "64"]],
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
console.log(`std.hash: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
