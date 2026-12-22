#!/usr/bin/env node
/*
 * Design-system lint.
 *
 * Foundations states the ramps; this is what keeps the components on them.
 * Storybook can show a designer that a value is wrong, but only a check
 * that fails can stop the next component inventing an eleventh padding.
 *
 * Every rule here exists because the codebase already broke it: 190
 * spacing values sat between two steps across 51 of 57 files, four radii
 * were hand-set, eleven components bound to a primitive token, and the
 * brand pages drew themselves in two colours the palette does not hold.
 *
 * Run: pnpm lint:tokens (this library's src)
 *      di-lint-tokens <file or folder>... (a product's stylesheets)
 *
 * A product's stylesheets get the rules that hold anywhere (space, radius,
 * type, colour, layer, focus ring) and one of their own: a product sets no
 * `--di-*` property except the slots in component.css, which exist so a
 * screen can tune them. Re-pointing a role or inventing a name in the
 * system's namespace forks the system where nobody can see it.
 */
import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const PACKAGE = fileURLToPath(new URL("..", import.meta.url));
const targets = process.argv.slice(2).filter((a, i, all) => !a.startsWith("--") && all[i - 1] !== "--rule");
const product = targets.length > 0;
if (!product && realpathSync(process.cwd()) !== realpathSync(PACKAGE)) {
  console.error("di-lint-tokens: name the folders or files to check, for example: di-lint-tokens src");
  process.exit(2);
}
const ROOT = product ? process.cwd() : PACKAGE;
const PATHS = product ? targets.map((t) => resolve(t)) : [join(PACKAGE, "src")];
for (const path of PATHS) {
  if (!existsSync(path)) {
    console.error(`di-lint-tokens: ${relative(process.cwd(), path) || path} does not exist`);
    process.exit(2);
  }
}

/* The slots a product may set: every custom property component.css declares. */
const SLOTS = new Set(
  [...readFileSync(join(PACKAGE, "src/styles/tokens/component.css"), "utf8").matchAll(/^\s*(--di-[\w-]+)\s*:/gm)].map(
    (m) => m[1],
  ),
);
const SPACE = [2, 4, 6, 8, 12, 16, 24, 32, 48, 64, 96];
const SPACE_PROPS =
  /^(scroll-)?(gap|row-gap|column-gap|padding|margin)(-(top|right|bottom|left|inline|block)(-(start|end))?)?$/;

/* Primitive tokens a component may not bind to. A component names a role. */
const PRIMITIVE =
  /--di-(navy-\d+|gold-\d+|poppy-\d+|cornflower-\d+|ok-\d+|amber-\d+|danger-\d+|slate-[\w-]+|night-[\w]+|paper-[\w]+|severity-[\w]+-(?:day|night)|category-\d+-(?:day|night)|font-sans(?:-band)?|font-mono|font-grotesk(?:-band)?|radius-[smlx]+)(?![\w-])/;

/* Where a primitive legitimately appears: the token files define them, and
 * a surface that re-points its own tokens is naming a value on purpose. */
const TOKEN_FILES = /styles\/tokens\//;

/*
 * Sizes and spacing in a component follow the density, so a raw length
 * there is a value one density cannot change. What stays raw is what no
 * density moves: a 1px rule or hairline, a border, an outline and its
 * offset, a focus ring of 2px or less, a stroke, an underline offset, and
 * the condition of a media or container query (CSS cannot read a custom
 * property there). Anything else names a token, or says why it cannot.
 */
const SIZE_FREE =
  /^(border(-[a-z]+)*|outline(-[a-z]+)?|stroke(-[a-z]+)?|text-underline-offset|text-decoration-thickness|transition|animation)$/;

