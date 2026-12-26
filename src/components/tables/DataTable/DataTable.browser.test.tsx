import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { createPortal, flushSync } from "react-dom";
import { useState } from "react";
import "../../../styles/styles.css";
import { Menu } from "../../actions/Menu";
import { Toolbar } from "../../actions/Toolbar";
import { Checkbox } from "../../forms/choice/Checkbox";
import { StatusPill } from "../../status/StatusPill";
import { Tag, TagList } from "../../status/Tag";
import {
  CellIcon,
  CellBadge,
  CellLead,
  CellSecondary,
  CellStack,
  DataTable,
  TableBody,
  TableCell,
  TableColumn,
  TableGroupRow,
  TableHead,
  TableIndex,
  TableRow,
  TableSelectCell,
  TableSelectColumn,
} from "./DataTable";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

function renderRegister(width = "800px") {
  const host = document.createElement("div");
  host.style.width = width;
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <DataTable caption="Records" indexed={false}>
        <TableHead>
          <TableColumn>Record</TableColumn>
          <TableColumn width="fill">Title</TableColumn>
          <TableColumn>Actions</TableColumn>
        </TableHead>
        <TableBody>
          {["A-1", "A-2", "A-3"].map((id) => (
            <TableRow key={id} onSelect={() => {}}>
              <TableCell>
                <a href={`#${id}`}>{id}</a>
              </TableCell>
              <TableCell>Title of {id}</TableCell>
              <TableCell>
                <button type="button">Menu {id}</button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </DataTable>,
    ),
  );
  return host;
}

const link = (name: string) => document.querySelector<HTMLElement>(`a[href="#${name}"]`)!;

test("the arrows move between rows in the same column, Home and End to the ends", async () => {
  renderRegister();
  link("A-1").focus();
  await userEvent.keyboard("{ArrowDown}");
  expect(document.activeElement).toBe(link("A-2"));
  await userEvent.keyboard("{End}");
  expect(document.activeElement).toBe(link("A-3"));
  await userEvent.keyboard("{Home}");
  expect(document.activeElement).toBe(link("A-1"));
  await userEvent.keyboard("{ArrowUp}");
  expect(document.activeElement).toBe(link("A-1"));
  await userEvent.tab();
  await userEvent.keyboard("{ArrowDown}");
  expect(document.activeElement?.textContent).toBe("Menu A-2");
});

test("a frame that fits is no tab stop; one that scrolls is", () => {
  renderRegister();
  expect(document.querySelector(".di-table-scroll")!.hasAttribute("tabindex")).toBe(false);
});

test("a grid one pixel wider than its frame scrolls too, so it is a tab stop", () => {
  const frameAt = (width: number) => {
    root?.unmount();
    document.body.replaceChildren();
    const host = mount(
      <DataTable caption="Hosts">
        <TableBody>
          <TableRow>
            <TableCell>
              <div style={{ width: 400 }}>srv-01</div>
            </TableCell>
          </TableRow>
        </TableBody>
      </DataTable>,
      `${width}px`,
    );
    return host.querySelector<HTMLElement>(".di-table-scroll")!;
  };
  const wide = frameAt(300).querySelector("table")!.getBoundingClientRect().width;
  expect(frameAt(wide - 1).tabIndex).toBe(0);
  expect(frameAt(wide).tabIndex).toBe(-1);
});

test("the head names each column in the interface label, at a row's height and a cell's inset", () => {
  renderRegister();
  const th = document.querySelector("th:not(.di-table-index)")!;
  const td = document.querySelector("tbody td:not(.di-table-index)")!;
  const head = getComputedStyle(th);
  const cell = getComputedStyle(td);
  expect(head.fontFamily).toContain("IBM Plex Sans");
  expect(head.textTransform).toBe("none");
  expect(head.fontWeight).toBe("500");
  expect(head.paddingInlineStart).toBe(cell.paddingInlineStart);
  expect(head.paddingInlineEnd).toBe(cell.paddingInlineEnd);
  const textBlock = parseFloat(cell.lineHeight) + parseFloat(cell.paddingTop) + parseFloat(cell.paddingBottom);
  expect(th.getBoundingClientRect().height).toBeGreaterThanOrEqual(textBlock - 0.5);
});

test("beside a filling column every other cell keeps its line, while the filling column's prose wraps", () => {
  renderRegister("360px");
  const [record, title] = Array.from(document.querySelectorAll("tbody tr:first-child td"));
  expect(getComputedStyle(record).whiteSpace).toBe("nowrap");
  expect(getComputedStyle(title).whiteSpace).toBe("normal");
  expect(title.classList.contains("is-fill")).toBe(true);
});

test("a row header reads like the cells of its row, and a stacked one heads its card unlabelled", () => {
  const host = document.createElement("div");
  host.style.width = "360px";
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <DataTable caption="Collections" indexed={false} narrow="stack">
        <TableHead>
          <TableColumn rowHeader={true}>Collection</TableColumn>
          <TableColumn align="end">Records</TableColumn>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell>Federal statutes</TableCell>
            <TableCell align="end" label="Records">
              12
            </TableCell>
          </TableRow>
        </TableBody>
      </DataTable>,
    ),
  );
  const name = document.querySelector<HTMLTableCellElement>("tbody th")!;
  const value = document.querySelector<HTMLElement>("tbody td")!;
  expect(name.scope).toBe("row");
  expect(name.getAttribute("role")).toBe("rowheader");
  const head = getComputedStyle(name);
  const cell = getComputedStyle(value);
  expect(head.fontWeight).toBe(cell.fontWeight);
  expect(head.textAlign).toBe("start");
  expect(head.paddingInlineStart).toBe(cell.paddingInlineStart);
  expect(head.borderBottomStyle).toBe(cell.borderBottomStyle);
  expect(getComputedStyle(name, "::before").content).toBe("none");
});

test("a stacked row names its cells with the same label as the head", () => {
  const host = document.createElement("div");
  host.style.width = "360px";
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <DataTable caption="Events" indexed={false} narrow="stack">
        <TableHead>
          <TableColumn>Event</TableColumn>
          <TableColumn>Seen</TableColumn>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell>Published</TableCell>
            <TableCell label="Seen">today</TableCell>
          </TableRow>
        </TableBody>
      </DataTable>,
    ),
  );
  const label = getComputedStyle(document.querySelector("td.is-labelled")!, "::before");
  expect(label.content).toContain("Seen");
  expect(label.textTransform).toBe("none");
  expect(label.fontFamily).toContain("IBM Plex Sans");
});

