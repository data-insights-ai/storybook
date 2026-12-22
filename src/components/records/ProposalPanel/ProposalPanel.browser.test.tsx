import { afterEach, expect, test, vi } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import type { ReactNode } from "react";
import "../../../styles/styles.css";
import { ProposalActions, ProposalAnswer, ProposalIgnored, ProposalPanel, ProposalQuestion } from "./ProposalPanel";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  root = undefined;
  document.body.replaceChildren();
});

function show(ui: ReactNode, width = 480) {
  if (!root) {
    const host = document.body.appendChild(document.createElement("div"));
    host.style.width = `${width}px`;
    root = createRoot(host);
  }
  flushSync(() => root!.render(ui));
}

const one = (selector: string) => document.querySelector<HTMLElement>(selector)!;

test("a question and its actions written in a Fragment make the panel ask", () => {
  show(
    <ProposalPanel label="Proposed action" heading={4}>
      <ProposalAnswer>Entries are queued behind one paused host.</ProposalAnswer>
      <>
        <ProposalQuestion>Resume feed.example.io?</ProposalQuestion>
        <ProposalActions>
          <button type="button">Resume</button>
        </ProposalActions>
      </>
    </ProposalPanel>,
  );
  expect(one("h4").textContent).toBe("Resume feed.example.io?");
  const fold = one(".di-disclosure-heading");
  expect(fold.tagName, "the fold stands under the question").toBe("H5");
  expect(fold.textContent, "without its own words the fold takes the panel's").toBe("Proposed action");
});

test("the same input named twice is listed twice, without a clash of keys", () => {
  const complained = vi.spyOn(console, "error").mockImplementation(() => {});
  const items = ["Unsealed drafts", "Unsealed drafts", "Old entries"];
  const ui = (shown: string[]) => (
    <ProposalPanel label="Why this was proposed">
      <ProposalIgnored summary="Not considered" items={shown} />
    </ProposalPanel>
  );
  show(ui(items));
  show(ui(items.slice(1)));
  expect([...document.querySelectorAll("li")].map((item) => item.textContent)).toEqual(items.slice(1));
  expect(complained).not.toHaveBeenCalled();
  complained.mockRestore();
});
