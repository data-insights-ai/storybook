import { afterEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { useRef, useState } from "react";
import "../../../styles/styles.css";
import {
  TableCell,
  TableColumn,
  TableEmpty,
  TableHead,
  TableRow,
  TableSelectCell,
  TableSelectColumn,
} from "../DataTable";
import { InfiniteTable } from "./InfiniteTable";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.documentElement.style.removeProperty("--di-sticky-top");
  document.body.replaceChildren();
  scrollTo(0, 0);
});

const frame = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));

test("scrolled down, the pinned column's head stays above the rows passing under it", async () => {
  await page.viewport(1280, 720);
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <InfiniteTable
        caption="Assets"
        count={200}
        rowKey={(i) => `a-${i}`}
        renderRow={(i, place) => (
          <TableRow key={place.key} rowIndex={place.rowIndex} ref={place.ref}>
            <TableCell pinned>host-{i}</TableCell>
            <TableCell>Server</TableCell>
          </TableRow>
        )}
        hasMore={false}
        loadingMore={false}
        onLoadMore={() => {}}
        newEntriesLabel={() => ""}
        footerLabel={() => ""}
        loadingLabel=""
        retryLabel=""
        order="sorted"
      >
        <TableHead>
          <TableColumn pinned width="fill">
            Name
          </TableColumn>
          <TableColumn>Kind</TableColumn>
        </TableHead>
      </InfiniteTable>,
    ),
  );
  await frame();
  scrollTo(0, 1500);
  await frame();

  const head = document.querySelector<HTMLElement>("th.is-pinned")!;
  const box = head.getBoundingClientRect();
  expect(box.top).toBeGreaterThanOrEqual(0);
  expect(head.contains(document.elementFromPoint(box.left + 8, box.top + box.height / 2))).toBe(true);
});

function Failing({ fails, onCall, extra = 0 }: { fails: () => boolean; onCall: () => void; extra?: number }) {
  const [loaded, setCount] = useState(5);
  const count = loaded + extra;
  const [loading, setLoading] = useState(false);
  const more = () => {
    onCall();
    setLoading(true);
    setTimeout(() => {
      if (!fails()) setCount((n) => n + 5);
      setLoading(false);
    }, 10);
  };
  return (
    <InfiniteTable
      caption="Runs"
      count={count}
      rowKey={(i) => `r-${i}`}
      renderRow={(i, place) => (
        <TableRow key={place.key} rowIndex={place.rowIndex} ref={place.ref}>
          <TableCell>run-{i}</TableCell>
        </TableRow>
      )}
      hasMore={count < 15}
      loadingMore={loading}
      onLoadMore={more}
      newEntriesLabel={() => ""}
      footerLabel={(n) => `${n} loaded`}
      loadingLabel="Loading"
      retryLabel="Try again"
    >
      <TableHead>
        <TableColumn width="fill">Run</TableColumn>
      </TableHead>
    </InfiniteTable>
  );
}

function render(node: React.ReactNode) {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() => root!.render(node));
  return host;
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const settle = () => wait(200);
const retry = (host: HTMLElement) =>
  Array.from(host.querySelectorAll("button")).find((b) => b.textContent === "Try again");

test("a page that did not arrive twice is not asked for again until the reader presses Try again", async () => {
  await page.viewport(1280, 720);
  const calls = { n: 0 };
  let failing = true;
  const host = render(<Failing fails={() => failing} onCall={() => calls.n++} />);
  await expect.poll(() => retry(host), { timeout: 5000 }).toBeDefined();
  expect(calls.n).toBe(2);

  retry(host)!.click();
  await wait(2500);
  expect(calls.n).toBe(3);
  expect(retry(host)).toBeDefined();

  failing = false;
  retry(host)!.click();
  await expect.poll(() => host.querySelectorAll("tbody tr:not([aria-hidden])").length).toBe(15);
  expect(calls.n).toBe(5);
  expect(retry(host)).toBeUndefined();
});

