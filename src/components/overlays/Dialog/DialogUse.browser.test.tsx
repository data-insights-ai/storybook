import { afterEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { useState, type ReactNode } from "react";
import "../../../styles/styles.css";
import { Toolbar, ToolbarSelection, ToolbarStatus } from "../../actions/Toolbar";
import { Page } from "../../layout/page/Page";
import { DataTable, TableBody, TableCell, TableColumn, TableHead, TableRow } from "../../tables/DataTable";
import { ConfirmDialog } from "../ConfirmDialog";
import { Dialog } from "./Dialog";

let root: Root | undefined;

afterEach(async () => {
  root?.unmount();
  root = undefined;
  document.body.replaceChildren();
  await page.viewport(1280, 800);
});

const draw = (node: ReactNode) => {
  if (!root) {
    const host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
  }
  flushSync(() => root!.render(node));
};
const modal = () => document.querySelector<HTMLDialogElement>("dialog.di-dialog")!;
const button = (name: string) => page.getByRole("button", { name, exact: true });
const press = (target: Element, type: string) =>
  target.dispatchEvent(new (type === "click" ? MouseEvent : PointerEvent)(type, { bubbles: true, cancelable: true }));
const settled = () => new Promise((done) => setTimeout(done, 60));

test("only a press that began on the scrim closes, not text selected out over it", () => {
  const onClose = vi.fn();
  draw(
    <Dialog open title="Record" onClose={onClose}>
      <input aria-label="Name" />
    </Dialog>,
  );
  press(document.querySelector("dialog input")!, "pointerdown");
  press(modal(), "click");
  expect(onClose).not.toHaveBeenCalled();
  press(modal(), "pointerdown");
  press(modal(), "click");
  expect(onClose).toHaveBeenCalledOnce();
});

test("a click in a dialog written in a row does not press the row", async () => {
  const onSelect = vi.fn();
  draw(
    <table>
      <tbody>
        <tr onClick={onSelect}>
          <td>
            <Dialog open placement="center" title="Delete it?" onClose={() => {}}>
              <p>It cannot be undone.</p>
            </Dialog>
          </td>
        </tr>
      </tbody>
    </table>,
  );
  await userEvent.click(page.getByText("It cannot be undone."));
  expect(onSelect).not.toHaveBeenCalled();
});

test("a dialog whose caller declines to close is there again after the browser closed it", async () => {
  const onClose = vi.fn();
  draw(
    <Dialog open title="Record" onClose={onClose}>
      <p>Body</p>
    </Dialog>,
  );
  modal().close();
  await expect.poll(() => onClose.mock.calls.length).toBe(1);
  await expect.poll(() => modal().open).toBe(true);
});

test("while the action runs, Escape and the browser's Back leave the question open", async () => {
  const onClose = vi.fn();
  draw(
    <ConfirmDialog
      open
      busy
      title="Delete it?"
      body="It cannot be undone."
      confirmLabel="Delete"
      cancelLabel="Cancel"
      onConfirm={() => {}}
      onClose={onClose}
    />,
  );
  modal().focus();
  await userEvent.keyboard("{Escape}");
  modal().close();
  await settled();
  expect(modal().open).toBe(true);
  expect(onClose).not.toHaveBeenCalled();
});

function TwoOpeners() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>By key</button>
      {/* As in Safari, where a click focuses no button. */}
      <button onMouseDown={(event) => event.preventDefault()} onClick={() => setOpen(true)}>
        By mouse
      </button>
      <Dialog open={open} title="Record" closeLabel="Close" onClose={() => setOpen(false)}>
        <p>Body</p>
      </Dialog>
    </>
  );
}

test("the focus returns to the control pressed, also where a click does not focus it", async () => {
  draw(<TwoOpeners />);
  (button("By key").element() as HTMLElement).focus();
  await userEvent.keyboard("{Enter}");
  await userEvent.click(button("Close"));
  await expect.element(button("By key")).toHaveFocus();
  (document.activeElement as HTMLElement).blur();
  await userEvent.click(button("By mouse"));
  await userEvent.click(button("Close"));
  await expect.element(button("By mouse")).toHaveFocus();
});

test("a dialog removed long after it closed leaves the focus alone", async () => {
  const both = (dialog: boolean, open: boolean) => (
    <>
      <button>Opener</button>
      {dialog ? <Dialog open={open} title="Record" onClose={() => {}} children={<p>Body</p>} /> : null}
    </>
  );
  draw(both(true, false));
  (button("Opener").element() as HTMLElement).focus();
  draw(both(true, true));
  await expect.poll(() => modal().open).toBe(true);
  draw(both(true, false));
  await expect.element(button("Opener")).toHaveFocus();
  (document.activeElement as HTMLElement).blur();
  draw(both(false, false));
  await settled();
  expect(document.activeElement).toBe(document.body);
});

test("in the centre it stands in the part an on-screen keyboard leaves", async () => {
  await page.viewport(390, 800);
  draw(
    <Dialog open placement="center" title="Delete it?" onClose={() => {}}>
      <p style={{ height: 240 }}>It cannot be undone.</p>
    </Dialog>,
  );
  await expect.poll(() => modal().getAnimations().length).toBe(0);
  const root = document.documentElement;
  for (const [top, height] of [
    [0, 460],
    [120, 460],
  ]) {
    root.style.setProperty("--di-visible-top", `${top}px`);
    root.style.setProperty("--di-visible-height", `${height}px`);
    const box = modal().getBoundingClientRect();
    expect(box.height).toBeGreaterThan(240);
    expect(box.top).toBeGreaterThanOrEqual(top);
    expect(box.bottom).toBeLessThanOrEqual(top + height);
    expect(Math.abs(box.top - top - (top + height - box.bottom))).toBeLessThanOrEqual(1);
  }
});

