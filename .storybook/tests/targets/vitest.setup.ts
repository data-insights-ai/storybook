import { afterEach, expect } from "vitest";
import { targetFindings } from "./targets";

// The Foundations pages are documents, not controls a finger works.
const documents = /\/src\/foundations\//;

afterEach(() => {
  expect(window.matchMedia("(pointer: coarse)").matches, "the touch pass runs with a coarse pointer").toBe(true);
  if (documents.test(expect.getState().testPath ?? "")) return;
  expect(targetFindings(document.body), "a control is a 44px target on a touch screen").toEqual([]);
});
