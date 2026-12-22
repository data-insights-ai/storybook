import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";

/*
 * The package's public surface is what a product imports from the entry and
 * from `checks`, and the class names it may style or query. Both are kept in public-api.json;
 * a change to either has to be written there on purpose (--write). A
 * declaration that names a file the build did not emit fails here: a product
 * would meet it as an error, or as a prop of type any.
 */
const snapshot = path.join("scripts", "public-api.json");
const entry = path.join("dist", "lib", "index.d.ts");
const checks = path.join("dist", "lib", "checks", "index.d.ts");

const program = ts.createProgram([entry, checks], {
  noEmit: true,
  strict: true,
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  jsx: ts.JsxEmit.ReactJSX,
});
const checker = program.getTypeChecker();

const broken = program
  .getSourceFiles()
  .filter((file) => !file.fileName.includes("node_modules"))
  .flatMap((file) => program.getSemanticDiagnostics(file))
  .map((d) => `${d.file.fileName}: ${ts.flattenDiagnosticMessageText(d.messageText, " ")}`);
if (broken.length > 0) {
  for (const line of broken) console.error(line);
  console.error("the built types are broken");
  process.exit(1);
}

function exportsOf(file) {
  const module = checker.getSymbolAtLocation(program.getSourceFile(file));
  return checker
    .getExportsOfModule(module)
    .map((symbol) => symbol.getName())
    .sort();
}

function sheets(dir) {
  return readdirSync(dir).flatMap((name) => {
    const file = path.join(dir, name);
    if (statSync(file).isDirectory()) return sheets(file);
    return file.endsWith(".css") ? [file] : [];
  });
}

function classesOf(dir) {
  const found = new Set();
  for (const file of sheets(dir)) {
    for (const match of readFileSync(file, "utf8")
      .replace(/\/\*[^]*?\*\//g, "")
      .matchAll(/\.(di-[A-Za-z0-9_-]+)/g))
      found.add(match[1]);
  }
  return [...found].sort();
}

const current = { exports: exportsOf(entry), checks: exportsOf(checks), classes: classesOf(path.join("dist", "lib")) };

if (process.argv.includes("--write")) {
  writeFileSync(snapshot, JSON.stringify(current, null, 2) + "\n");
  console.log(`public-api.json: ${current.exports.length} exports, ${current.classes.length} class names`);
  process.exit(0);
}

const recorded = JSON.parse(readFileSync(snapshot, "utf8"));
let failed = false;
for (const key of ["exports", "checks", "classes"]) {
  const before = new Set(recorded[key]);
  const after = new Set(current[key]);
  const gone = recorded[key].filter((name) => !after.has(name));
  const added = current[key].filter((name) => !before.has(name));
  if (gone.length > 0 || added.length > 0) {
    failed = true;
    console.error(`${key} changed: removed ${JSON.stringify(gone)}, added ${JSON.stringify(added)}`);
  }
}
if (failed) {
  console.error(
    "the public API differs from scripts/public-api.json; run node scripts/check-api.mjs --write if that is intended",
  );
  process.exit(1);
}
console.log(`public API unchanged: ${current.exports.length} exports, ${current.classes.length} class names`);
