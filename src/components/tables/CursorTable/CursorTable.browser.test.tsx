import { afterEach, expect, test } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { useState } from "react";
import "../../../styles/styles.css";
import { Toolbar } from "../../actions/Toolbar";
import { TableCell, TableColumn, TableHead, TableRow, TableSelectCell, TableSelectColumn } from "../DataTable";
import { CursorTable, CursorTableEmpty, CursorTableFailed, type CursorTableList } from "./CursorTable";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

const list = (state: Partial<CursorTableList<string>>): CursorTableList<string> => ({
  items: [],
  isPending: false,
  hasNextPage: false,
  isFetchingNextPage: false,
  fetchNextPage: () => {},
  ...state,
});

function Keys({ source, search = false }: { source: CursorTableList<string>; search?: boolean }) {
  return (
    <CursorTable
      caption="Keys"
      list={source}
      rowKey={(id) => id}
      labels={{
        loading: "Loading keys",
        loadingMore: "Loading more",
        retry: "Try again",
        newEntries: (n) => `${n} new`,
        footer: (n) => `${n} loaded`,
      }}
      row={(id, { key, ...place }) => (
        <TableRow key={key} {...place}>
          <TableCell>{id}</TableCell>
        </TableRow>
      )}
    >
      {search ? (
        <Toolbar label="Filter">
          <input aria-label="Search" />
        </Toolbar>
      ) : null}
      <TableHead>
        <TableColumn>Key</TableColumn>
      </TableHead>
      <CursorTableEmpty>
        <p>No keys yet</p>
      </CursorTableEmpty>
      <CursorTableFailed>
        <p>The keys could not be read.</p>
      </CursorTableFailed>
    </CursorTable>
  );
}

function render(node: React.ReactNode) {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() => root!.render(node));
  return host;
}

const settle = () => new Promise((done) => setTimeout(done, 200));

test("an empty page with more behind it reads on until a row or the end arrives", async () => {
  let calls = 0;
  function Pages() {
    const [fetching, setFetching] = useState(false);
    const [pages, setPages] = useState(1);
    return (
      <Keys
        source={list({
          items: pages < 4 ? [] : ["key-1"],
          hasNextPage: pages < 4,
          isFetchingNextPage: fetching,
          fetchNextPage: () => {
            calls++;
            setFetching(true);
            setTimeout(() => {
              setPages((n) => n + 1);
              setFetching(false);
            }, 5);
          },
        })}
      />
    );
  }
  const host = render(<Pages />);
  expect(host.textContent).not.toContain("No keys yet");
  await expect.poll(() => host.textContent).toContain("key-1");
  expect(calls).toBe(3);
});

test("the page after an empty one, cancelled before it was shown as loading, is asked for once more", async () => {
  let calls = 0;
  function Pages() {
    const [items, setItems] = useState<string[]>([]);
    const fetchNextPage = () => {
      if (++calls === 2) setItems(["key-1"]);
    };
    return <Keys source={list({ items, hasNextPage: items.length === 0, fetchNextPage })} />;
  }
  const host = render(<Pages />);
  await expect.poll(() => host.textContent, { timeout: 5000 }).toContain("key-1");
  expect(calls).toBe(2);
});

test("an empty page is not read past an error", async () => {
  let calls = 0;
  const host = render(<Keys source={list({ hasNextPage: true, isError: true, fetchNextPage: () => void calls++ })} />);
  await settle();
  expect(calls).toBe(0);
  expect(host.textContent).toContain("The keys could not be read.");
});

test("the search of a list keeps its words and the focus while a new query loads or fails", async () => {
  const host = render(<Keys search source={list({ items: ["key-1"] })} />);
  const field = host.querySelector<HTMLInputElement>('[aria-label="Search"]')!;
  field.value = "key";
  field.focus();
  for (const [source, text] of [
    [list({ isPending: true }), "Loading keys"],
    [list({ isError: true }), "The keys could not be read."],
    [list({ items: ["key-2"] }), "key-2"],
  ] as const) {
    flushSync(() => root!.render(<Keys search source={source} />));
    await expect.poll(() => host.textContent).toContain(text);
    expect(document.activeElement).toBe(field);
    expect(field.value).toBe("key");
  }
  expect(host.textContent).not.toContain("Loading keys");
});

test("the head's box chooses the entries, not the separators between them", () => {
  let chosen = new Set<string>();
  const host = render(
    <CursorTable
      caption="Keys"
      list={list({ items: ["key-1", "older", "key-2"] })}
      rowKey={(id) => id}
      isEntry={(id) => id !== "older"}
      labels={{ loading: "", loadingMore: "", retry: "", newEntries: () => "", footer: () => "" }}
      selection={{ selected: chosen, onChange: (next) => (chosen = next) }}
      row={(id, { key, ...place }) => (
        <TableRow key={key} {...place}>
          {id === "older" ? null : <TableSelectCell rowKey={id} label={`Select ${id}`} />}
          <TableCell colSpan={id === "older" ? "all" : undefined}>{id}</TableCell>
        </TableRow>
      )}
    >
      <TableHead>
        <TableSelectColumn label="Select every key" />
        <TableColumn>Key</TableColumn>
      </TableHead>
    </CursorTable>,
  );
  host.querySelector<HTMLInputElement>("thead input")!.click();
  expect([...chosen]).toEqual(["key-1", "key-2"]);
});
