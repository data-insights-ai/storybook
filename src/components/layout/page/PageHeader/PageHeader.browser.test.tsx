import { afterEach, expect, test } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "../../../../styles/styles.css";
import { PageHeader, PageHeaderMeta, PageHeaderTitle } from "./PageHeader";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

function items(meta: React.ReactNode) {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <PageHeader>
        <PageHeaderTitle>Hosts</PageHeaderTitle>
        {meta}
      </PageHeader>,
    ),
  );
  return Array.from(host.querySelectorAll('[role="listitem"]'), (item) => item.textContent);
}

test("a sentence with values in it is split only at its separators", () => {
  const date = "12 Oct";
  const count = 14;
  expect(
    items(
      <PageHeaderMeta>
        As of {date} · {count} sources
      </PageHeaderMeta>,
    ),
  ).toEqual(["As of 12 Oct", "14 sources"]);
});

test("an array of words keeps one item per word", () => {
  expect(items(<PageHeaderMeta>{["8 entries", "updates live"]}</PageHeaderMeta>)).toEqual([
    "8 entries",
    "updates live",
  ]);
});

test("a title of several lines leaves the meta its words", () => {
  const host = document.createElement("div");
  host.style.width = "1077px";
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <PageHeader>
        <PageHeaderTitle>
          Gate Balancer, Example Portal, Example HTTP Server and others: twelve flaws, remote code execution among them
        </PageHeaderTitle>
        <PageHeaderMeta>Published 22 Dec 2026 · Signals checked 22 Dec 2026, 20:26</PageHeaderMeta>
      </PageHeader>,
    ),
  );
  expect(host.querySelector(".di-page-meta")!.getBoundingClientRect().height).toBeLessThan(80);
});