const files = [];
const SKIP = new Set(["node_modules", "dist", ".worktrees", "test-results"]);
const LINTED = product ? /\.css$/ : /\.(css|tsx)$/;
function walk(path) {
  if (!statSync(path).isDirectory()) {
    if (LINTED.test(path)) files.push(path);
    return;
  }
  for (const name of readdirSync(path)) if (!SKIP.has(name)) walk(join(path, name));
}
PATHS.forEach(walk);
if (files.length === 0) {
  console.error(`di-lint-tokens: no stylesheet found in ${targets.join(", ")}`);
  process.exit(2);
}

/*
 * An exception has to say why: `di-lint-allow <rule>: <reason>` above the
 * block it covers, or inside a block above the declarations it covers, to
 * the block's end; `di-lint-allow-file` at the top of a file covers the
 * file. A brand specimen showing the navy slide has to name navy — those
 * are decisions, not drift, and the difference is that a decision is
 * written down.
 */
const rulesIn = (comment, word) => {
  const m = comment.match(new RegExp(`${word}\\s+([\\w, -]+):`));
  return m ? m[1].split(/[,\s]+/).filter(Boolean) : [];
};

/**
 * Every declaration of a stylesheet with the rules excepted for it, however
 * the lines are broken. A comment is blanked out in place, so an offset in
 * a value still finds its line.
 */
function declarationsOf(css) {
  const found = [];
  let block = { allow: new Set() };
  const outer = [];
  let pending = [];
  let start = 0;
  let depth = 0;
  let code = "";
  const flush = () => {
    const m = code.match(/^(\s*)(-?-?[a-zA-Z][\w-]*)(\s*:)([^]*)$/);
    if (m) {
      pending.forEach((rule) => block.allow.add(rule));
      found.push({
        property: m[2],
        value: m[4],
        at: start + m[1].length,
        valueAt: start + m[1].length + m[2].length + m[3].length,
        allow: new Set(block.allow),
      });
    }
    pending = [];
  };
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    if (css.startsWith("/*", i)) {
      const close = css.indexOf("*/", i + 2);
      const end = close === -1 ? css.length : close + 2;
      const comment = css.slice(i, end);
      pending.push(...rulesIn(comment, "di-lint-allow"));
      code += comment.replace(/[^\n]/g, " ");
      i = end - 1;
    } else if (c === '"' || c === "'") {
      let end = i + 1;
      while (end < css.length && css[end] !== c) end += css[end] === "\\" ? 2 : 1;
      code += css.slice(i, end + 1);
      i = end;
    } else if (depth === 0 && (c === "{" || c === "}" || c === ";")) {
      if (c === "{") {
        outer.push(block);
        block = { allow: new Set([...block.allow, ...pending]) };
        pending = [];
      } else {
        flush();
        if (c === "}") block = outer.pop() ?? { allow: new Set() };
      }
      code = "";
      start = i + 1;
    } else {
      if (c === "(") depth++;
      if (c === ")") depth = Math.max(0, depth - 1);
      code += c;
    }
  }
  flush();
  return found;
}

/** A value without its `var(...)` references and `url(...)` addresses, blanked out so offsets hold. */
function literal(value) {
  let text = value.replace(/url\([^)]*\)/g, (m) => " ".repeat(m.length));
  for (let last = ""; last !== text;) {
    last = text;
    text = text.replace(/var\([^()]*\)/g, (m) => m.replace(/[^\n]/g, " "));
  }
  return text;
}

const problems = [];