test.each([
  ["on a wide grid", "800px"],
  ["stacked", "360px"],
])("only a row a click does something on changes its fill under the pointer, %s", async (_, width) => {
  const host = document.createElement("div");
  host.style.width = width;
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <DataTable caption="Records" indexed={false} narrow="stack">
        <TableHead>
          <TableColumn>Record</TableColumn>
        </TableHead>
        <TableBody>
          <TableRow onSelect={() => {}}>
            <TableCell>Opens a pane</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>Only reads</TableCell>
          </TableRow>
          <TableRow active onSelect={() => {}}>
            <TableCell>Its pane is open</TableCell>
          </TableRow>
        </TableBody>
      </DataTable>,
    ),
  );
  const [selectable, plain, current] = Array.from(document.querySelectorAll("tbody td"));
  const fillUnderPointer = async (cell: Element) => {
    // On a grid the cells carry the row's fill, stacked the row itself does.
    const fill = () => [cell, cell.parentElement!].map((el) => getComputedStyle(el).backgroundColor).join();
    const before = fill();
    await userEvent.hover(cell);
    return { before, after: fill() };
  };

  const onSelectable = await fillUnderPointer(selectable);
  expect(onSelectable.after).not.toBe(onSelectable.before);
  const onPlain = await fillUnderPointer(plain);
  expect(onPlain.after).toBe(onPlain.before);
  const onCurrent = await fillUnderPointer(current);
  expect(onCurrent.after).toBe(onCurrent.before);
});

test.each([
  ["a name on one line", "ws-01.example.com", "480px"],
  ["a name that wraps", "workstation-finance-014-with-a-long-name.corp.example.com", "320px"],
  ["a name beside a pill that takes the next line", "ws-fin-014.corp.example.com", "340px"],
])("a stacked row's first line centres its box, icon, name and action on one middle: %s", (_, name, width) => {
  const host = document.createElement("div");
  host.style.width = width;
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <DataTable caption="Assets" indexed={false} narrow="stack">
        <TableHead>
          <TableColumn>
            <span className="di-sr">Select</span>
          </TableColumn>
          <TableColumn pinned>Name</TableColumn>
          <TableColumn>Seen</TableColumn>
          <TableColumn align="end">Actions</TableColumn>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell>
              <Checkbox id="select-asset" label={`Select ${name}`} hideLabel />
            </TableCell>
            <TableCell pinned>
              <CellLead>
                <CellIcon>
                  <svg aria-hidden />
                </CellIcon>
                <a href="#asset">{name}</a>
                <span className="pill">licensed</span>
              </CellLead>
            </TableCell>
            <TableCell label="Seen">today</TableCell>
            <TableCell align="end">
              <button type="button" className="action">
                More
              </button>
            </TableCell>
          </TableRow>
        </TableBody>
      </DataTable>,
    ),
  );
  const middle = (rect: DOMRect) => rect.top + rect.height / 2;
  const box = document.querySelector(".di-choice-box")!.getBoundingClientRect();
  const icon = document.querySelector(".di-cell-icon")!.getBoundingClientRect();
  const action = document.querySelector(".action")!.getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(document.querySelector(".di-cell-lead a")!);
  const firstLine = range.getClientRects()[0];

  expect(Math.abs(middle(box) - middle(icon))).toBeLessThanOrEqual(1);
  expect(Math.abs(middle(firstLine) - middle(icon))).toBeLessThanOrEqual(1);
  expect(Math.abs(middle(action) - middle(icon))).toBeLessThanOrEqual(1);

  const text = range.getBoundingClientRect();
  const pill = document.querySelector(".pill")!.getBoundingClientRect();
  expect(text.left).toBeGreaterThanOrEqual(icon.right);
  expect(document.querySelector(".di-table-scroll")!.scrollWidth).toBeLessThanOrEqual(
    document.querySelector(".di-table-scroll")!.clientWidth,
  );
  if (pill.top >= firstLine.bottom) {
    expect(Math.abs(pill.left - text.left)).toBeLessThanOrEqual(1);
  }
});

const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));

function renderLongStatus(host: HTMLElement) {
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <DataTable caption="Sites" indexed={false} narrow="stack">
        <TableHead>
          <TableColumn width="fill">Name</TableColumn>
          <TableColumn>Status</TableColumn>
          <TableColumn>Owner</TableColumn>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell>Vienna</TableCell>
            <TableCell label="Status">
              <StatusPill tone="danger">
                A status long enough to hold the grid wider than a phone, sharing its line with a detail that also wants
                to stay on it
              </StatusPill>
            </TableCell>
            <TableCell label="Owner">{null}</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>averyveryveryveryveryveryveryveryveryveryverylongidentifierwithoutabreak.example.com</TableCell>
            <TableCell label="Status">Fine</TableCell>
            <TableCell label="Owner">Nora Feld</TableCell>
          </TableRow>
        </TableBody>
      </DataTable>,
    ),
  );
}

test("a stacked row stays inside its frame after a wide grid narrowed, as when a phone turns", async () => {
  const host = document.createElement("div");
  host.style.width = "700px";
  document.body.append(host);
  renderLongStatus(host);
  await frames();
  const wrap = document.querySelector(".di-table-wrap")!;
  expect(wrap.classList.contains("is-overflowing")).toBe(true);

  host.style.width = "360px";
  await frames();
  await frames();
  const frame = document.querySelector(".di-table-scroll")!;
  expect(wrap.classList.contains("is-overflowing")).toBe(false);
  expect(frame.scrollWidth).toBeLessThanOrEqual(frame.clientWidth);
});

test("a stacked table loaded on a phone breaks a long pill and identifier inside the card", async () => {
  const host = document.createElement("div");
  host.style.width = "320px";
  document.body.append(host);
  renderLongStatus(host);
  await frames();
  const wrap = document.querySelector(".di-table-wrap")!;
  const frame = document.querySelector(".di-table-scroll")!;
  expect(wrap.classList.contains("is-overflowing")).toBe(false);
  expect(frame.scrollWidth).toBeLessThanOrEqual(frame.clientWidth);
  const pill = document.querySelector(".di-badge")!.getBoundingClientRect();
  expect(pill.right).toBeLessThanOrEqual(frame.getBoundingClientRect().right);
});

