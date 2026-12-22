import { afterEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { useState } from "react";
import "../../../../styles/styles.css";
import { AppShellContent } from "../../../shell/AppShellContent";
import { DataTable, TableBody, TableCell, TableColumn, TableHead, TableRow } from "../../../tables/DataTable";
import { FilterBar, FilterBarItem } from "../../../actions/FilterBar";
import { Dialog, DialogFooter } from "../../../overlays/Dialog";
import { Page, PageAside } from "./Page";
import { PageHeader, PageHeaderTitle } from "../PageHeader";
import { Grid } from "../../arrange/Grid";
import { CreateFlow } from "../../../forms/CreateFlow";
import { ChoiceGroup } from "../../../forms/choice/ChoiceGroup";
import { TextField } from "../../../forms/text/TextField";

const roots: Root[] = [];

function show(node: React.ReactNode) {
  const host = document.createElement("div");
  host.style.display = "flex";
  document.body.append(host);
  const root = createRoot(host);
  roots.push(root);
  flushSync(() => root.render(node));
  return host;
}

afterEach(() => {
  // Every root, or one left behind draws its dialog into the next test's body when the window changes.
  for (const root of roots.splice(0)) root.unmount();
  document.body.replaceChildren();
});

const box = (el: Element | null) => el!.getBoundingClientRect();

function dashboard() {
  return show(
    <AppShellContent>
      <Grid min="240px">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="tile">
            {i}
          </div>
        ))}
      </Grid>
    </AppShellContent>,
  );
}

function record() {
  return show(
    <AppShellContent>
      <Page width="detail">
        <PageHeader>
          <PageHeaderTitle>Case 4</PageHeaderTitle>
        </PageHeader>
        <section className="section">Story</section>
        <PageAside label="Triage">
          <section className="aside">Triage</section>
        </PageAside>
      </Page>
    </AppShellContent>,
  );
}

function list(n: number, rail?: boolean) {
  return show(
    <AppShellContent>
      <Page>
        <table className="di-table">
          <thead>
            <tr>
              {Array.from({ length: n }, (_, i) => (
                <th key={i}>{i}</th>
              ))}
            </tr>
          </thead>
        </table>
        {rail !== undefined && (
          <Dialog open={rail} onClose={() => {}} title="Linz branch" closeLabel="Close">
            <section className="rail">Collector</section>
          </Dialog>
        )}
      </Page>
    </AppShellContent>,
  );
}

const columns = (host: Element) =>
  new Set([...host.querySelectorAll(".tile")].map((t) => Math.round(box(t).left))).size;