function lintCss(file, text) {
  const isTokens = !product && TOKEN_FILES.test(file);
  const isComponent = !product && (/\/components\//.test(file) || /styles\/primitives\.css$/.test(file));
  const fileAllows = new Set(rulesIn(text.slice(0, 1400), "di-lint-allow-file"));
  const lineAt = (offset) => text.slice(0, offset).split("\n").length;

  for (const { property, value, at, valueAt, allow } of declarationsOf(text)) {
    const add = (rule, message, offset = at) => {
      if (!allow.has(rule) && !fileAllows.has(rule))
        problems.push({ file: relative(ROOT, file), line: lineAt(offset), rule, message });
    };
    const plain = value
      .replace(/!important/, "")
      .replace(/\s+/g, " ")
      .trim();
    const raw = literal(value);

    /* 9. A product tunes the slots component.css declares and sets no other
     *    `--di-*` property: re-pointing a role or inventing a name forks the
     *    system where Storybook cannot show it. */
    if (product && property.startsWith("--di-") && !SLOTS.has(property))
      add(
        "token",
        `${property} is not a slot a product may set. Use the design system's tokens as they are, or add the token to the design system.`,
      );

    if (isTokens) continue;

    /* 7. Sizes and spacing come from tokens, so the density can move them. */
    if (isComponent && !SIZE_FREE.test(property)) {
      for (const px of raw.matchAll(/(-?\d*\.?\d+)px/g)) {
        const n = Math.abs(Number(px[1]));
        if (n <= 1 || (property === "box-shadow" && n <= 2)) continue;
        add(
          "size",
          `${property}: ${px[0]} is a raw length. Use a density token (--di-control-h-*, --di-row-h, --di-icon-*, --di-inset*, --di-gap-*) or a measure from component.css.`,
          valueAt + px.index,
        );
      }
    }

    if (SPACE_PROPS.test(property)) {
      /* 10. The air inside a component follows the density: a padding, a
       *     margin or a gap on --di-space-* stays put when the person picks
       *     compact or spacious. The page's frame and a geometry drawn to a
       *     fixed scale say so with an exception. */
      if (isComponent) {
        for (const step of value.matchAll(/var\(--di-space-(\d+)\)/g))
          add(
            "density",
            `${property}: var(--di-space-${step[1]}) ignores the density. Use var(--di-gap-${step[1]}) or an inset (--di-inset, --di-inset-group); a page frame or a fixed drawing takes di-lint-allow density.`,
            valueAt + step.index,
          );
      }

      /* 1. Spacing lands on the ramp. In a calculation a pixel stands for a
       *    border and an em for the line it centres on. */
      const computed = /\b(calc|min|max|clamp)\(/.test(raw);
      for (const length of raw.matchAll(/(\d*\.?\d+)(px|r?em)\b/g)) {
        const n = Number(length[1]);
        if (n === 0 || (computed && (length[2] !== "px" || n <= 1))) continue;
        const near = SPACE.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a));
        const advice =
          length[2] !== "px"
            ? `is a raw length. Use a --di-space-* step (${SPACE.join(", ")}).`
            : near === n
              ? `is on the ramp but written raw. Use var(--di-space-${n}).`
              : `is not on the ramp (${SPACE.join(", ")}). Nearest is var(--di-space-${near}).`;
        add("space", `${property}: ${length[0]} ${advice}`, valueAt + length.index);
      }
    }

    /* A sign in front of var() is not CSS: the declaration is dropped
     * silently. Negate with calc(-1 * var(...)). */
    for (const neg of value.matchAll(/(^|[\s:(,])-var\(/g))
      add(
        "negative-var",
        `"${neg[0].trim()}" is invalid CSS and is ignored by the browser. Use calc(-1 * var(...)).`,
        valueAt + neg.index,
      );

    /* 8. The focus ring is one model (Foundations, Practice): its width,
     *    colour and offset are the --di-focus-ring-* tokens. An offset
     *    of 0 puts the ring on a framed item's edge. */
    if (/^outline(-width|-color|-style|-offset)?$/.test(property)) {
      const ok =
        property === "outline"
          ? plain === "none" || plain === "var(--di-focus-ring-width) solid var(--di-focus-ring-color)"
          : property === "outline-offset" && /^(0|var\(--di-focus-ring-(offset|inset)\))$/.test(plain);
      if (!ok)
        add(
          "focus-ring",
          `${property}: ${plain} leaves the focus ring model. Use outline: var(--di-focus-ring-width) solid var(--di-focus-ring-color) and outline-offset: var(--di-focus-ring-offset) | var(--di-focus-ring-inset) | 0; recolour through --di-focus-ring-color.`,
        );
    }

    /* 2. Radius comes from the ramp. */
    if (/^border(-[a-z]+)*-radius$/.test(property) && /[1-9]\d*(px|r?em)\b/.test(raw))
      add(
        "radius",
        `${property}: ${plain} is hand-set. Use --di-radius-micro | -control | -surface | -container | -pill.`,
      );

    /* 3. Type comes from the scale, in the shorthand too. */
    const size = /^font(-size)?$/.test(property) && raw.match(/\d*\.?\d+(px|r?em)\b/);
    if (size) add("type", `${property}: ${size[0]} is raw. Use a --di-font-size-* step.`, valueAt + size.index);

    /* 4. Colour is a token, never a literal. A hex is correct in daylight
     *    and wrong on the night sheet, because the token flips and it
     *    cannot. */
    for (const hex of raw.matchAll(/#[0-9a-fA-F]{3,8}\b/g))
      add("colour", `${hex[0]} is a literal. Bind to a --di-* role so the dark remap follows.`, valueAt + hex.index);

    /* 5. A component binds to a semantic or component token, not a
     *    primitive: a primitive has no dark counterpart, so a component
     *    that names one is correct in daylight and wrong after dark.
     *
     *    Defining a custom property from a primitive is allowed — that is
     *    a surface re-pointing its own roles, which is what Toast and the
     *    current Stage do to sit on navy. Using one in an ordinary
     *    declaration is not. */
    const primitive = !property.startsWith("--di-") && value.match(PRIMITIVE);
    if (primitive)
      add(
        "layer",
        `${primitive[0]} is a primitive used directly. Bind to a semantic role, or define a local --di-* from it if this surface re-points its own roles.`,
        valueAt + primitive.index,
      );
  }
}

/*
 * 6. The API rule: only ever text is a string prop; anything that can
 *    hold a component is a named slot. `ReactNode` is the sign the
 *    decision was never made.
 *
 *    Scoped to src/components, which is the library. A screen's local
 *    data shape is not an API — an option's `icon` is a field on the data a
 *    caller hands a choice or a pill, and `Menu.trigger` is a render prop,
 *    because the menu puts its own aria-expanded on a caller's button.
 */
function lintProps(file, text) {
  if (!/\/components\//.test(file) || /\.stories\.tsx$/.test(file)) return;
  text.split("\n").forEach((line, i) => {
    const name = line.match(/^\s*(?:readonly )?(\w+)\??:\s*(?:React\.)?ReactNode(?:\s*\|[^;]*)?;/)?.[1];
    if (!name || ["children", "icon", "trigger"].includes(name)) return;
    problems.push({
      file: relative(ROOT, file),
      line: i + 1,
      rule: "api",
      message: `\`${name}: ReactNode\` — only \`children\`, an option's \`icon\` and \`Menu.trigger\` may be ReactNode. Make it a string prop, or a named slot the caller writes as a child.`,
    });
  });
}

for (const file of files) {
  const text = readFileSync(file, "utf8");
  if (file.endsWith(".css")) lintCss(file, text);
  else lintProps(file, text);
}

const only = process.argv.includes("--rule") ? process.argv[process.argv.indexOf("--rule") + 1] : null;
const shown = only ? problems.filter((p) => p.rule === only) : problems;

if (shown.length === 0) {
  console.log("lint:tokens — clean. Spacing, radius, type, colour and layer all hold.");
  process.exit(0);
}

const byRule = {};
for (const p of shown) (byRule[p.rule] ??= []).push(p);

for (const [rule, list] of Object.entries(byRule)) {
  console.log(`\n  ${rule}  (${list.length})`);
  for (const p of list) console.log(`    ${p.file}:${p.line}  ${p.message}`);
}
console.log(
  `\n${shown.length} problem${shown.length === 1 ? "" : "s"}. These ramps are drawn in Foundations/Space and shape; a value between two steps is a decision nobody made.\n`,
);
process.exit(1);