test("a stacked pill beside words keeps its width, and the words take the next line", () => {
  const host = document.createElement("div");
  host.style.width = "320px";
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <DataTable caption="Sites" indexed={false} narrow="stack">
        <TableHead>
          <TableColumn pinned>Name</TableColumn>
          <TableColumn>Status</TableColumn>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell pinned>Vienna</TableCell>
            <TableCell label="Status">
              <CellLead>
                <StatusPill tone="danger">needs attention</StatusPill>
                <span>3 sources failing, 1 notification channel failing, 1 export target failing</span>
              </CellLead>
            </TableCell>
          </TableRow>
        </TableBody>
      </DataTable>,
    ),
  );
  const pill = document.querySelector<HTMLElement>(".di-badge")!;
  const words = document.querySelector<HTMLElement>(".di-cell-lead > span:not(.di-badge)")!;
  expect(pill.getBoundingClientRect().height).toBeLessThan(30);
  expect(words.getBoundingClientRect().top).toBeGreaterThanOrEqual(pill.getBoundingClientRect().bottom);
});

test("a tag beside a name in a measured grid takes the next line instead of narrowing letter by letter", async () => {
  const host = document.createElement("div");
  host.style.width = "420px";
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <DataTable caption="Sources" indexed={false} layout="measured">
        <TableHead>
          <TableColumn pinned>Name</TableColumn>
          <TableColumn width="fill">Status</TableColumn>
          <TableColumn>Through</TableColumn>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell pinned>
              <CellLead>
                <CellIcon>
                  <svg aria-hidden />
                </CellIcon>
                <a href="#source">Branch office export, 19–21 Aug</a>
                <Tag detail="silent">Linz branch</Tag>
              </CellLead>
            </TableCell>
            <TableCell>Collecting</TableCell>
            <TableCell>an hour ago, or a little more than that</TableCell>
          </TableRow>
        </TableBody>
      </DataTable>,
    ),
  );
  await frames();
  await frames();
  const tag = document.querySelector<HTMLElement>(".di-tag")!;
  expect(tag.getBoundingClientRect().height).toBeLessThan(40);
  expect(tag.getBoundingClientRect().width).toBeGreaterThan(80);
  expect(tag.getBoundingClientRect().right).toBeLessThanOrEqual(tag.closest("td")!.getBoundingClientRect().right);
  const name = document.querySelector(".di-cell-lead a")!.getBoundingClientRect();
  expect(name.height).toBeLessThan(30);
  if (tag.getBoundingClientRect().top >= name.bottom) {
    expect(Math.abs(tag.getBoundingClientRect().left - name.left)).toBeLessThanOrEqual(1);
  }
});

test("a stacked card's compact tags wrap their name and scope inside the frame instead of cutting them", async () => {
  const host = document.createElement("div");
  host.style.width = "320px";
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <DataTable caption="Holders" indexed={false} narrow="stack">
        <TableHead>
          <TableColumn>Subject</TableColumn>
          <TableColumn width="fill">Access</TableColumn>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell>CI pipeline</TableCell>
            <TableCell>
              <TagList max={2} moreLabel={(count) => `${count} more`}>
                <Tag detail="Vienna branch office">Administrador del espacio de trabajo</Tag>
                <Tag detail="Production">Lector</Tag>
              </TagList>
            </TableCell>
          </TableRow>
        </TableBody>
      </DataTable>,
    ),
  );
  await frames();
  await frames();
  const card = document.querySelector("tbody tr")!.getBoundingClientRect();
  for (const part of document.querySelectorAll<HTMLElement>(".di-tag-name, .di-tag-detail")) {
    expect(part.checkVisibility()).toBe(true);
    expect(part.scrollWidth).toBeLessThanOrEqual(part.clientWidth + 1);
    expect(part.getBoundingClientRect().right).toBeLessThanOrEqual(card.right);
  }
});

test("a measured grid that turns out to scroll measures again, so the pill beside a pinned filling name is not cut", async () => {
  const host = document.createElement("div");
  host.style.width = "700px";
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <DataTable caption="Assets" indexed={false} layout="measured">
        <TableHead>
          <TableColumn pinned width="fill">
            Name
          </TableColumn>
          <TableColumn>Workspace</TableColumn>
          <TableColumn>Owner</TableColumn>
          <TableColumn>Last seen</TableColumn>
          <TableColumn>Last recorded by the AI SOC</TableColumn>
        </TableHead>
        <TableBody>
          {["ws-fin-014", "srv-file-02", "lt-vie-211"].map((name) => (
            <TableRow key={name}>
              <TableCell pinned>
                <CellLead>
                  <a href={`#${name}`}>{name}.corp.example.com</a>
                  <StatusPill tone="recorded" dot={false}>
                    licensed
                  </StatusPill>
                </CellLead>
              </TableCell>
              <TableCell>Production</TableCell>
              <TableCell>Facility services (external)</TableCell>
              <TableCell>Nov 2, 2026, 1:35 AM</TableCell>
              <TableCell>Seen again</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </DataTable>,
    ),
  );
  await frames();
  await frames();
  expect(document.querySelector(".di-table-wrap")!.classList).toContain("is-overflowing");
  for (const pill of document.querySelectorAll<HTMLElement>(".di-badge")) {
    expect(pill.getBoundingClientRect().right).toBeLessThanOrEqual(pill.closest("td")!.getBoundingClientRect().right);
  }
});

test("a stacked end cell with lines of its own keeps its height; only actions stand on the first line", async () => {
  const host = document.createElement("div");
  host.style.width = "320px";
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <DataTable caption="Offers" indexed={false} narrow="stack">
        <TableHead>
          <TableColumn width="fill">Offer</TableColumn>
          <TableColumn align="end">Price</TableColumn>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell>
              <CellStack primary="Register retention" secondary="Yearly · 25 seats per unit" />
            </TableCell>
            <TableCell align="end" mono>
              <CellStack
                primary="€9,900.00 per year"
                secondary={["100 × 25 = 2,500 seats", "Total €990,000.00 per year"]}
              />
            </TableCell>
          </TableRow>
        </TableBody>
      </DataTable>,
    ),
  );
  await frames();
  const frame = document.querySelector(".di-table-scroll")!;
  const cell = document.querySelector<HTMLElement>("td.is-end")!;
  expect(cell.scrollHeight).toBeLessThanOrEqual(cell.clientHeight);
  expect(frame.scrollHeight).toBeLessThanOrEqual(frame.clientHeight);
  expect(frame.scrollWidth).toBeLessThanOrEqual(frame.clientWidth);
});