test("a stall ends when the rows change from outside", async () => {
  await page.viewport(1280, 720);
  const calls = { n: 0 };
  const host = render(<Failing fails={() => true} onCall={() => calls.n++} />);
  await expect.poll(() => retry(host), { timeout: 5000 }).toBeDefined();
  expect(calls.n).toBe(2);
  flushSync(() => root!.render(<Failing fails={() => true} onCall={() => calls.n++} extra={1} />));
  expect(retry(host)).toBeUndefined();
  await expect.poll(() => retry(host), { timeout: 5000 }).toBeDefined();
  expect(calls.n).toBe(4);
});

test("the empty body shows only once no row is loaded and none is left to load", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const show = (state: { count: number; hasMore: boolean; loadingMore: boolean }) =>
    flushSync(() =>
      root!.render(
        <InfiniteTable
          caption="Assets"
          {...state}
          rowKey={(i) => `a-${i}`}
          renderRow={(i, place) => (
            <TableRow key={place.key} rowIndex={place.rowIndex} ref={place.ref}>
              <TableCell>host-{i}</TableCell>
            </TableRow>
          )}
          onLoadMore={() => {}}
          newEntriesLabel={() => ""}
          footerLabel={(n) => `${n} loaded`}
          loadingLabel="Loading"
          retryLabel=""
          order="sorted"
        >
          <TableHead>
            <TableColumn width="fill">Name</TableColumn>
          </TableHead>
          <TableEmpty message="No asset matches." />
        </InfiniteTable>,
      ),
    );
  const empty = () => document.querySelector(".di-table-empty");
  const foot = () => document.querySelector(".di-table-foot");
  show({ count: 0, hasMore: false, loadingMore: true });
  expect(empty()).toBeNull();
  show({ count: 0, hasMore: true, loadingMore: false });
  expect(empty()).toBeNull();
  show({ count: 0, hasMore: false, loadingMore: false });
  expect(empty()?.querySelector('[role="status"]')?.textContent).toBe("No asset matches.");
  expect(foot()).toBeNull();
  show({ count: 3, hasMore: false, loadingMore: false });
  await frame();
  expect(empty()).toBeNull();
  expect(foot()?.textContent).toBe("3 loaded");
});

test("in a frame, the next page is asked for only once the reader scrolls near the frame's end", async () => {
  await page.viewport(1280, 720);
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  let asked = 0;
  function Framed() {
    const [count, setCount] = useState(40);
    return (
      <InfiniteTable
        caption="Assets"
        count={count}
        rowKey={(i) => `a-${i}`}
        renderRow={(i, place) => (
          <TableRow key={place.key} rowIndex={place.rowIndex} ref={place.ref}>
            <TableCell>host-{i}</TableCell>
          </TableRow>
        )}
        hasMore={count < 400}
        loadingMore={false}
        onLoadMore={() => {
          asked++;
          setCount((n) => n + 40);
        }}
        newEntriesLabel={() => ""}
        footerLabel={(n) => `${n} loaded`}
        loadingLabel="Loading"
        retryLabel=""
        order="sorted"
        maxRows={8}
      >
        <TableHead>
          <TableColumn width="fill">Name</TableColumn>
        </TableHead>
      </InfiniteTable>
    );
  }
  flushSync(() => root!.render(<Framed />));
  for (let i = 0; i < 6; i++) await frame();
  expect(asked).toBe(0);

  const scroller = document.querySelector<HTMLElement>(".di-table-scroll")!;
  scroller.scrollTop = scroller.scrollHeight;
  await expect.poll(() => asked).toBe(1);
  for (let i = 0; i < 6; i++) await frame();
  expect(asked).toBe(1);
});

type RegisterProps = Omit<Partial<React.ComponentProps<typeof InfiniteTable>>, "rowKey" | "count"> & { ids: string[] };

