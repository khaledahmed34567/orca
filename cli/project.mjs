/* `orca new` starts a folder, and `orca doc` turns the comments that sit above a
 * declaration into a Markdown page. */
import fs from "node:fs";
import path from "node:path";
import { parse } from "../engine/orca-lang.js";

export function createProject(name) {
  const safe = String(name).trim();
  if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(safe)) {
    console.error("orca: a project name starts with a letter and holds letters, digits, - and _");
    return 2;
  }
  const dir = path.resolve(safe);
  if (fs.existsSync(dir)) {
    console.error(`orca: ${safe} is already there, so nothing was written`);
    return 1;
  }
  fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir, "main.orca"), `# ${safe}

# The greeting for one name.
fn greet(name: String) -> String = "Hello, \${name}!"

test "it greets by name"
    assert_eq(greet("Orca"), "Hello, Orca!")

for name in ["Sara", "Omar"]
    say greet(name)
`);
  fs.writeFileSync(path.join(dir, "README.md"), `# ${safe}

\`\`\`sh
orca run main.orca
orca test main.orca
orca doc main.orca
\`\`\`
`);
  console.log(`${safe}/main.orca\n${safe}/README.md\n\nnext: cd ${safe} && orca run main.orca`);
  return 0;
}

const KINDS = [["struct", "Structs"], ["enum", "Enums"], ["trait", "Traits"], ["fn", "Functions"], ["const", "Constants"]];

export function documentOf(src, file) {
  const rows = String(src).replace(/\r\n?/g, "\n").split("\n");
  const program = parse(src);
  const used = new Set();
  const above = (line) => {
    const text = [];
    for (let i = line - 2; i >= 0 && /^\s*#(?!#)/.test(rows[i]); i--) { text.unshift(rows[i].trim().replace(/^#\s?/, "")); used.add(i); }
    return text.join(" ").trim();
  };
  const head = (line) => (rows[line - 1] || "").trim().replace(/\s*=\s*[^=].*$/, (m) => (/^\s*(const|let)\b/.test(rows[line - 1]) ? m : ""));
  const signature = (fn) => (rows[fn.line - 1] || "").trim().replace(/^((?:pub |private |async )*fn\s.*?\)(?:\s*async)?(?:\s*->\s*[^=]+?)?)\s*(?:=\s.*)?$/, "$1");
  const out = [];
  for (const [kind, title] of KINDS) {
    const list = program.filter((n) => n.k === kind && !n.priv);
    if (!list.length) continue;
    out.push(`## ${title}`, "");
    for (const n of list) {
      const note = above(n.line);
      out.push(`### \`${kind === "fn" ? signature(n) : kind === "const" ? head(n.line) : n.name}\``, "");
      if (note) out.push(note, "");
      if (kind === "struct" && n.fields.length) out.push(...n.fields.filter((f) => !f.priv).map((f) => `- \`${f.name}: ${f.type}\``), "");
      if (kind === "enum") out.push(...n.variants.map((v) => `- \`${v.name}\``), "");
      if (kind === "trait") out.push(...n.methods.map((m) => `- \`${signature(m)}\``), "");
      if (kind === "struct") {
        const methods = program.filter((m) => m.k === "impl" && m.target === n.name).flatMap((m) => m.methods);
        for (const m of methods) { const t = above(m.line); out.push(`- \`${signature(m)}\`${t ? `: ${t}` : ""}`); }
        if (methods.length) out.push("");
      }
    }
  }
  const tests = program.filter((n) => n.k === "test");
  if (tests.length) out.push("## Checked by", "", ...tests.map((t) => `- ${t.name}`), "");
  /* the comment that opens the file, when no declaration has claimed it */
  const intro = [];
  for (let i = 0; i < rows.length && /^\s*#(?!#)/.test(rows[i]) && !used.has(i); i++) intro.push(rows[i].trim().replace(/^#\s?/, ""));
  const title = path.basename(file).replace(/\.orca$/, "");
  return [`# ${title}`, "", ...(intro.length ? [intro.join(" ").trim(), ""] : []), ...out].join("\n").replace(/\n+$/, "\n");
}