test("a stacked row's compact tag list wraps, so two tags both read whole on a phone", async () => {
  const host = document.createElement("div");
  host.style.width = "358px";
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <DataTable caption="Access" indexed={false} narrow="stack">
        <TableHead>
          <TableColumn>Who</TableColumn>
          <TableColumn width="fill">Access</TableColumn>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell>Nora Feld</TableCell>
            <TableCell>
              <TagList max={2}>
                <Tag detail="Production">Analyst</Tag>
                <Tag detail="Second branch">Incident responder</Tag>
              </TagList>
            </TableCell>
          </TableRow>
        </TableBody>
      </DataTable>,
    ),
  );
  await frames();
  await frames();
  const parts = [...document.querySelectorAll<HTMLElement>(".di-tag-name, .di-tag-detail")];
  expect(parts).toHaveLength(4);
  for (const part of parts) expect(part.scrollWidth).toBeLessThanOrEqual(part.clientWidth);
  const frame = document.querySelector(".di-table-scroll")!;
  expect(frame.scrollWidth).toBeLessThanOrEqual(frame.clientWidth);
});

test("a stacked row leaves out a labelled cell with no value, its label too", () => {
  const host = document.createElement("div");
  host.style.width = "320px";
  document.body.append(host);
  renderLongStatus(host);
  const [empty, filled] = Array.from(document.querySelectorAll<HTMLElement>('td[data-label="Owner"]'));
  expect(getComputedStyle(empty).display).toBe("none");
  expect(getComputedStyle(filled).display).not.toBe("none");
});

test("a long status in a filling column wraps instead of holding the grid wide", async () => {
  const host = document.createElement("div");
  host.style.width = "700px";
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <DataTable caption="Sources" indexed={false}>
        <TableHead>
          <TableColumn pinned>Name</TableColumn>
          <TableColumn width="fill">Status</TableColumn>
          <TableColumn>Through</TableColumn>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell pinned>Branch office export</TableCell>
            <TableCell>
              <StatusPill>
                Analysed · 812,440 records · finished Oct 22, 2026, 11:56 PM and kept for as long as the retention says
                it should be kept
              </StatusPill>
            </TableCell>
            <TableCell>an hour ago</TableCell>
          </TableRow>
        </TableBody>
      </DataTable>,
    ),
  );
  await frames();
  const frame = document.querySelector(".di-table-scroll")!;
  expect(frame.scrollWidth).toBeLessThanOrEqual(frame.clientWidth);
  const pill = document.querySelector<HTMLElement>(".di-badge")!;
  expect(pill.scrollWidth).toBeLessThanOrEqual(pill.clientWidth);
  expect(document.querySelector<HTMLElement>("td.is-pinned")!.getBoundingClientRect().height).toBeGreaterThan(0);
});

test("a row's disclosure is a column the arrows keep", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <DataTable caption="Changes" indexed={false}>
        <TableHead>
          <TableColumn>Record</TableColumn>
          <TableColumn width="fill">Change</TableColumn>
        </TableHead>
        <TableBody>
          {["C-1", "C-2"].map((id) => (
            <TableRow key={id}>
              <TableCell>
                <a href={`#${id}`}>{id}</a>
              </TableCell>
              <TableCell>
                <details>
                  <summary>Change to {id}</summary>
                  <p>Fields</p>
                </details>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </DataTable>,
    ),
  );
  host.querySelector<HTMLElement>("summary")!.focus();
  await userEvent.keyboard("{ArrowDown}");
  expect(document.activeElement?.textContent).toBe("Change to C-2");
});

function renderSpans(width: string, layout: "auto" | "measured") {
  const host = document.createElement("div");
  host.style.width = width;
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <DataTable caption="Hosts" indexed={false} layout={layout}>
        <TableHead>
          <TableColumn>Host</TableColumn>
          <TableColumn width="fill">Role</TableColumn>
          <TableColumn>Seen</TableColumn>
          <TableColumn>Owner</TableColumn>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell>edge-gw-01</TableCell>
            <TableCell>Gateway</TableCell>
            <TableCell>today</TableCell>
            <TableCell>Nora Feld</TableCell>
          </TableRow>
          <TableRow>
            <TableCell colSpan="all">{"Not seen for 30 days or more ".repeat(8)}</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>lab-scanner</TableCell>
            <TableCell colSpan={2}>Scanner, retired</TableCell>
            <TableCell>Nora Feld</TableCell>
          </TableRow>
        </TableBody>
      </DataTable>,
    ),
  );
  return host;
}

for (const layout of ["auto", "measured"] as const) {
  test(`a cell spans the columns it is given, and "all" every column, without widening the grid (${layout})`, () => {
    const host = renderSpans("600px", layout);
    const [first, separator, last] = Array.from(host.querySelectorAll("tbody tr"));
    const across = separator.querySelector("td")!;
    expect(separator.querySelectorAll("td").length).toBe(1);
    expect(Math.abs(across.getBoundingClientRect().width - first.getBoundingClientRect().width)).toBeLessThanOrEqual(1);
    const heads = host.querySelectorAll("thead th");
    const two = last.querySelectorAll("td")[1];
    expect(Math.round(two.getBoundingClientRect().left)).toBe(Math.round(heads[1].getBoundingClientRect().left));
    expect(Math.round(two.getBoundingClientRect().right)).toBe(Math.round(heads[2].getBoundingClientRect().right));
    const frame = host.querySelector(".di-table-scroll")!;
    expect(frame.scrollWidth).toBeLessThanOrEqual(frame.clientWidth + 1);
  });
}

