import { afterEach, expect, test } from "vitest";
import "../styles/styles.css";
import { textWidth } from "./textWidth";

afterEach(() => document.body.replaceChildren());

test.each([
  ["code", "var(--di-font-size-200)", "var(--di-font-code)", 400],
  ["name", "var(--di-font-size-300)", "var(--di-font-ui)", 500],
] as const)("%s: a text is as wide as it is drawn, in any script", async (face, size, family, weight) => {
  await Promise.all([document.fonts.load("400 11px 'IBM Plex Mono'"), document.fonts.load("500 12px 'IBM Plex Sans'")]);
  for (const text of ["gateway-01", "WWWWWW", "illicit", "東京の事務所", "Zürich 🏔"]) {
    const drawn = document.createElement("span");
    drawn.textContent = text;
    drawn.style.cssText = `position:absolute;white-space:pre;font:${weight} ${size}/1 ${family}`;
    document.body.append(drawn);
    expect(Math.abs(textWidth(text, face) - drawn.getBoundingClientRect().width), text).toBeLessThan(1);
  }
});
