import { afterEach, expect, test } from "vitest";
import { walkFocus } from "./walk";

afterEach(() => document.body.replaceChildren());

test("the walk reaches the last control of a long page", async () => {
  document.body.innerHTML = `<style>button { margin: 8px; } #last { outline: none; }</style>
    ${"<button>Step</button>".repeat(70)}<button id="last">Last</button>`;
  expect((await walkFocus()).map((f) => `${f.check}: ${f.control}`)).toEqual(['no ring: button "Last"']);
});