test("a measured grid whose head loses a column measures again, so the filling column keeps its width", async () => {
  const host = document.createElement("div");
  host.style.width = "700px";
  document.body.append(host);
  root = createRoot(host);
  const render = (select: boolean) =>
    flushSync(() =>
      root!.render(
        <DataTable caption="Findings" indexed={false} layout="measured">
          <TableHead>
            {select ? <TableColumn index>Select</TableColumn> : null}
            <TableColumn pinned width="fill">
              Finding
            </TableColumn>
            <TableColumn width="12rem">Host</TableColumn>
            <TableColumn width="12rem">Account</TableColumn>
            <TableColumn width="9rem">State</TableColumn>
          </TableHead>
          <TableBody>
            {["Sign-in from a new country", "Clock drift on a gateway"].map((finding) => (
              <TableRow key={finding}>
                {select ? (
                  <TableCell>
                    <Checkbox id={`select-${finding.length}`} label={`Select ${finding}`} hideLabel />
                  </TableCell>
                ) : null}
                <TableCell pinned>{finding}</TableCell>
                <TableCell>edge-gw-01</TableCell>
                <TableCell>nora.feld</TableCell>
                <TableCell>Open</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </DataTable>,
      ),
    );
  render(true);
  await frames();
  await frames();
  render(false);
  await frames();
  await frames();
  expect(host.querySelectorAll("col").length).toBe(4);
  const finding = host.querySelector("thead th")!;
  expect(finding.textContent).toBe("Finding");
  expect(finding.getBoundingClientRect().width).toBeGreaterThanOrEqual(160);
});

test("a measured grid laid out in a hidden panel measures once the panel shows", async () => {
  const host = document.createElement("div");
  host.style.width = "700px";
  host.hidden = true;
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <DataTable caption="Findings" indexed={false} layout="measured">
        <TableHead>
          <TableColumn pinned width="fill">
            Finding
          </TableColumn>
          <TableColumn width="12rem">Host</TableColumn>
          <TableColumn width="12rem">Account</TableColumn>
          <TableColumn width="9rem">State</TableColumn>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell pinned>Clock drift on a gateway</TableCell>
            <TableCell>edge-gw-01</TableCell>
            <TableCell>nora.feld</TableCell>
            <TableCell>Open</TableCell>
          </TableRow>
        </TableBody>
      </DataTable>,
    ),
  );
  await frames();
  host.hidden = false;
  await frames();
  await frames();
  expect(host.querySelector("thead th")!.getBoundingClientRect().width).toBeGreaterThanOrEqual(160);
});

function mount(node: React.ReactNode, width = "800px") {
  const host = document.querySelector<HTMLElement>("[data-host]") ?? document.createElement("div");
  if (!host.isConnected) {
    host.dataset.host = "";
    host.style.width = width;
    document.body.append(host);
    root = createRoot(host);
  }
  flushSync(() => root!.render(node));
  return host;
}

const wideHeads = ["Owner", "Business unit", "Operating system", "Network"];
const wideCells = wideHeads.map((head) => <TableCell key={head}>{`${head}, written out at some length`}</TableCell>);

test("a filter bar that comes and goes leaves the rows as they are", () => {
  const show = (bar: boolean) =>
    mount(
      <DataTable caption="Hosts" indexed={false}>
        {bar ? <Toolbar label="Selected">2 selected</Toolbar> : null}
        <TableHead>
          <TableColumn>Host</TableColumn>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell>edge-gw-01</TableCell>
          </TableRow>
        </TableBody>
      </DataTable>,
    );
  const row = show(false).querySelector("tbody tr");
  expect(show(true).querySelector("tbody tr")).toBe(row);
});

test("a column left out does not shift the pinned, filling and naming column", async () => {
  const select = false as boolean;
  const host = mount(
    <DataTable caption="Hosts" indexed={false}>
      <TableHead>
        {select && <TableColumn>Select</TableColumn>}
        <TableColumn width="fill" rowHeader>
          Host
        </TableColumn>
        {wideHeads.map((head) => (
          <TableColumn key={head}>{head}</TableColumn>
        ))}
      </TableHead>
      <TableBody>
        <TableRow>
          {select && <TableCell>box</TableCell>}
          <TableCell>edge-gw-01</TableCell>
          {wideCells}
        </TableRow>
      </TableBody>
    </DataTable>,
    "400px",
  );
  await frames();
  const name = host.querySelector("tbody tr")!.children[0];
  expect(host.querySelector("thead th")!.classList).toContain("is-pin-last");
  expect(name.tagName).toBe("TH");
  expect([...name.classList]).toEqual(expect.arrayContaining(["is-pinned", "is-fill"]));
});

test("the cells after a spanning one stand in their own column, and a span past the pinned column is not pinned", async () => {
  const host = mount(
    <DataTable caption="Hosts" indexed={false}>
      <TableHead>
        <TableColumn>Host</TableColumn>
        <TableColumn>Kind</TableColumn>
        <TableColumn width="fill">Role</TableColumn>
        {wideHeads.map((head) => (
          <TableColumn key={head}>{head}</TableColumn>
        ))}
      </TableHead>
      <TableBody>
        <TableRow>
          <TableCell colSpan={2}>Not seen</TableCell>
          <TableCell>Gateway</TableCell>
          {wideCells}
        </TableRow>
        <TableRow>
          <TableCell colSpan="all">{"Not seen for 30 days or more ".repeat(12)}</TableCell>
        </TableRow>
      </TableBody>
    </DataTable>,
    "400px",
  );
  await frames();
  const [two, role] = host.querySelectorAll("tbody td");
  expect(host.querySelector(".di-table-wrap")!.classList).toContain("is-overflowing");
  expect(two.classList).not.toContain("is-pinned");
  expect(role.classList).toContain("is-fill");
  const all = host.querySelector('td[colspan="1000"]')!;
  expect(all.classList).not.toContain("is-pinned");
  expect(getComputedStyle(all).whiteSpace).toBe("normal");
});

test("scrolled sideways, a group's label stays clear of the ordinals and its band has one ground", async () => {
  const host = mount(
    <DataTable caption="Hosts">
      <TableHead>
        <TableColumn index>No.</TableColumn>
        <TableColumn>Host</TableColumn>
        {wideHeads.map((head) => (
          <TableColumn key={head}>{head}</TableColumn>
        ))}
      </TableHead>
      <TableBody>
        <TableGroupRow label="Last 24 hours" />
        <TableRow>
          <TableIndex>01</TableIndex>
          <TableCell>edge-gw-01</TableCell>
          {wideCells}
        </TableRow>
      </TableBody>
    </DataTable>,
    "400px",
  );
  await frames();
  host.querySelector(".di-table-scroll")!.scrollLeft = 200;
  await frames();
  const [index, band] = host.querySelector(".di-table-group")!.children;
  const label = host.querySelector(".di-table-group-label")!;
  expect(label.getBoundingClientRect().left).toBeGreaterThanOrEqual(index.getBoundingClientRect().right);
  expect(getComputedStyle(index).backgroundColor).toBe(getComputedStyle(band).backgroundColor);
});

const rowsOfLinks = Array.from({ length: 30 }, (_, i) => (
  <TableRow key={i}>
    <TableCell>
      <a href={`#row-${i}`}>row-{i}</a>
    </TableCell>
  </TableRow>
));

test("in a frame, the row the arrow keys reach stands clear of the head", async () => {
  const host = mount(
    <DataTable caption="Hosts" indexed={false} maxRows={6}>
      <TableHead>
        <TableColumn>Host</TableColumn>
      </TableHead>
      <TableBody>{rowsOfLinks}</TableBody>
    </DataTable>,
  );
  await frames();
  link("row-15").focus();
  const head = host.querySelector("thead")!.getBoundingClientRect().bottom;
  for (let i = 14; i > 3; i--) {
    await userEvent.keyboard("{ArrowUp}");
    expect(document.activeElement).toBe(link(`row-${i}`));
    expect(link(`row-${i}`).getBoundingClientRect().top).toBeGreaterThanOrEqual(head);
  }
});

test("where only part of the rows is drawn, Home and End are the frame's own", async () => {
  mount(
    <DataTable caption="Hosts" indexed={false} rowCount={900} maxRows={6}>
      <TableHead>
        <TableColumn>Host</TableColumn>
      </TableHead>
      <TableBody>{rowsOfLinks}</TableBody>
    </DataTable>,
  );
  link("row-3").focus();
  await userEvent.keyboard("{End}");
  expect(document.activeElement).toBe(link("row-3"));
});

function Selectable({ onSelect }: { onSelect: () => void }) {
  const [menu, setMenu] = useState(false);
  return (
    <DataTable caption="Hosts" indexed={false}>
      <TableHead>
        <TableColumn>Host</TableColumn>
        <TableColumn>Actions</TableColumn>
      </TableHead>
      <TableBody>
        {["one", "two"].map((name) => (
          <TableRow key={name} onSelect={onSelect}>
            <TableCell>host-{name}</TableCell>
            <TableCell>
              {name === "one" ? (
                <Menu
                  open={menu}
                  onOpenChange={setMenu}
                  label="Actions"
                  trigger={(props) => <button {...props}>Actions</button>}
                >
                  <p id="menu-words">Retire</p>
                </Menu>
              ) : (
                <button type="button">Other</button>
              )}
              {name === "one" ? createPortal(<p id="over">Over the page</p>, document.body) : null}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </DataTable>
  );
}

test("a row is selected by a plain click on it, not from a dialog or a menu of its own, nor by marking its text", async () => {
  let selected = 0;
  const host = mount(<Selectable onSelect={() => selected++} />);
  document.querySelector<HTMLElement>("#over")!.click();
  expect(selected).toBe(0);
  host.querySelector("button")!.click();
  await frames();
  document.querySelector<HTMLElement>("#menu-words")!.click();
  expect(selected).toBe(0);
  const cell = host.querySelector("td")!;
  getSelection()!.selectAllChildren(cell);
  cell.click();
  expect(selected).toBe(0);
  getSelection()!.removeAllRanges();
  cell.click();
  expect(selected).toBe(1);
});

test("Down on a row's menu button opens the menu and leaves the other rows alone", async () => {
  const host = mount(<Selectable onSelect={() => {}} />);
  const [first, other] = host.querySelectorAll("button");
  let reached = 0;
  other.addEventListener("focus", () => reached++);
  first.focus();
  await userEvent.keyboard("{ArrowDown}");
  expect(document.querySelector('[role="menu"]')).not.toBeNull();
  expect(reached).toBe(0);
});

test("the tooltip of a cut value follows the value", async () => {
  const show = (value: string) =>
    mount(
      <DataTable caption="Hosts" indexed={false} layout="measured">
        <TableHead>
          <TableColumn width="6rem">Host</TableColumn>
          <TableColumn width="fill">Role</TableColumn>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell>{value}</TableCell>
            <TableCell>Gateway</TableCell>
          </TableRow>
        </TableBody>
      </DataTable>,
      "300px",
    );
  const cell = show("first value").querySelector("td")!;
  await frames();
  Object.defineProperty(cell, "scrollWidth", { get: () => cell.clientWidth + 50 });
  const enter = () => cell.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
  enter();
  expect(cell.title).toBe("first value");
  show("second value");
  enter();
  expect(cell.title).toBe("second value");
});

test("another column marked pinned is the pinned one at once", async () => {
  const show = (pinned: string) =>
    mount(
      <DataTable caption="Hosts" indexed={false}>
        <TableHead>
          {["Host", ...wideHeads].map((head) => (
            <TableColumn key={head} pinned={head === pinned}>
              {head}
            </TableColumn>
          ))}
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell>edge-gw-01</TableCell>
            {wideCells}
          </TableRow>
        </TableBody>
      </DataTable>,
      "400px",
    );
  const host = show("Host");
  await frames();
  show("Owner");
  await frames();
  expect(host.querySelectorAll("tbody td")[1].classList).toContain("is-pin-last");
});

test("a grid that scrolled sideways fits again once its frame has the room", async () => {
  const host = mount(
    <DataTable caption="Hosts" indexed={false}>
      <TableHead>
        <TableColumn>Host</TableColumn>
        <TableColumn>Role</TableColumn>
      </TableHead>
      <TableBody>
        <TableRow>
          <TableCell>edge-gw-01</TableCell>
          <TableCell>{"keeps the line between the offices ".repeat(5)}</TableCell>
        </TableRow>
      </TableBody>
    </DataTable>,
    "150px",
  );
  await frames();
  expect(host.querySelector(".di-table-wrap")!.classList).toContain("is-overflowing");
  host.style.width = "700px";
  await frames();
  await frames();
  expect(host.querySelector(".di-table-wrap")!.classList).not.toContain("is-overflowing");
});

test("a stacked group row sticks to the frame's top, where no head is shown", async () => {
  const host = mount(
    <DataTable caption="Hosts" indexed={false} narrow="stack" maxRows={4}>
      <TableHead>
        <TableColumn pinned>Host</TableColumn>
      </TableHead>
      <TableBody>
        <TableGroupRow label="Last 24 hours" />
        {rowsOfLinks}
      </TableBody>
    </DataTable>,
    "390px",
  );
  await frames();
  const frame = host.querySelector(".di-table-scroll")!;
  frame.scrollTop = 300;
  await frames();
  const top = host.querySelector(".di-table-group")!.getBoundingClientRect().top;
  expect(Math.abs(top - frame.getBoundingClientRect().top)).toBeLessThanOrEqual(2);
});

test.each(["light", "dark"])(
  "a stacked row carries its tint once and its cells none, so its selection box covers no label (%s)",
  async (theme) => {
    document.documentElement.dataset.theme = theme;
    try {
      const host = mount(
        <DataTable caption="Findings" narrow="stack">
          <TableHead>
            <TableColumn index>Select</TableColumn>
            <TableColumn>Severity</TableColumn>
            <TableColumn>State</TableColumn>
          </TableHead>
          <TableBody>
            {["chosen", "other"].map((id) => (
              <TableRow key={id} active={id === "chosen"} onSelect={() => {}}>
                <TableIndex>
                  <Checkbox id={id} label={`Select ${id}`} hideLabel />
                </TableIndex>
                <TableCell label="Severity">High</TableCell>
                <TableCell>Open {id}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </DataTable>,
        "390px",
      );
      await frames();
      const [chosen, other] = host.querySelectorAll<HTMLElement>("tbody tr");
      const clear = "rgba(0, 0, 0, 0)";
      const fills = (row: HTMLElement) => [...row.children].map((cell) => getComputedStyle(cell).backgroundColor);
      const label = chosen.querySelector<HTMLElement>(".is-labelled")!.getBoundingClientRect();
      expect(
        chosen.querySelector(".di-table-index")!.getBoundingClientRect().right,
        "the box's cell lies on the label",
      ).toBeGreaterThan(label.left);
      expect(fills(chosen)).toEqual([clear, clear, clear]);
      expect(getComputedStyle(chosen).backgroundColor).not.toBe(clear);
      expect(getComputedStyle(chosen).boxShadow).toContain("inset");
      await userEvent.hover(page.getByText("Open other"));
      expect(other.matches(":hover")).toBe(true);
      expect(fills(other)).toEqual([clear, clear, clear]);
      expect(getComputedStyle(other).backgroundColor).not.toBe(clear);
    } finally {
      delete document.documentElement.dataset.theme;
    }
  },
);

const RecordColumns = () => (
  <>
    <TableColumn>Record</TableColumn>
    <TableColumn>Score</TableColumn>
    <TableColumn>State</TableColumn>
  </>
);

const RecordCells = ({ score }: { score: string }) => (
  <>
    <TableCell>A-1</TableCell>
    <TableCell>{score}</TableCell>
    <TableCell>Open</TableCell>
  </>
);

test("beside columns a component of the caller's draws, the filling column still gives a longer value its room, once", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  host.style.width = "700px";
  root = createRoot(host);
  const show = (score: string) =>
    flushSync(() =>
      root!.render(
        <DataTable caption="Records" indexed={false} layout="measured">
          <TableHead>
            <RecordColumns />
            <TableColumn width="fill">What changed</TableColumn>
            <TableColumn align="end">Noticed</TableColumn>
          </TableHead>
          <TableBody>
            <TableRow>
              <RecordCells score={score} />
              <TableCell>
                A sentence that is long enough to wrap onto a second line in the column that fills the grid
              </TableCell>
              <TableCell align="end">yesterday</TableCell>
            </TableRow>
          </TableBody>
        </DataTable>,
      ),
    );
  const frame = () => host.querySelector<HTMLElement>(".di-table-scroll")!;
  const settle = () => new Promise((done) => setTimeout(done, 200));
  show("3.1");
  await settle();
  show("3.1 by the publisher");
  await settle();
  const cell = host.querySelectorAll("td")[1];
  expect(cell.scrollWidth).toBeLessThanOrEqual(cell.clientWidth);
  expect(frame().scrollWidth).toBe(frame().clientWidth);
  let changes = 0;
  const watcher = new MutationObserver((records) => (changes += records.length));
  watcher.observe(host, { attributes: true, childList: true, subtree: true });
  await settle();
  watcher.disconnect();
  expect(changes).toBe(0);
});

test("a measured grid with no room to give settles on scrolling, not on measuring again and again", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  host.style.width = "320px";
  root = createRoot(host);
  const show = (score: string) =>
    flushSync(() =>
      root!.render(
        <DataTable caption="Records" indexed={false} layout="measured">
          <TableHead>
            <TableColumn>Record</TableColumn>
            <TableColumn>Score</TableColumn>
            <TableColumn>Noticed</TableColumn>
          </TableHead>
          <TableBody>
            <TableRow>
              <TableCell>CVE-0000-000001</TableCell>
              <TableCell>{score}</TableCell>
              <TableCell>yesterday</TableCell>
            </TableRow>
          </TableBody>
        </DataTable>,
      ),
    );
  const settle = () => new Promise((done) => setTimeout(done, 200));
  show("3.1");
  await settle();
  show("3.1 by the publisher");
  await settle();
  let changes = 0;
  const watcher = new MutationObserver((records) => (changes += records.length));
  watcher.observe(host, { attributes: true, childList: true, subtree: true });
  await settle();
  watcher.disconnect();
  expect(changes).toBe(0);
});

const KEYS = ["r1", "r2", "r3", "r4", "r5"];

function Selecting({ onOpen = () => {}, narrow }: { onOpen?: () => void; narrow?: "stack" }) {
  const [selected, setSelected] = useState(() => new Set<string>());
  const isDisabled = (key: string) => key === "r3";
  return (
    <DataTable
      caption="Records"
      indexed={false}
      narrow={narrow}
      selection={{ keys: KEYS, selected, onChange: setSelected, isDisabled }}
    >
      {selected.size > 0 ? (
        <Toolbar label="Selected">
          <button type="button" onClick={() => setSelected(new Set())}>
            Clear
          </button>
        </Toolbar>
      ) : null}
      <TableHead>
        <TableSelectColumn label="Select every record" />
        <TableColumn>Record</TableColumn>
      </TableHead>
      <TableBody>
        <TableGroupRow label="Today" />
        {KEYS.map((key) => (
          <TableRow key={key} onSelect={onOpen}>
            <TableSelectCell rowKey={key} label={`Select ${key}`} />
            <TableCell>
              <a href={`#${key}`}>{key}</a>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </DataTable>
  );
}

const box = (name: string) => page.getByRole("checkbox", { name }).element() as HTMLInputElement;
const chosen = () => KEYS.filter((key) => box(`Select ${key}`).checked);

test("the head's box says all, some or none, and passes over a row that cannot be chosen", async () => {
  mount(<Selecting />);
  const every = box("Select every record");
  await userEvent.click(box("Select r1"));
  expect([every.checked, every.indeterminate]).toEqual([false, true]);
  await userEvent.click(every);
  expect(chosen()).toEqual(["r1", "r2", "r4", "r5"]);
  expect([every.checked, every.indeterminate]).toEqual([true, false]);
  await userEvent.click(every);
  expect(chosen()).toEqual([]);
});

test("Shift takes the rows from the one pressed last, by the pointer and by the space bar, and marks no text", async () => {
  mount(<Selecting />);
  await userEvent.click(box("Select r1"));
  await userEvent.click(box("Select r4"), { modifiers: ["Shift"] });
  expect(chosen()).toEqual(["r1", "r2", "r4"]);
  expect(getSelection()!.toString()).toBe("");
  box("Select r2").focus();
  await userEvent.keyboard("{Shift>} {/Shift}");
  expect(chosen()).toEqual(["r1"]);
  await userEvent.keyboard("{ArrowDown}");
  expect(document.activeElement, "a disabled box is passed over").toBe(box("Select r4"));
  await userEvent.keyboard("{End}");
  expect(document.activeElement).toBe(box("Select r5"));
  await userEvent.keyboard("{Home}");
  expect(document.activeElement).toBe(box("Select r1"));
});

test("a press beside a box, in its cell, is the box's and never opens the row", async () => {
  let opened = 0;
  mount(<Selecting onOpen={() => opened++} />);
  const cell = (key: string) => page.elementLocator(box(`Select ${key}`).closest("td")!);
  await userEvent.click(cell("r1"), { position: { x: 2, y: 2 } });
  expect(chosen()).toEqual(["r1"]);
  await userEvent.click(cell("r4"), { position: { x: 2, y: 2 }, modifiers: ["Shift"] });
  expect(chosen()).toEqual(["r1", "r2", "r4"]);
  await userEvent.click(cell("r3"), { position: { x: 2, y: 2 } });
  expect(chosen()).toEqual(["r1", "r2", "r4"]);
  expect(opened).toBe(0);
  await userEvent.click(page.getByRole("cell", { name: "r1" }).nth(1), { position: { x: 200, y: 4 } });
  expect(opened).toBe(1);
});

test("the focus of a selection bar that is gone goes on to the head's box; a focus elsewhere stays", async () => {
  mount(<Selecting />);
  await userEvent.click(box("Select r1"));
  await userEvent.click(page.getByRole("button", { name: "Clear" }));
  expect(document.activeElement).toBe(box("Select every record"));
  await userEvent.click(box("Select r1"));
  await userEvent.click(box("Select r1"));
  expect(document.activeElement).toBe(box("Select r1"));
});

test("a group's label starts on the first data column's line past the selection column", async () => {
  const host = mount(<Selecting />);
  await frames();
  const words = (el: Element) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return range.getBoundingClientRect().left;
  };
  const name = words(host.querySelector('a[href="#r1"]')!);
  expect(Math.abs(words(host.querySelector(".di-table-group-label")!) - name)).toBeLessThan(1);
  expect(host.querySelector(".di-table-group .di-table-select")!.childElementCount).toBe(0);
});

const longName = "a-collector-in-the-second-data-centre-whose-name-its-owner-wrote-out-in-full.example.com";

function WideSelecting({
  layout,
  name,
  rem,
  cut,
}: {
  layout: "auto" | "measured";
  name: string;
  rem: boolean;
  cut: string;
}) {
  return (
    <DataTable
      caption="Hosts"
      indexed={false}
      layout={layout}
      selection={{ keys: KEYS, selected: new Set(), onChange: () => {} }}
    >
      <TableHead>
        <TableSelectColumn label={`Select every host on this page, ${longName} and the others among them`} />
        <TableColumn width={rem ? "20rem" : name === "fill" ? "fill" : "auto"}>Host</TableColumn>
        {wideHeads.map((head) => (
          <TableColumn key={head} width={rem ? "12rem" : "auto"}>
            {head}
          </TableColumn>
        ))}
      </TableHead>
      <TableBody>
        {KEYS.map((key) => (
          <TableRow key={key}>
            <TableSelectCell rowKey={key} label={`Select ${key}, ${longName}`} />
            <TableCell>{name === "fill" ? longName.replaceAll("-", " ") : longName}</TableCell>
            {wideHeads.map((head) => (
              <TableCell key={head}>{cut}</TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </DataTable>
  );
}

for (const layout of ["auto", "measured"] as const)
  for (const name of ["fill", "auto", "rem"])
    test(`the selection column keeps its own width where the columns do not fit (${layout}, ${name})`, async () => {
      const selectWidths = (host: HTMLElement) =>
        [...host.querySelectorAll(".di-table-select")].map((cell) => cell.getBoundingClientRect().width);
      const alone = Math.max(...selectWidths(mount(<Selecting />)));
      root!.unmount();
      document.body.replaceChildren();
      for (const width of ["320px", "480px", "700px", "1000px", "1800px"]) {
        const show = (cut: string) =>
          mount(<WideSelecting layout={layout} name={name} rem={name === "rem"} cut={cut} />, width);
        const host = show("edge");
        await frames();
        await frames();
        expect.soft(Math.max(...selectWidths(host)), `${width}, short`).toBeLessThanOrEqual(Math.ceil(alone));
        show("a value that arrives later and is a good deal longer");
        await frames();
        await frames();
        expect.soft(Math.max(...selectWidths(host)), `${width}, long`).toBeLessThanOrEqual(Math.ceil(alone));
        root!.unmount();
        document.body.replaceChildren();
      }
    });

for (const layout of ["auto", "measured"] as const)
  test(`a value wraps at its own width, a name without a space and one beside a badge too (${layout})`, async () => {
    const host = mount(
      <DataTable caption="Hosts" indexed={false} layout={layout}>
        <TableHead>
          <TableColumn>Host</TableColumn>
          <TableColumn align="end">Owner</TableColumn>
          <TableColumn width="fill">Role</TableColumn>
        </TableHead>
        <TableBody>
          <TableRow>
            <TableCell>
              <CellStack primary={longName} primaryWidth="12rem" secondary={["one"]}>
                <CellBadge>new</CellBadge>
                <CellSecondary>
                  <span dir="auto">two</span>
                </CellSecondary>
              </CellStack>
            </TableCell>
            <TableCell align="end">
              <CellStack primary="A team with a rather long name" primaryWidth="8rem" />
            </TableCell>
            <TableCell>Gateway</TableCell>
          </TableRow>
        </TableBody>
      </DataTable>,
      "1000px",
    );
    await frames();
    const [name, owner] = host.querySelectorAll<HTMLElement>(".di-cell-value");
    expect(name.getBoundingClientRect().width).toBeLessThanOrEqual(192);
    expect(name.getBoundingClientRect().width).toBeGreaterThan(150);
    expect(name.scrollWidth).toBeLessThanOrEqual(name.clientWidth);
    expect(owner.getBoundingClientRect().width).toBeLessThanOrEqual(128);
    const cell = owner.closest("td")!;
    const edge = cell.getBoundingClientRect().right - parseFloat(getComputedStyle(cell).paddingRight);
    expect(Math.abs(owner.getBoundingClientRect().right - edge)).toBeLessThan(1);
    const lines = [...host.querySelectorAll(".di-cell")[0].querySelectorAll(".di-cell-secondary")];
    expect(lines.map((line) => line.textContent)).toEqual(["one", "two"]);
  });
