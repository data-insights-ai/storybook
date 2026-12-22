import { afterEach, beforeEach, expect, test } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "../../../styles/styles.css";
import { TabNav, TabNavLink } from "./TabNav";

let root: Root;
let host: HTMLElement;

beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  flushSync(() => root.unmount());
  host.remove();
});

const strip = (orientation: "horizontal" | "vertical", count: number) => (
  <TabNav label="Sections" orientation={orientation}>
    {Array.from({ length: count }, (_, i) => (
      <TabNavLink key={i} href="#" active={i === 0}>
        Section {i}
      </TabNavLink>
    ))}
  </TabNav>
);

test("a strip shades its end once a link that does not fit is added", async () => {
  host.style.width = "300px";
  flushSync(() => root.render(strip("horizontal", 2)));
  await new Promise((done) => setTimeout(done, 100));
  expect(host.querySelector(".is-more-end")).toBeNull();
  flushSync(() => root.render(strip("horizontal", 9)));
  await expect.poll(() => host.querySelector(".is-more-end")).not.toBeNull();
});

test("a column that turns into a strip shades its end", async () => {
  host.style.width = "300px";
  flushSync(() => root.render(strip("vertical", 9)));
  flushSync(() => root.render(strip("horizontal", 9)));
  await expect.poll(() => host.querySelector(".is-more-end")).not.toBeNull();
});