test("two mapped lists with equal keys keep every entry apart", () => {
  const lists = (ids: string[]) => (
    <Dialog open title="Record" onClose={() => {}}>
      {ids.map((id) => (
        <i key={id}>case {id}</i>
      ))}
      {ids.map((id) => (
        <b key={id}>person {id}</b>
      ))}
    </Dialog>
  );
  draw(lists(["1", "2"]));
  draw(lists(["2", "1"]));
  expect([...modal().querySelectorAll("i, b")].map((el) => el.textContent)).toEqual([
    "case 2",
    "case 1",
    "person 2",
    "person 1",
  ]);
});

function Sources({ onMenu, onSort, onClear }: { onMenu?: () => void; onSort?: () => void; onClear?: () => void }) {
  const [shown, setShown] = useState<string | null>(null);
  return (
    <Page>
      {onClear ? (
        <Toolbar label="Selection">
          <ToolbarStatus>1 selected</ToolbarStatus>
          <ToolbarSelection clearLabel="Clear" onClear={onClear} />
        </Toolbar>
      ) : null}
      <DataTable caption="Sources" indexed={false}>
        <TableHead>
          <TableColumn sort="ascending" onSort={onSort}>
            Name
          </TableColumn>
          <TableColumn>Actions</TableColumn>
        </TableHead>
        <TableBody>
          {["North", "South"].map((name) => (
            <TableRow key={name}>
              <TableCell>
                <button onClick={() => setShown(name)}>{name}</button>
              </TableCell>
              <TableCell>
                <button aria-haspopup="menu" onClick={onMenu}>
                  More {name}
                </button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </DataTable>
      <Dialog open={shown !== null} title={`Source ${shown}`} onClose={() => setShown(null)}>
        <input aria-label="Host" />
      </Dialog>
    </Page>
  );
}

const docked = () => document.querySelector<HTMLElement>(".di-dialog-docked");

test("docked, only the control that opened it closes it on a second press", async () => {
  await page.viewport(2200, 900);
  const [onMenu, onSort] = [vi.fn(), vi.fn()];
  draw(<Sources onMenu={onMenu} onSort={onSort} />);
  await userEvent.click(button("North"));
  await expect.poll(docked).not.toBeNull();
  for (const name of ["More South", "More South", "More North", "More North"]) await userEvent.click(button(name));
  expect(onMenu).toHaveBeenCalledTimes(4);
  const sort = document.querySelector<HTMLElement>("thead button")!;
  await userEvent.click(sort);
  await userEvent.click(sort);
  expect(onSort).toHaveBeenCalledTimes(2);
  expect(sort.hasAttribute("aria-expanded")).toBe(false);
  // The same control of another row shows that row, and is the toggle from then on.
  await userEvent.click(button("South"));
  expect(docked()!.textContent).toContain("Source South");
  await userEvent.click(button("North"));
  expect(docked()!.textContent).toContain("Source North");
  await userEvent.click(button("North"));
  expect(docked()).toBeNull();
});

test("what is typed stays when the page crosses the width its dialogs dock at, both ways", async () => {
  for (const [from, to] of [
    [2200, 1300],
    [1300, 2200],
  ]) {
    await page.viewport(from, 900);
    draw(<Sources />);
    await settled();
    await userEvent.click(button("North"));
    await settled();
    await userEvent.fill(page.getByRole("textbox", { name: "Host" }), "10.20.4.11");
    await page.viewport(to, 900);
    await settled();
    const field = page.getByRole("textbox", { name: "Host" });
    await expect.element(field).toHaveValue("10.20.4.11");
    const box = field.element().getBoundingClientRect();
    expect(box.top).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(to);
    expect(box.bottom).toBeLessThanOrEqual(900);
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => docked() ?? document.querySelector("dialog[open]")).toBeNull();
  }
});

test("Escape on the page closes a docked dialog before it clears the selection", async () => {
  await page.viewport(2200, 900);
  const onClear = vi.fn();
  draw(<Sources onClear={onClear} />);
  await userEvent.click(button("North"));
  await expect.poll(docked).not.toBeNull();
  (document.activeElement as HTMLElement).blur();
  await userEvent.keyboard("{Escape}");
  await expect.poll(docked).toBeNull();
  expect(onClear).not.toHaveBeenCalled();
  await userEvent.keyboard("{Escape}");
  expect(onClear).toHaveBeenCalledOnce();
});

test("a dialog fades out with what it showed, out of reach, and is empty after", async () => {
  const at = (open: boolean, body: string) => (
    <Dialog open={open} title="Record" closeLabel="Close" onClose={() => {}}>
      <p>{body}</p>
    </Dialog>
  );
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() => root!.render(at(true, "Nora Feld")));
  await Promise.all(
    modal()
      .getAnimations()
      .map((animation) => animation.finished),
  );
  flushSync(() => root!.render(at(false, "Nobody")));
  expect(modal().textContent).toContain("Nora Feld");
  expect(modal().inert).toBe(true);
  await expect.poll(() => modal().textContent).toBe("");
});