function Register({ ids, children, ...rest }: RegisterProps) {
  return (
    <InfiniteTable
      caption="Runs"
      count={ids.length}
      rowKey={(i) => ids[i]}
      renderRow={(i, place) => (
        <TableRow key={place.key} rowIndex={place.rowIndex} ref={place.ref}>
          <TableCell>
            <a href={`#${ids[i]}`}>{ids[i]}</a>
          </TableCell>
        </TableRow>
      )}
      hasMore={false}
      loadingMore={false}
      onLoadMore={() => {}}
      newEntriesLabel={(n) => `${n} new entries`}
      footerLabel={(n) => `${n} loaded`}
      loadingLabel="Loading"
      retryLabel="Try again"
      {...rest}
    >
      {children}
      <TableHead>
        <TableColumn width="fill">Run</TableColumn>
      </TableHead>
    </InfiniteTable>
  );
}

const names = (prefix: string, from: number, to: number) =>
  Array.from({ length: to - from }, (_, i) => `${prefix}-${from + i}`);
const arrived = (host: HTMLElement) => host.querySelector<HTMLElement>(".di-new-entries button");
const rowLink = (id: string) => document.querySelector<HTMLElement>(`a[href="#${id}"]`);

function page300(node: React.ReactNode) {
  const host = render(
    <>
      <div style={{ height: 300 }} />
      {node}
    </>,
  );
  const show = (next: React.ReactNode) =>
    flushSync(() =>
      root!.render(
        <>
          <div style={{ height: 300 }} />
          {next}
        </>,
      ),
    );
  return { host, show };
}

test("a list changed while a page was on its way is no failed page", async () => {
  await page.viewport(1280, 720);
  let calls = 0;
  const more = () => void calls++;
  const list = (prefix: string, loadingMore: boolean) => (
    <Register ids={names(prefix, 0, 10)} memoryKey={prefix} hasMore loadingMore={loadingMore} onLoadMore={more} />
  );
  const host = render(list("a", false));
  await expect.poll(() => calls).toBe(1);
  flushSync(() => root!.render(list("a", true)));
  flushSync(() => root!.render(list("b", false)));
  await settle();
  expect(retry(host)).toBeUndefined();
  expect(calls).toBe(2);
});

/*
 * A list whose rows are read anew by a live update while its next page is on its way: the first `cancelled` pages
 * are dropped for it, `shown` or not as loading before that. As a query library's, the promise settles with the reading.
 */
function Live({ cancelled, shown = false, promised, onAsk }: LiveProps) {
  const [count, setCount] = useState(10);
  const [loading, setLoading] = useState(false);
  const asked = useRef(0);
  const more = () => {
    const dropped = ++asked.current <= cancelled;
    onAsk();
    const page = async () => {
      if (shown || !dropped) setLoading(true);
      await wait(20);
      if (dropped) {
        setLoading(false);
        await wait(400);
        return;
      }
      setCount((n) => n + 10);
      setLoading(false);
    };
    const reply = page();
    return promised ? reply : undefined;
  };
  return <Register ids={names("a", 0, count)} hasMore={count < 20} loadingMore={loading} onLoadMore={more} />;
}
type LiveProps = { cancelled: number; shown?: boolean; promised: boolean; onAsk: () => void };

describe.each([
  ["with a promise", true],
  ["without one", false],
])("a page a live update cancelled, %s", (_, promised) => {
  test.each([
    ["before it was shown as loading", false],
    ["while it was shown as loading", true],
  ])("%s, is asked for once more, with no button", async (_, shown) => {
    await page.viewport(1280, 720);
    let calls = 0;
    const host = render(<Live cancelled={1} shown={shown} promised={promised} onAsk={() => calls++} />);
    await wait(300);
    expect(calls, "the list is still being read").toBe(1);
    expect(retry(host)).toBeUndefined();
    await expect.poll(() => host.textContent, { timeout: 5000 }).toContain("20 loaded");
    expect(calls).toBe(2);
    expect(retry(host)).toBeUndefined();
  });

  test("and cancelled again, is left to the reader", async () => {
    await page.viewport(1280, 720);
    let calls = 0;
    const host = render(<Live cancelled={2} promised={promised} onAsk={() => calls++} />);
    await expect.poll(() => retry(host), { timeout: 8000 }).toBeDefined();
    expect(calls).toBe(2);
    await wait(2500);
    expect(calls).toBe(2);
    retry(host)!.click();
    await expect.poll(() => host.textContent, { timeout: 5000 }).toContain("20 loaded");
    expect(calls).toBe(3);
    expect(retry(host)).toBeUndefined();
  });
});

