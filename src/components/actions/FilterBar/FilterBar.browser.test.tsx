import { afterEach, expect, test } from "vitest";
import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import "../../../styles/styles.css";
import { FilterBar, FilterBarItem } from "./FilterBar";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

const settle = () => new Promise((done) => setTimeout(done, 100));

test("an item folded for the fallback face comes back once the font has loaded and it fits", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  host.style.cssText = "width: 600px; --probe-width: 300px";
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <FilterBar label="Records" filtersLabel="Filters" countUnit="set" closeLabel="Close" doneLabel="Done">
        {["scope", "show"].map((name) => (
          <FilterBarItem key={name} name={name}>
            {() => <div style={{ width: "var(--probe-width)" }}>{name}</div>}
          </FilterBarItem>
        ))}
      </FilterBar>,
    ),
  );
  const shown = () => [...host.querySelectorAll<HTMLElement>("[data-filter-item]")].map((el) => el.dataset.filterItem);
  await settle();
  // The page's own faces have arrived: on a busy machine they would unfold the item before the event below.
  await document.fonts.ready;
  await settle();
  expect(shown()).toEqual(["scope"]);
  // Fits now, but by less than the slack a bar on the edge keeps.
  host.style.setProperty("--probe-width", "294px");
  await settle();
  expect(shown()).toEqual(["scope"]);
  document.fonts.dispatchEvent(new Event("loadingdone"));
  await settle();
  expect(shown()).toEqual(["scope", "show"]);
});
