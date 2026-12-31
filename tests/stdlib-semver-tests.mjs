// std.semver: versions, their order, and the ranges people write for them.
import { run } from "../engine/orca-lang.js";

const cases = [
  ["semver: parse", `say semver.parse("1.2.3")`, ["ok({major: 1, minor: 2, patch: 3, prerelease: [], build: []})"]],
  ["semver: parse prerelease and build", `say semver.parse("1.0.0-alpha.1+build.5")`, ["ok({major: 1, minor: 0, patch: 0, prerelease: [alpha, 1], build: [build, 5]})"]],
  ["semver: parse junk", `say semver.parse("1.2")`, [`err(not a version: "1.2")`]],
  ["semver: is_valid", `say semver.is_valid("1.2.3")\nsay semver.is_valid("01.2.3")\nsay semver.is_valid("1.2.3.4")`, ["true", "false", "false"]],
  ["semver: compare", `say semver.compare("1.0.0", "1.0.1")\nsay semver.compare("1.0.0", "1.0.0")\nsay semver.compare("2.0.0", "1.9.9")`, ["-1", "0", "1"]],
  ["semver: prereleases come first", `say semver.compare("1.0.0-alpha", "1.0.0-alpha.1")\nsay semver.compare("1.0.0-alpha.1", "1.0.0-beta")\nsay semver.compare("1.0.0-rc.1", "1.0.0")`, ["-1", "-1", "-1"]],
  ["semver: numeric prerelease", `say semver.compare("1.0.0-beta.2", "1.0.0-beta.11")`, ["-1"]],
  ["semver: compare junk says so", `say semver.compare("1.2", "1.2.3")`, [`E9002 semver.compare: "1.2" is not a version`]],
  ["semver: caret", `say semver.satisfies("1.5.0", "^1.2.3")\nsay semver.satisfies("2.0.0", "^1.2.3")\nsay semver.satisfies("0.2.9", "^0.2.3")\nsay semver.satisfies("0.3.0", "^0.2.3")`, ["true", "false", "true", "false"]],
  ["semver: tilde", `say semver.satisfies("1.2.9", "~1.2.3")\nsay semver.satisfies("1.3.0", "~1.2.3")\nsay semver.satisfies("1.9.0", "~1")`, ["true", "false", "true"]],
  ["semver: two comparators", `say semver.satisfies("1.5.0", ">=1.0.0 <2.0.0")\nsay semver.satisfies("2.0.0", ">=1.0.0 <2.0.0")`, ["true", "false"]],
  ["semver: wildcard", `say semver.satisfies("1.2.7", "1.2.x")\nsay semver.satisfies("1.3.0", "1.2.x")\nsay semver.satisfies("1.9.9", "1.x")`, ["true", "false", "true"]],
  ["semver: star", `say semver.satisfies("3.4.5", "*")`, ["true"]],
  ["semver: or", `say semver.satisfies("2.0.0", "1.2.3 || 2.0.0")\nsay semver.satisfies("3.0.0", "1.2.3 || 2.0.0")`, ["true", "false"]],
  ["semver: exact", `say semver.satisfies("1.2.3", "1.2.3")\nsay semver.satisfies("1.2.4", "1.2.3")`, ["true", "false"]],
  ["semver: bump", `say semver.bump("1.2.3", "major")\nsay semver.bump("1.2.3", "minor")\nsay semver.bump("1.2.3", "patch")`, ["ok(2.0.0)", "ok(1.3.0)", "ok(1.2.4)"]],
  ["semver: bump unknown part", `say semver.bump("1.2.3", "build")`, [`err(unknown part "build"; use major, minor or patch)`]],
  ["semver: bump junk", `say semver.bump("x", "patch")`, [`err(not a version: "x")`]],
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
console.log(`std.semver: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