test("a page asked for that is never shown as loading and brings no row ends in the retry button", async () => {
  await page.viewport(1280, 720);
  let calls = 0;
  const host = render(<Register ids={names("a", 0, 10)} hasMore loadingMore={false} onLoadMore={() => void calls++} />);
  await expect.poll(() => calls).toBe(1);
  await expect.poll(() => retry(host), { timeout: 5000 }).toBeDefined();
  expect(calls).toBe(2);
  retry(host)!.click();
  expect(calls).toBe(3);
});

test("while a promised page is on its way, no other is asked for", async () => {
  await page.viewport(1280, 720);
  let calls = 0;
  let arrive = () => {};
  const more = () => {
    calls++;
    return new Promise<void>((done) => (arrive = done));
  };
  const list = (to: number) => <Register ids={names("a", 0, to)} hasMore loadingMore={false} onLoadMore={more} />;
  render(list(10));
  await expect.poll(() => calls).toBe(1);
  flushSync(() => root!.render(list(11)));
  await wait(1500);
  expect(calls).toBe(1);
  arrive();
  await expect.poll(() => calls, { timeout: 5000 }).toBe(2);
});

test("a promised page that is refused is one that did not arrive", async () => {
  await page.viewport(1280, 720);
  let calls = 0;
  const more = () => {
    calls++;
    return Promise.reject(new Error("refused"));
  };
  const host = render(<Register ids={names("a", 0, 10)} hasMore onLoadMore={more} />);
  await expect.poll(() => retry(host), { timeout: 5000 }).toBeDefined();
  await wait(1500);
  expect(calls).toBe(2);
});

test("a changed list holds nothing back, and entries that arrive in it later are held", async () => {
  await page.viewport(1280, 720);
  const old = names("a", 0, 100);
  const { host, show } = page300(<Register ids={old} memoryKey="filtered" order="newest-first" />);
  await frame();
  scrollTo(0, 1500);
  await settle();
  const wider = [...names("b", 0, 60), ...old];
  show(<Register ids={wider} memoryKey="all" order="newest-first" />);
  await settle();
  expect(arrived(host)).toBeNull();
  show(<Register ids={["c-0", "c-1", ...wider]} memoryKey="all" order="newest-first" />);
  await settle();
  expect(arrived(host)?.textContent).toBe("2 new entries");
});

test("New entries shows the newest row clear of the held head and keeps the focus in the table", async () => {
  await page.viewport(1280, 720);
  document.documentElement.style.setProperty("--di-sticky-top", "calc(40px + 22px)");
  const ids = names("a", 0, 100);
  const { host, show } = page300(<Register ids={ids} order="newest-first" />);
  await frame();
  scrollTo(0, 1500);
  await settle();
  const status = host.querySelector(".di-new-entries");
  show(<Register ids={["n-0", ...ids]} order="newest-first" />);
  await settle();
  expect(status?.textContent).toBe("1 new entries");
  arrived(host)!.focus();
  arrived(host)!.click();
  await expect.poll(() => rowLink("n-0")?.getBoundingClientRect().top ?? -1, { timeout: 3000 }).toBeGreaterThan(62);
  await settle();
  await settle();
  expect(rowLink("n-0")!.getBoundingClientRect().top).toBeGreaterThanOrEqual(
    host.querySelector("thead")!.getBoundingClientRect().bottom,
  );
  expect(arrived(host)).toBeNull();
  expect(document.activeElement).toBe(host.querySelector(".di-table-scroll"));
});

