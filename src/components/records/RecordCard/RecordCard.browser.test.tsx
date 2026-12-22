import { afterEach, expect, test } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import type { ReactNode } from "react";
import { userEvent } from "vitest/browser";
import "../../../styles/styles.css";
import { TechnicalDetails } from "../TechnicalDetails";
import {
  RecordActions,
  RecordBadge,
  RecordBody,
  RecordCard,
  RecordDetail,
  RecordInsight,
  RecordStatus,
} from "./RecordCard";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  root = undefined;
  document.body.replaceChildren();
});

function show(ui: ReactNode, width = 380) {
  if (!root) {
    const host = document.body.appendChild(document.createElement("div"));
    host.style.width = `${width}px`;
    root = createRoot(host);
  }
  flushSync(() => root!.render(ui));
}

const one = (selector: string) => document.querySelector<HTMLElement>(selector)!;

const details = (
  <TechnicalDetails
    id="record-ids"
    title="Identifiers"
    toggleLabel="Show identifiers"
    copyLabel={(label) => `Copy ${label}`}
    copiedLabel="Copied"
    values={[{ key: "id", label: "Id", value: "a4f9c21e" }]}
  />
);

test("a badge and a status that come or go leave every other part mounted, focus and state with it", async () => {
  const record = (marked: boolean) => (
    <RecordCard title="feed.example.io" layout="row" render={<button type="button" />}>
      {marked ? <RecordBadge>new</RecordBadge> : null}
      {marked ? <RecordStatus>paused</RecordStatus> : null}
      <RecordActions>
        <button type="button" id="pause">
          Pause
        </button>
      </RecordActions>
      <RecordBody>{details}</RecordBody>
    </RecordCard>
  );
  show(record(true));
  await userEvent.click(one(".di-disclosure-toggle"));
  for (const selector of ["button.di-record-link", "#pause", ".di-disclosure-toggle"]) {
    show(record(true));
    const held = one(selector);
    held.focus();
    show(record(false));
    expect(document.activeElement, selector).toBe(held);
    show(record(true));
    expect(document.activeElement, selector).toBe(held);
  }
  expect(one(".di-disclosure-toggle").getAttribute("aria-expanded")).toBe("true");
});

test("slots written in a Fragment stand in the head", () => {
  show(
    <RecordCard title="feed.example.io">
      <>
        <RecordStatus>paused</RecordStatus>
        <RecordActions>
          <button type="button">Resume</button>
        </RecordActions>
      </>
    </RecordCard>,
  );
  expect(one(".di-record-end > .di-record-status")).not.toBeNull();
  expect(one(".di-record-end > .di-record-actions")).not.toBeNull();
});

test("an insight whose actions are not drawn has no row for them", () => {
  show(
    <RecordCard title="feed.example.io">
      <RecordInsight body="Resuming it clears the backlog.">
        {null}
        {false}
      </RecordInsight>
    </RecordCard>,
  );
  expect(one(".di-record-insight-actions")).toBeNull();
});

test("in a linked record the body's controls keep their press, and the rest of it opens the record", () => {
  show(
    <RecordCard title="feed.example.io" href="#feed">
      <RecordBody>{details}</RecordBody>
    </RecordCard>,
  );
  const at = (element: HTMLElement) => {
    const box = element.getBoundingClientRect();
    return document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
  };
  expect(at(one(".di-disclosure-toggle"))?.closest("button, a")).toBe(one(".di-disclosure-toggle"));
  expect(at(one(".di-disclosure-lead"))?.closest("button, a")).toBe(one("a.di-record-link"));
});

test("a detail with a value set into it breaks between its items, as a string does", () => {
  const editions = 4;
  show(
    <RecordCard title="Weekly digest">
      <RecordDetail>{editions} editions · latest week 24</RecordDetail>
    </RecordCard>,
  );
  expect([...document.querySelectorAll(".di-meta-line-item")].map((item) => item.textContent)).toEqual([
    "4 editions",
    "latest week 24",
  ]);
});
