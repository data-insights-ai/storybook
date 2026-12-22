import { describe, expect, test } from "vitest";
import primitiveCss from "./primitive.css?raw";
import semanticCss from "./semantic.css?raw";

/*
 * Depth is a step in tone, so each step has to be visible: neighbouring
 * zones differ by at least 3 in CIE L*.
 */
const MIN_STEP = 3;

function declarations(block: string) {
  return new Map([...block.matchAll(/(--di-[a-z0-9-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}

function block(css: string, selector: string) {
  const start = css.indexOf(`${selector} {`);
  return css.slice(start, css.indexOf("\n  }", start));
}

const primitives = declarations(primitiveCss);
const semantic = semanticCss;
const themes = {
  light: declarations(block(semantic, '[data-theme="light"]')),
  dark: declarations(block(semantic, '[data-theme="dark"]')),
};

function resolve(theme: Map<string, string>, token: string): string {
  const value = theme.get(token) ?? primitives.get(token);
  if (!value) throw new Error(`${token} is not defined`);
  const reference = value.match(/^var\((--di-[a-z0-9-]+)\)$/);
  return reference ? resolve(theme, reference[1]) : value;
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

function lightness(hex: string) {
  const y = luminance(hex);
  const f = y > 216 / 24389 ? Math.cbrt(y) : ((24389 / 27) * y + 16) / 116;
  return 116 * f - 16;
}

/* Each pair is one zone drawn on the other. */
const pairs = {
  light: [
    ["--di-sidebar-bg", "--di-bg-page"],
    ["--di-bg-chrome", "--di-bg-page"],
    ["--di-bg-page", "--di-bg-surface"],
    ["--di-bg-strip", "--di-bg-page"],
    ["--di-bg-subtle", "--di-bg-page"],
    ["--di-bg-subtle", "--di-bg-surface"],
    ["--di-bg-readonly", "--di-bg-disabled"],
    ["--di-bg-readonly", "--di-bg-surface"],
  ],
  dark: [
    ["--di-sidebar-bg", "--di-bg-page"],
    ["--di-bg-chrome", "--di-bg-page"],
    ["--di-bg-page", "--di-bg-surface"],
    ["--di-bg-strip", "--di-bg-page"],
    ["--di-bg-subtle", "--di-bg-page"],
    ["--di-bg-subtle", "--di-bg-surface"],
    ["--di-bg-readonly", "--di-bg-disabled"],
    ["--di-bg-readonly", "--di-bg-surface"],
    ["--di-bg-surface", "--di-bg-hero"],
    ["--di-bg-page", "--di-bg-hero"],
  ],
} as const;

describe.each(Object.entries(pairs))("%s zones", (name, list) => {
  const theme = themes[name as keyof typeof themes];
  test.each(list.map(([a, b]) => [a, b]))("%s against %s", (lower, upper) => {
    const step = Math.abs(lightness(resolve(theme, upper)) - lightness(resolve(theme, lower)));
    expect(step).toBeGreaterThanOrEqual(MIN_STEP);
  });
});

/* A graph's edges and a flow's lines are drawn in the baseline: WCAG 1.4.11 asks 3:1 of a line that carries meaning. */
test.each(["light", "dark"] as const)("%s chart baseline is 3:1 on the surface", (name) => {
  const [low, high] = ["--di-chart-baseline", "--di-bg-surface"]
    .map((token) => luminance(resolve(themes[name], token)))
    .sort((a, b) => a - b);
  expect((high + 0.05) / (low + 0.05)).toBeGreaterThanOrEqual(3);
});
