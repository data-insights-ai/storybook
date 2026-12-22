import { afterEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { useState } from "react";
import "../../../../styles/styles.css";
import { Button } from "../../../actions/Button";
import { Menu, MenuItem } from "../../../actions/Menu";
import { ComboBox } from "../../../forms/select/ComboBox";
import { Dialog } from "../../../overlays/Dialog";
import { DetailSection, DetailSectionForm } from "./DetailSection";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

function render(node: React.ReactNode) {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() => root!.render(node));
}

function Section({ onCancel, onSubmit = () => {} }: { onCancel: () => void; onSubmit?: () => void }) {
  const [menu, setMenu] = useState(false);
  const [owner, setOwner] = useState("");
  return (
    <DetailSection title="Name" editLabel="Edit" editing onEdit={() => {}}>
      <DetailSectionForm saveLabel="Save" cancelLabel="Cancel" onCancel={onCancel} onSubmit={onSubmit}>
        <input aria-label="Name" />
        <ComboBox
          id="owner"
          label="Owner"
          value={owner}
          onValueChange={setOwner}
          suggestions={[{ value: "nora", label: "Nora Feld" }]}
          toggleLabel="Open"
        />
        <Menu
          open={menu}
          onOpenChange={setMenu}
          label="More"
          trigger={(props) => (
            <Button {...props} type="button">
              More
            </Button>
          )}
        >
          <MenuItem onSelect={() => setMenu(false)}>Reset</MenuItem>
        </Menu>
      </DetailSectionForm>
    </DetailSection>
  );
}

const field = (name: string) => document.querySelector<HTMLInputElement>(`[aria-label="${name}"]`)!;
const button = (name: string) =>
  Array.from(document.querySelectorAll("button")).find((b) => b.textContent?.trim() === name)!;

test("Escape in the form cancels the edit and leaves the dialog around it open", async () => {
  const seen: string[] = [];
  render(
    <Dialog open onClose={() => seen.push("close")} title="Device" closeLabel="Close" placement="side">
      <Section onCancel={() => seen.push("cancel")} />
    </Dialog>,
  );
  field("Name").focus();
  await userEvent.keyboard("{Escape}");
  await new Promise((done) => setTimeout(done, 100));
  expect(seen).toEqual(["cancel"]);
});

test("Escape that closes a menu or a list in the form does not cancel the edit", async () => {
  let cancelled = 0;
  render(<Section onCancel={() => cancelled++} />);
  await userEvent.click(button("More"));
  await expect.poll(() => document.querySelector('[role="menu"]')).not.toBeNull();
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => document.querySelector('[role="menu"]')).toBeNull();
  expect(cancelled).toBe(0);

  document.querySelector<HTMLElement>('[role="combobox"]')!.focus();
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(() => document.querySelector('[role="listbox"]')).not.toBeNull();
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => document.querySelector('[role="listbox"]')).toBeNull();
  expect(cancelled).toBe(0);
  await userEvent.keyboard("{Escape}");
  expect(cancelled).toBe(1);
});

test("Escape that ends a composition does not cancel the edit", () => {
  let cancelled = 0;
  render(<Section onCancel={() => cancelled++} />);
  field("Name").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, isComposing: true }));
  expect(cancelled).toBe(0);
});

function Saved({ editing }: { editing: boolean }) {
  return (
    <>
      <DetailSection title="Name" editLabel="Edit" editing={editing} onEdit={() => {}}>
        <p>Nora Feld</p>
        {editing ? (
          <DetailSectionForm saveLabel="Save" cancelLabel="Cancel" onCancel={() => {}} onSubmit={() => {}}>
            <input aria-label="Name" />
          </DetailSectionForm>
        ) : null}
      </DetailSection>
      <input aria-label="Elsewhere" />
    </>
  );
}

test("a form rendered only while editing still has its Edit button", () => {
  render(<Saved editing={false} />);
  expect(button("Edit")).toBeDefined();
});

test("a save that ends once the reader has moved on leaves the focus there", () => {
  render(<Saved editing />);
  field("Elsewhere").focus();
  flushSync(() => root!.render(<Saved editing={false} />));
  expect(document.activeElement).toBe(field("Elsewhere"));
});

test("a save that ends in the form brings the focus back to Edit", () => {
  render(<Saved editing />);
  field("Name").focus();
  flushSync(() => root!.render(<Saved editing={false} />));
  expect(document.activeElement).toBe(button("Edit"));
});