describe("large screens", () => {
  for (const [width, pad] of [
    [1920, 32],
    [2560, 48],
    [3440, 48],
  ] as const) {
    test(`at ${width}px a page follows the window with a ${pad}px frame`, async () => {
      await page.viewport(width, 1080);
      const host = dashboard();
      const content = host.querySelector(".di-content")!;
      expect(Math.round(box(content).width)).toBe(width);
      expect(getComputedStyle(content).paddingLeft).toBe(`${pad}px`);
    });

    test(`at ${width}px a dashboard adds columns`, async () => {
      await page.viewport(width, 1080);
      const host = dashboard();
      for (const tile of host.querySelectorAll(".tile")) expect(box(tile).width).toBeLessThanOrEqual(480);
      expect(columns(host)).toBeGreaterThanOrEqual(width >= 2560 ? 8 : 6);
    });

    if (width - 2 * pad < 1920) continue;

    test(`at ${width}px a record's aside stands in the side column`, async () => {
      await page.viewport(width, 1080);
      const host = record();
      const section = box(host.querySelector(".section"));
      const aside = box(host.querySelector(".aside"));
      expect(aside.left).toBeGreaterThan(section.right);
      expect(aside.width).toBe(320);
      expect(Math.round(section.width)).toBe(width - 2 * pad - 320 - 24);
    });

    test(`at ${width}px a list keeps the side column free, however few its columns`, async () => {
      await page.viewport(width, 1080);
      const host = list(3, false);
      expect(host.querySelector(".di-dialog-docked")).toBeNull();
      expect(Math.round(box(host.querySelector(".di-table")).width)).toBe(width - 2 * pad - 320 - 24);
    });
  }

  test("the page's own width decides: a 1920px page keeps the side column, a 1919px page does not", async () => {
    await page.viewport(1920 + 64, 1080);
    expect(Math.round(box(list(3, false).querySelector(".di-table")).width)).toBe(1920 - 320 - 24);
    await page.viewport(1919 + 64, 1080);
    expect(Math.round(box(list(3, false).querySelector(".di-table")).width)).toBe(1919);
  });

  test("at 2560px an open row stands beside the list at the rail's width", async () => {
    await page.viewport(2560, 1080);
    const host = list(3, true);
    const table = box(host.querySelector(".di-table"));
    const rail = box(host.querySelector(".di-dialog-docked"));
    expect(rail.width).toBe(320);
    expect(rail.left).toBeGreaterThan(table.right);
    expect(Math.round(rail.right)).toBe(2560 - 48);
    expect(document.querySelector("dialog")).toBeNull();
  });

  test("at 2560px the side column starts level with the content, below the header", async () => {
    await page.viewport(2560, 1080);
    const host = show(
      <AppShellContent>
        <Page>
          <PageHeader lede="Where the collectors run.">
            <PageHeaderTitle>Sites</PageHeaderTitle>
          </PageHeader>
          <table className="di-table">
            <thead>
              <tr>
                <th>Site</th>
              </tr>
            </thead>
          </table>
          <Dialog open onClose={() => {}} title="Linz branch" closeLabel="Close">
            <section>Collector</section>
          </Dialog>
        </Page>
      </AppShellContent>,
    );
    await new Promise((resolve) => requestAnimationFrame(resolve));
    const table = box(host.querySelector(".di-table"));
    const sheet = box(host.querySelector(".di-dialog-docked"));
    expect(Math.round(sheet.top)).toBe(Math.round(table.top));
  });

  function ViewsPage({ size }: { size?: "md" | "lg" }) {
    const [open, setOpen] = useState(false);
    return (
      <AppShellContent>
        <Page>
          <button type="button" className="opener" onClick={() => setOpen(true)}>
            Views
          </button>
          <section className="section">Assets</section>
          <Dialog open={open} onClose={() => setOpen(false)} title="Saved views" closeLabel="Close" size={size}>
            <section>None yet</section>
          </Dialog>
        </Page>
      </AppShellContent>
    );
  }

  function RecordsPage() {
    const [shown, setShown] = useState<string | null>(null);
    return (
      <AppShellContent>
        <Page>
          <input className="search" aria-label="Search" />
          <DataTable caption="Assets">
            <TableHead>
              <TableColumn>Name</TableColumn>
            </TableHead>
            <TableBody>
              {["a", "b"].map((id) => (
                <TableRow key={id} onSelect={() => setShown(id)}>
                  <TableCell>{id}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </DataTable>
          <Dialog open={shown !== null} onClose={() => setShown(null)} title={`Record ${shown}`} closeLabel="Close">
            <section>Facts</section>
          </Dialog>
        </Page>
      </AppShellContent>
    );
  }

  const press = (el: Element) => flushSync(() => (el as HTMLElement).click());
  const docked = (host: HTMLElement) => host.querySelector(".di-dialog-docked");

  test("at 2560px a second press on the button that opened a docked sheet closes it, also when the press gave no focus", async () => {
    await page.viewport(2560, 1080);
    const host = show(<ViewsPage />);
    const opener = host.querySelector(".opener")!;
    press(opener);
    expect(docked(host)).not.toBeNull();
    expect(opener.getAttribute("aria-expanded")).toBe("true");
    press(opener);
    expect(docked(host)).toBeNull();
    expect(opener.hasAttribute("aria-expanded")).toBe(false);
    press(opener);
    expect(docked(host)).not.toBeNull();
  });

  test("at 2560px a row opened while the search had focus leaves the search alone, and its second press closes the record", async () => {
    await page.viewport(2560, 1080);
    const host = show(<RecordsPage />);
    const search = host.querySelector<HTMLInputElement>(".search")!;
    search.focus();
    const [a] = host.querySelectorAll("tr.is-selectable");
    press(a);
    expect(docked(host)?.textContent).toContain("Record a");
    press(search);
    expect(docked(host)).not.toBeNull();
    expect(search.hasAttribute("aria-expanded")).toBe(false);
    press(a);
    expect(docked(host)).toBeNull();
  });

  function TwoListsPage({ between = 0, aside = false }: { between?: number; aside?: boolean }) {
    const [open, setOpen] = useState<string>();
    const table = (name: string) => (
      <DataTable caption={name}>
        <TableHead>
          <TableColumn>Name</TableColumn>
        </TableHead>
        <TableBody>
          <TableRow onSelect={() => setOpen(name)}>
            <TableCell>{name}</TableCell>
          </TableRow>
        </TableBody>
      </DataTable>
    );
    return (
      <AppShellContent>
        <Page>
          <PageHeader>
            <PageHeaderTitle>Sources</PageHeaderTitle>
          </PageHeader>
          <FilterBar
            label="Filter providers"
            filtersLabel="Filters"
            countUnit="set"
            closeLabel="Close"
            doneLabel="Done"
            sticky="top"
          >
            <FilterBarItem name="views">{() => <button type="button">Views</button>}</FilterBarItem>
          </FilterBar>
          {table("Providers")}
          <div style={{ height: between }} />
          {table("Feeds")}
          <Dialog open={open !== undefined} onClose={() => setOpen(undefined)} title={open ?? ""} closeLabel="Close">
            <section>Facts</section>
          </Dialog>
          {aside && (
            <PageAside label="Triage">
              <section className="aside">Triage</section>
            </PageAside>
          )}
        </Page>
      </AppShellContent>
    );
  }

  const settled = () => new Promise((resolve) => requestAnimationFrame(resolve));

  test("at 2560px a sheet stands level with the table it was opened from, on a page of two", async () => {
    await page.viewport(2560, 1080);
    const host = show(<TwoListsPage />);
    await settled();
    const [providers, feeds] = host.querySelectorAll(".di-table-wrap");
    const [a, b] = host.querySelectorAll("tr.is-selectable");
    press(b);
    await settled();
    expect(Math.round(box(docked(host)).top)).toBe(Math.round(box(feeds).top));
    press(b);
    await settled();
    expect(docked(host)).toBeNull();
    press(a);
    await settled();
    expect(Math.round(box(docked(host)).top)).toBe(Math.round(box(providers).top));
  });

  test("at 2560px a sheet opened from a table further down keeps its place in the window, not under a toolbar it does not belong to", async () => {
    await page.viewport(2560, 1080);
    const host = show(<TwoListsPage />);
    await settled();
    const [a, b] = host.querySelectorAll("tr.is-selectable");
    const frame = host.querySelector<HTMLElement>(".di-page")!;
    press(a);
    await settled();
    expect(frame.style.getPropertyValue("--di-page-side-stick")).not.toBe("");
    press(a);
    press(b);
    await settled();
    expect(frame.style.getPropertyValue("--di-page-side-stick")).toBe("");
  });

  test("at 2560px a sheet opened from a table below the window scrolls into view, and one above it leaves the page where it is", async () => {
    await page.viewport(2560, 1080);
    const host = show(<TwoListsPage between={2000} />);
    await settled();
    const [a, b] = host.querySelectorAll("tr.is-selectable");
    press(a);
    await settled();
    expect(window.scrollY).toBe(0);
    press(a);
    press(b);
    await settled();
    const sheet = box(docked(host));
    expect(window.scrollY).toBeGreaterThan(0);
    expect(sheet.top).toBeGreaterThanOrEqual(0);
    expect(sheet.bottom).toBeLessThanOrEqual(window.innerHeight);
  });

  test("at 2560px a record's aside keeps the column where it is, whichever table a sheet opened from", async () => {
    await page.viewport(2560, 1080);
    const host = show(<TwoListsPage aside />);
    await settled();
    const before = Math.round(box(host.querySelector(".aside")).top);
    const [, b] = host.querySelectorAll("tr.is-selectable");
    press(b);
    await settled();
    expect(Math.round(box(host.querySelector(".aside")).top)).toBe(before);
  });

  test("at 2560px rows A, B, then A again show A's record", async () => {
    await page.viewport(2560, 1080);
    const host = show(<RecordsPage />);
    const [a, b] = host.querySelectorAll("tr.is-selectable");
    press(a);
    press(b);
    expect(docked(host)?.textContent).toContain("Record b");
    press(a);
    expect(docked(host)?.textContent).toContain("Record a");
    press(a);
    expect(docked(host)).toBeNull();
  });

  test("at 2560px Enter and Space on the button that opened a docked sheet close it", async () => {
    await page.viewport(2560, 1080);
    const host = show(<ViewsPage />);
    const opener = host.querySelector<HTMLButtonElement>(".opener")!;
    opener.focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => docked(host)).not.toBeNull();
    opener.focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => docked(host)).toBeNull();
    opener.focus();
    await userEvent.keyboard(" ");
    await expect.poll(() => docked(host)).not.toBeNull();
    opener.focus();
    await userEvent.keyboard(" ");
    await expect.poll(() => docked(host)).toBeNull();
  });

  test("at 2560px a sheet mounted only while open closes on a second press too", async () => {
    await page.viewport(2560, 1080);
    function Mounted() {
      const [open, setOpen] = useState(false);
      return (
        <AppShellContent>
          <Page>
            <button type="button" className="opener" onClick={() => setOpen(true)}>
              Views
            </button>
            {open ? (
              <Dialog open onClose={() => setOpen(false)} title="Saved views" closeLabel="Close">
                <section>None yet</section>
              </Dialog>
            ) : null}
          </Page>
        </AppShellContent>
      );
    }
    const host = show(<Mounted />);
    const opener = host.querySelector(".opener")!;
    press(opener);
    expect(docked(host)).not.toBeNull();
    press(opener);
    expect(docked(host)).toBeNull();
  });

  test("at 2560px a sheet too wide to dock stays modal and leaves its opener alone", async () => {
    await page.viewport(2560, 1080);
    const host = show(<ViewsPage size="lg" />);
    const opener = host.querySelector(".opener")!;
    press(opener);
    expect(docked(host)).toBeNull();
    expect(document.querySelector<HTMLDialogElement>("dialog.di-dialog")!.open).toBe(true);
    expect(opener.hasAttribute("aria-expanded")).toBe(false);
  });

  test("at 2560px on a list the side column starts level with the table, below its filters", async () => {
    await page.viewport(2560, 1080);
    const host = show(
      <AppShellContent>
        <Page>
          <PageHeader lede="Hosts and accounts.">
            <PageHeaderTitle>Assets</PageHeaderTitle>
          </PageHeader>
          <FilterBar
            label="Filter assets"
            filtersLabel="Filters"
            countUnit="set"
            closeLabel="Close"
            doneLabel="Done"
            sticky="top"
          >
            <FilterBarItem name="views">{() => <button type="button">Views</button>}</FilterBarItem>
          </FilterBar>
          <DataTable caption="Assets">
            <TableHead>
              <TableColumn>Name</TableColumn>
            </TableHead>
            <TableBody>
              <TableRow>
                <TableCell>srv-dc-01</TableCell>
              </TableRow>
            </TableBody>
          </DataTable>
          <Dialog open onClose={() => {}} title="Saved views" closeLabel="Close">
            <section>None yet</section>
          </Dialog>
        </Page>
      </AppShellContent>,
    );
    await new Promise((resolve) => requestAnimationFrame(resolve));
    const table = box(host.querySelector(".di-table-wrap"));
    const sheet = box(host.querySelector(".di-dialog-docked"));
    expect(Math.round(sheet.top)).toBe(Math.round(table.top));
  });

  function LongSheetPage({ rows, opened = true }: { rows: number; opened?: boolean }) {
    const [open, setOpen] = useState(opened);
    return (
      <AppShellContent>
        <Page>
          <PageHeader lede="Who may call the public API.">
            <PageHeaderTitle>API keys</PageHeaderTitle>
          </PageHeader>
          <button type="button" className="opener" onClick={() => setOpen(true)}>
            New key
          </button>
          <div className="list" style={{ height: rows * 48 }} />
          <Dialog open={open} onClose={() => setOpen(false)} title="Issue a key" closeLabel="Close">
            <div style={{ minHeight: 3000 }}>Permissions</div>
            <DialogFooter>
              <button type="submit" className="submit">
                Issue
              </button>
            </DialogFooter>
          </Dialog>
        </Page>
      </AppShellContent>
    );
  }

  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  const pageRoom = () => document.documentElement.scrollHeight - window.innerHeight;

  test("at 2560px a long docked sheet fits the window where it opens: its actions in view, its body scrolling, no scroll added to the page", async () => {
    await page.viewport(2560, 1080);
    const host = show(<LongSheetPage rows={2} />);
    await frame();
    const sheet = box(docked(host));
    expect(sheet.top).toBeGreaterThan(100);
    expect(Math.round(sheet.bottom)).toBe(1080 - 32);
    expect(box(host.querySelector(".submit")).bottom).toBeLessThanOrEqual(1080);
    const body = host.querySelector(".di-dialog-body")!;
    expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
    expect(pageRoom()).toBeLessThanOrEqual(0);
  });

  test("at 2560px a long docked sheet grows as the page scrolls it up, its end staying put", async () => {
    await page.viewport(2560, 1080);
    const host = show(<LongSheetPage rows={100} />);
    await frame();
    const opened = box(docked(host));
    window.scrollTo(0, 40);
    await frame();
    await frame();
    const risen = box(docked(host));
    expect(Math.round(risen.top)).toBe(Math.round(opened.top) - 40);
    expect(Math.round(risen.bottom)).toBe(1080 - 32);
    window.scrollTo(0, 2000);
    await frame();
    await frame();
    const stuck = box(docked(host));
    expect(Math.round(stuck.top)).toBe(16);
    expect(Math.round(stuck.bottom)).toBe(1080 - 32);
  });

  test("at 2560px a docked sheet opening counts what moved the page since it was laid out", async () => {
    await page.viewport(2560, 1080);
    const host = show(<LongSheetPage rows={2} opened={false} />);
    await frame();
    const banner = document.createElement("div");
    banner.style.height = "100px";
    document.body.prepend(banner);
    press(host.querySelector(".opener")!);
    await frame();
    expect(Math.round(box(docked(host)).bottom)).toBe(1080 - 32);
  });

  test("in a very short window a long docked sheet stays as tall as it is wide, and the page scrolls to it", async () => {
    await page.viewport(2560, 400);
    const host = show(<LongSheetPage rows={2} />);
    await frame();
    expect(Math.round(box(docked(host)).height)).toBe(320);
    expect(pageRoom()).toBeGreaterThan(0);
  });

  test("at 2560px a wide sheet still covers the page: a table does not fit the column", async () => {
    await page.viewport(2560, 1080);
    const host = show(
      <AppShellContent>
        <Page>
          <section className="section">Feeds</section>
          <Dialog open onClose={() => {}} title="Indicators" closeLabel="Close" size="lg">
            <section>Table</section>
          </Dialog>
        </Page>
      </AppShellContent>,
    );
    expect(host.querySelector(".di-dialog-docked")).toBeNull();
    expect(document.querySelector<HTMLDialogElement>("dialog.di-dialog")!.open).toBe(true);
  });

  test("at 2560px an overview takes the whole frame", async () => {
    await page.viewport(2560, 1440);
    const host = show(
      <AppShellContent>
        <Page width="full">
          <section className="section">Figures</section>
        </Page>
      </AppShellContent>,
    );
    expect(box(host.querySelector(".section")).width).toBe(2560 - 96);
  });

  test("at 2560px a create flow's step is a panel whose cards fill it, while a lone field keeps the form measure", async () => {
    await page.viewport(2560, 1080);
    const host = show(
      <AppShellContent>
        <Page width="detail">
          <CreateFlow
            label="Steps"
            steps={["Type", "Details"]}
            step={0}
            stateLabels={{ done: "done", current: "current", upcoming: "upcoming" }}
            backLabel="Back"
            nextLabel="Next"
            submitLabel="Create"
            width="page"
            onBack={() => {}}
            onNext={() => {}}
            onSubmit={() => {}}
          >
            <ChoiceGroup
              appearance="cards"
              name="kind"
              legend="Type"
              options={["a", "b", "c", "d", "e", "f"].map((v) => ({ value: v, label: v }))}
              value="a"
              onChange={() => {}}
            />
            <TextField id="flow-name" label="Name" value="" onChange={() => {}} />
          </CreateFlow>
        </Page>
      </AppShellContent>,
    );
    const panel = box(host.querySelector(".di-create-flow-panel"));
    expect(Math.round(panel.width)).toBe(2560 - 96 - 320 - 24);
    expect(new Set([...host.querySelectorAll(".di-choice-card")].map((c) => Math.round(box(c).top))).size).toBe(2);
    expect(box(host.querySelector(".di-field")).width).toBeLessThanOrEqual(800);
  });

  test("at 2560px a chart is taller than at 1440px", async () => {
    await page.viewport(1440, 900);
    const at1440 = getComputedStyle(document.documentElement).getPropertyValue("--di-chart-height").trim();
    await page.viewport(2560, 1440);
    const at2560 = getComputedStyle(document.documentElement).getPropertyValue("--di-chart-height").trim();
    expect([at1440, at2560]).toEqual(["240px", "360px"]);
  });
});

describe("regressions below", () => {
  test("at 1280px a record's aside follows its sections", async () => {
    await page.viewport(1280, 900);
    const host = record();
    expect(box(host.querySelector(".aside")).top).toBeGreaterThan(box(host.querySelector(".section")).bottom);
  });

  test("at 1280px a list takes the whole width: the page is too narrow for the side column", async () => {
    await page.viewport(1280, 900);
    expect(box(list(3, false).querySelector(".di-table")).width).toBe(1280 - 48);
  });

  test("at 1920px a list takes the whole width and an open row is a sheet over it", async () => {
    await page.viewport(1920, 1080);
    const host = list(3, true);
    expect(host.querySelector(".di-dialog-docked")).toBeNull();
    expect(document.querySelector<HTMLDialogElement>("dialog.di-dialog")!.open).toBe(true);
    expect(box(host.querySelector(".di-table")).width).toBe(1920 - 64);
  });

  test("at 1024px an open row is a sheet over the list", async () => {
    await page.viewport(1024, 768);
    const host = list(3, true);
    expect(host.querySelector(".di-dialog-docked")).toBeNull();
    expect(document.querySelector<HTMLDialogElement>("dialog.di-dialog")!.open).toBe(true);
    expect(box(host.querySelector(".di-table")).width).toBe(1024 - 48);
  });

  test("at 390px a dashboard is one column and nothing scrolls sideways", async () => {
    await page.viewport(390, 844);
    const host = dashboard();
    expect(columns(host)).toBe(1);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(390);
  });
});