test("in a frame, New entries stands over that frame", async () => {
  await page.viewport(1280, 720);
  const ids = names("a", 0, 100);
  const { host, show } = page300(<Register ids={ids} order="newest-first" maxRows={6} />);
  await frame();
  const scroller = host.querySelector(".di-table-scroll")!;
  scroller.scrollTop = 900;
  await settle();
  show(<Register ids={["n-0", ...ids]} order="newest-first" maxRows={6} />);
  await settle();
  const box = arrived(host)!.getBoundingClientRect();
  expect(box.top).toBeGreaterThanOrEqual(host.querySelector("thead")!.getBoundingClientRect().bottom);
  expect(box.bottom).toBeLessThan(scroller.getBoundingClientRect().bottom);
});

test("Try again keeps the focus while the page loads, and hands it to the table once the page is there", async () => {
  await page.viewport(1280, 720);
  let failing = true;
  const host = render(<Failing fails={() => failing} onCall={() => {}} />);
  await expect.poll(() => retry(host), { timeout: 5000 }).toBeDefined();
  failing = false;
  const button = retry(host)!;
  button.focus();
  button.click();
  await new Promise((done) => setTimeout(done, 2));
  expect(document.activeElement).toBe(button);
  await expect.poll(() => button.isConnected).toBe(false);
  expect(document.activeElement).toBe(host.querySelector(".di-table-scroll"));
});

test("the size of the whole list is said once it is known", () => {
  const host = render(<Register ids={names("a", 0, 5)} hasMore loadingMore />);
  expect(host.querySelector("table")!.getAttribute("aria-rowcount")).toBe("-1");
  flushSync(() => root!.render(<Register ids={names("a", 0, 5)} />));
  expect(host.querySelector("table")!.getAttribute("aria-rowcount")).toBe("6");
});

test("a focused row keeps the focus when it is scrolled out of view, and Down goes on from it", async () => {
  await page.viewport(1280, 720);
  const host = render(<Register ids={names("a", 0, 400)} maxRows={8} />);
  await settle();
  const scroller = host.querySelector(".di-table-scroll")!;
  const height = scroller.scrollHeight;
  rowLink("a-3")!.focus();
  scroller.scrollTop = 9000;
  await settle();
  expect(document.activeElement).toBe(rowLink("a-3"));
  expect(Math.abs(scroller.scrollHeight - height)).toBeLessThanOrEqual(2);
  await userEvent.keyboard("{ArrowDown}");
  await settle();
  expect(document.activeElement).toBe(rowLink("a-4"));
  expect(rowLink("a-4")!.getBoundingClientRect().top).toBeGreaterThanOrEqual(scroller.getBoundingClientRect().top);
});

test("a head held by hand returns to its line when the grid stops scrolling sideways", async () => {
  await page.viewport(1280, 720);
  const wide = (
    <InfiniteTable
      caption="Assets"
      count={200}
      rowKey={(i) => `a-${i}`}
      renderRow={(i, place) => (
        <TableRow key={place.key} rowIndex={place.rowIndex} ref={place.ref}>
          <TableCell>host-{i}</TableCell>
          <TableCell mono>{"0123456789".repeat(6)}</TableCell>
        </TableRow>
      )}
      hasMore={false}
      loadingMore={false}
      onLoadMore={() => {}}
      newEntriesLabel={() => ""}
      footerLabel={() => ""}
      loadingLabel=""
      retryLabel=""
    >
      <TableHead>
        <TableColumn>Name</TableColumn>
        <TableColumn>Digest</TableColumn>
      </TableHead>
    </InfiniteTable>
  );
  const host = render(wide);
  host.style.width = "400px";
  await settle();
  scrollTo(0, 2000);
  await settle();
  expect(host.querySelector("thead")!.classList).toContain("is-held");
  host.style.width = "1200px";
  await settle();
  expect(Math.abs(host.querySelector("thead")!.getBoundingClientRect().top)).toBeLessThanOrEqual(1);
});

