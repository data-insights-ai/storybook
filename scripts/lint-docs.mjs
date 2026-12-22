import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

/**
 * Every component has a docs page, and its description renders as written.
 * The docs page renders a component's JSDoc as markdown: an inline code span
 * that runs over a line end, or a backslash before a backtick, opens a code
 * block that swallows the text after it. A story file under src/components
 * carries the `autodocs` tag, so Storybook builds its docs page.
 *
 * docs/reference/components.md lists what is there: the row of a group names every
 * folder under it with an index.ts (a component or a module components share), and
 * no component that neither has a folder there nor is exported.
 */
const files = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? files(full) : [full];
  });

const findings = [];
for (const file of files("src").filter((f) => /\.tsx?$/.test(f))) {
  const text = readFileSync(file, "utf8");
  for (const [, body] of text.matchAll(/\/\*\*([\s\S]*?)\*\//g)) {
    for (const line of body.split("\n").map((l) => l.replace(/^\s*\* ?/, ""))) {
      if (line.includes("```")) continue;
      if ((line.match(/`/g) ?? []).length % 2 === 1 || line.includes("\\`"))
        findings.push(`${file}: inline code broken over a line or escaped: ${line.trim()}`);
    }
  }
  if (file.startsWith(path.join("src", "components")) && file.endsWith(".stories.tsx")) {
    const tags = text.match(/^const meta = \{[\s\S]*?^\s*tags: \[([^\]]*)\]/m)?.[1] ?? "";
    if (!/"autodocs"/.test(tags) || /"!autodocs"/.test(tags))
      findings.push(`${file}: the meta has no "autodocs" tag, so the component has no docs page`);
  }
}

const reference = path.join("docs", "reference", "components.md");
const rows = new Map();
for (const line of readFileSync(reference, "utf8").split("\n")) {
  const cells = line.split("|").map((c) => c.trim());
  const group = cells[3]?.match(/^`([a-z]+)\/`$/)?.[1];
  if (group) rows.set(group, new Set(cells[4].match(/[A-Za-z]+/g)));
}
const units = new Map();
for (const file of files(path.join("src", "components")).filter((f) => path.basename(f) === "index.ts")) {
  const folder = path.dirname(file).split(path.sep);
  const group = folder[2];
  if (!units.has(group)) units.set(group, new Set());
  units.get(group).add(folder.at(-1));
  if (!rows.get(group)?.has(folder.at(-1)))
    findings.push(`${reference}: the row of ${group}/ does not name ${folder.at(-1)}`);
}
const exported = new Set(JSON.parse(readFileSync(path.join("scripts", "public-api.json"), "utf8")).exports);
for (const [group, names] of rows) {
  for (const name of names) {
    if (/^[A-Z]/.test(name) && !units.get(group)?.has(name) && !exported.has(name))
      findings.push(`${reference}: the row of ${group}/ names ${name}, which is neither there nor exported`);
  }
}

for (const f of findings) console.error(f);
console.log(`docs: ${findings.length} findings`);
process.exit(findings.length ? 1 : 0);