test("the heights remembered for a list are its own", async () => {
  await page.viewport(1280, 720);
  const tall = (prefix: string, height: number) => (
    <InfiniteTable
      caption="Runs"
      count={100}
      memoryKey={`heights-${prefix}`}
      rowKey={(i) => `${prefix}-${i}`}
      renderRow={(i, place) => (
        <TableRow key={place.key} rowIndex={place.rowIndex} ref={place.ref}>
          <TableCell>
            <div style={{ height }}>{i}</div>
          </TableCell>
        </TableRow>
      )}
      hasMore={false}
      loadingMore={false}
      onLoadMore={() => {}}
      newEntriesLabel={() => ""}
      footerLabel={() => ""}
      loadingLabel=""
      retryLabel=""
    >
      <TableHead>
        <TableColumn>Run</TableColumn>
      </TableHead>
    </InfiniteTable>
  );
  const height = (host: HTMLElement) => host.querySelector("tbody")!.getBoundingClientRect().height;
  let host = render(tall("tall", 100));
  await settle();
  const before = height(host);
  flushSync(() => root!.render(tall("low", 20)));
  await settle();
  root!.unmount();
  host = render(tall("tall", 100));
  expect(Math.abs(height(host) - before)).toBeLessThanOrEqual(before * 0.02);
});

test("every row loaded is chosen but the entries held back, and a row stays chosen while it is not drawn", async () => {
  await page.viewport(1280, 720);
  let chosen = new Set<string>();
  function Selecting({ ids }: { ids: string[] }) {
    const [selected, setSelected] = useState(chosen);
    const onChange = (next: Set<string>) => {
      chosen = next;
      setSelected(next);
    };
    return (
      <InfiniteTable
        caption="Runs"
        count={ids.length}
        rowKey={(i) => ids[i]}
        renderRow={(i, place) => (
          <TableRow key={place.key} rowIndex={place.rowIndex} ref={place.ref}>
            <TableSelectCell rowKey={ids[i]} label={`Select ${ids[i]}`} />
            <TableCell>{ids[i]}</TableCell>
          </TableRow>
        )}
        hasMore={false}
        loadingMore={false}
        onLoadMore={() => {}}
        order="newest-first"
        newEntriesLabel={(n) => `${n} new entries`}
        footerLabel={(n) => `${n} loaded`}
        loadingLabel="Loading"
        retryLabel="Try again"
        maxRows={8}
        selection={{ selected, onChange }}
      >
        <TableHead>
          <TableSelectColumn label="Select every run" />
          <TableColumn width="fill">Run</TableColumn>
        </TableHead>
      </InfiniteTable>
    );
  }
  const ids = names("a", 0, 100);
  const { host, show } = page300(<Selecting ids={ids} />);
  await settle();
  const scroller = host.querySelector<HTMLElement>(".di-table-scroll")!;
  scroller.scrollTop = 1500;
  await settle();
  show(<Selecting ids={["n-0", ...ids]} />);
  await settle();
  const every = host.querySelector<HTMLInputElement>("thead input")!;
  await userEvent.click(every);
  expect(chosen.size).toBe(100);
  expect(chosen.has("n-0")).toBe(false);
  expect([every.checked, every.indeterminate]).toEqual([true, false]);
  arrived(host)!.click();
  await expect.poll(() => scroller.scrollTop, { timeout: 5000 }).toBe(0);
  await settle();
  expect([every.checked, every.indeterminate]).toEqual([false, true]);
  const boxes = [...host.querySelectorAll<HTMLInputElement>("tbody input")];
  expect(boxes.slice(0, 2).map((box) => box.checked)).toEqual([false, true]);
});
