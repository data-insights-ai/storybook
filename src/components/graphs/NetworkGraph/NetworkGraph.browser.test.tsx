import { afterEach, expect, test, vi } from "vitest";
import { useState, type ComponentProps } from "react";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "../../../styles/styles.css";
import { NetworkGraph, type NetworkGraphEdge, type NetworkGraphNode } from "./NetworkGraph";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

type Props = Partial<ComponentProps<typeof NetworkGraph>>;

const nodes: NetworkGraphNode[] = [
  { id: "a", label: "a", kind: "group", weight: 2 },
  { id: "b", label: "b", kind: "group", weight: 4 },
  { id: "c", label: "c", kind: "external" },
];
const edges: NetworkGraphEdge[] = [
  { id: "ab", source: "a", target: "b", label: "allowed" },
  { id: "bc", source: "b", target: "c", label: "out" },
];

function Held({ selected: initial, onSelect, ...props }: Props) {
  const [selected, setSelected] = useState(initial);
  return (
    <NetworkGraph
      label="Map"
      zoomInLabel="Zoom in"
      zoomOutLabel="Zoom out"
      fitLabel="Show all"
      nodes={nodes}
      edges={edges}
      {...props}
      selected={selected}
      onSelect={(id, target) => {
        setSelected(id);
        onSelect?.(id, target);
      }}
    />
  );
}

function mount() {
  const host = document.createElement("div");
  host.style.width = "800px";
  document.body.append(host);
  root = createRoot(host);
  return { host, draw: (props: Props = {}) => flushSync(() => root!.render(<Held {...props} />)) };
}

const node = (host: HTMLElement, id: string) => host.querySelector<SVGGElement>(`[data-node="${id}"]`)!;
const places = (host: HTMLElement) =>
  Object.fromEntries(
    [...host.querySelectorAll("[data-node]")].map((el) => [el.getAttribute("data-node"), el.getAttribute("transform")]),
  );
const key = (el: Element, name: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init });
  flushSync(() => el.dispatchEvent(event));
  return event;
};
const point = (el: Element, type: string, x: number, y: number, buttons: number) =>
  flushSync(() =>
    el.dispatchEvent(
      new PointerEvent(type, { bubbles: true, pointerId: 1, pointerType: "mouse", clientX: x, clientY: y, buttons }),
    ),
  );

test("edges between the same two nodes stand side by side, each under its own pointer", () => {
  const { host, draw } = mount();
  draw({ edges: [...edges, { id: "ba", source: "b", target: "a", label: "denied", tone: "danger" }] });
  for (const id of ["ab", "ba"]) {
    const hit = host.querySelector<SVGLineElement>(`[data-edge="${id}"] .di-netgraph-edge-hit`)!;
    const middle = hit.getPointAtLength(hit.getTotalLength() / 2).matrixTransform(hit.getScreenCTM()!);
    const under = document.elementFromPoint(middle.x, middle.y);
    expect(under?.closest("[data-edge]")?.getAttribute("data-edge")).toBe(id);
  }
});

test("a new weight or another order moves no node, also after the reader zoomed", () => {
  const { host, draw } = mount();
  draw();
  const fitted = places(host);
  draw({ nodes: nodes.map((n) => (n.id === "a" ? { ...n, weight: 40 } : n)) });
  expect(places(host)).toEqual(fitted);
  flushSync(() => host.querySelector<HTMLElement>("[aria-label='Zoom in']")!.click());
  const zoomed = places(host);
  expect(zoomed).not.toEqual(fitted);
  draw({ nodes: [...nodes].reverse(), edges: [...edges].reverse() });
  expect(places(host)).toEqual(zoomed);
});

const names = (host: HTMLElement) =>
  Object.fromEntries(
    [...host.querySelectorAll(".di-netgraph-labels > g")].map((el) => {
      const text = el.querySelector("text")!;
      const at = text.getBoundingClientRect();
      const [x, y] = places(host)
        [text.textContent!]!.match(/-?[\d.]+/g)!
        .map(Number);
      return [text.textContent!, [at.left - x, at.top - y] as const];
    }),
  );

// The browser snaps a drawn text to whole pixels, so a name that kept its place may read up to one off.
const expectSamePlaces = (now: ReturnType<typeof names>, before: ReturnType<typeof names>) => {
  expect(Object.keys(now).sort()).toEqual(Object.keys(before).sort());
  for (const [name, [x, y]] of Object.entries(before)) {
    expect(Math.abs(now[name]![0] - x), `${name} across`).toBeLessThanOrEqual(1);
    expect(Math.abs(now[name]![1] - y), `${name} down`).toBeLessThanOrEqual(1);
  }
};

test("selecting a node, panning and zooming in leave every name where it stands beside its node", () => {
  const { host, draw } = mount();
  draw();
  const fitted = names(host);
  expect(Object.keys(fitted)).toHaveLength(nodes.length);
  flushSync(() => node(host, "a").dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 })));
  expectSamePlaces(names(host), fitted);
  const plot = host.querySelector<SVGSVGElement>(".di-netgraph-plot")!;
  plot.setPointerCapture = () => {};
  const { left, top } = plot.getBoundingClientRect();
  point(plot, "pointerdown", left + 5, top + 5, 1);
  point(plot, "pointermove", left + 60, top + 60, 1);
  point(plot, "pointerup", left + 60, top + 60, 0);
  expectSamePlaces(names(host), fitted);
  flushSync(() => host.querySelector<HTMLElement>("[aria-label='Zoom in']")!.click());
  expectSamePlaces(names(host), fitted);
});

test("an external node shows danger, and is dimmed beside a marked path", () => {
  const { host, draw } = mount();
  const stroke = () => getComputedStyle(node(host, "c").querySelector(".di-netgraph-shape")!).stroke;
  draw();
  const plain = stroke();
  draw({ nodes: nodes.map((n) => (n.id === "c" ? { ...n, tone: "danger" } : n)) });
  expect(stroke()).not.toBe(plain);
  draw({ nodes: nodes.map((n) => (n.id === "a" ? { ...n, marked: true } : n)) });
  expect(stroke()).not.toBe(plain);
});

test("a press released outside the frame does not pan when the mouse comes back", () => {
  const { host, draw } = mount();
  draw();
  const before = places(host);
  const plot = host.querySelector<SVGSVGElement>(".di-netgraph-plot")!;
  plot.setPointerCapture = () => {};
  const { left, top } = plot.getBoundingClientRect();
  point(plot, "pointerdown", left + 1, top + 100, 1);
  point(plot, "pointermove", left + 200, top + 200, 0);
  expect(places(host)).toEqual(before);
});

test("a click without a press, as a screen reader sends it, selects after a pan", () => {
  const onSelect = vi.fn();
  const { host, draw } = mount();
  draw({ onSelect });
  const plot = host.querySelector<SVGSVGElement>(".di-netgraph-plot")!;
  plot.setPointerCapture = () => {};
  const { left, top } = plot.getBoundingClientRect();
  point(plot, "pointerdown", left + 5, top + 5, 1);
  point(plot, "pointermove", left + 60, top + 60, 1);
  point(plot, "pointerup", left + 60, top + 60, 0);
  flushSync(() => node(host, "a").dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 })));
  expect(onSelect).toHaveBeenLastCalledWith("a", "node");
});

test("two fingers that start together zoom, and the click iOS sends after them selects nothing", async () => {
  const onSelect = vi.fn();
  const { host, draw } = mount();
  draw({ onSelect });
  const plot = host.querySelector<SVGSVGElement>(".di-netgraph-plot")!;
  plot.setPointerCapture = () => {};
  const { left, top } = plot.getBoundingClientRect();
  const finger = (type: string, pointerId: number, x: number) =>
    flushSync(() =>
      plot.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          pointerId,
          pointerType: "touch",
          clientX: left + x,
          clientY: top + 100,
        }),
      ),
    );
  const apart = () => {
    const [a, b] = ["a", "b"].map((id) =>
      places(host)
        [id]!.match(/-?[\d.]+/g)!
        .map(Number),
    );
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  };
  const before = apart();
  finger("pointerdown", 1, 200);
  finger("pointerdown", 2, 208);
  finger("pointermove", 2, 220);
  finger("pointermove", 2, 230);
  await vi.waitFor(() => expect(apart() / before).toBeCloseTo(1.5, 1));
  finger("pointerup", 1, 200);
  finger("pointerup", 2, 230);
  flushSync(() => node(host, "a").dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 })));
  expect(onSelect).not.toHaveBeenCalled();
});

test("Enter selects a node that cannot be opened; Escape is used only to clear a selection", () => {
  const onSelect = vi.fn();
  const { host, draw } = mount();
  draw({ onSelect });
  expect(key(node(host, "a"), "Escape").defaultPrevented).toBe(false);
  expect(onSelect).not.toHaveBeenCalled();
  key(node(host, "a"), "Enter");
  expect(onSelect).toHaveBeenLastCalledWith("a", "node");
  expect(key(node(host, "a"), "Escape").defaultPrevented).toBe(true);
  expect(onSelect).toHaveBeenLastCalledWith(undefined, undefined);
});

test.each(["altKey", "ctrlKey", "metaKey"])("an arrow with %s is the browser's", (modifier) => {
  const { host, draw } = mount();
  draw();
  for (const name of ["ArrowLeft", "ArrowRight"])
    expect(key(node(host, "b"), name, { [modifier]: true }).defaultPrevented).toBe(false);
});

test("a selected edge's label has its ground again after its nodes overlapped", () => {
  const { host, draw } = mount();
  const chain = Array.from({ length: 40 }, (_, i): NetworkGraphNode => ({
    id: `n${i}`,
    label: "",
    kind: "group",
    weight: 1,
  }));
  draw({
    nodes: chain,
    edges: chain.slice(1).map((n, i) => ({ id: `e${i}`, source: `n${i}`, target: n.id, label: "smb" })),
    selected: "e0",
  });
  const press = (name: string) => flushSync(() => host.querySelector<HTMLElement>(`[aria-label='${name}']`)!.click());
  const ground = () => host.querySelector(".di-netgraph-label.is-edge rect");
  for (let i = 0; i < 4 && !ground(); i++) press("Zoom in");
  expect(ground()).not.toBeNull();
  for (let i = 0; i < 8 && ground(); i++) press("Zoom out");
  expect(ground()).toBeNull();
  for (let i = 0; i < 8 && !ground(); i++) press("Zoom in");
  expect(Number(ground()!.getAttribute("width"))).toBeGreaterThan(8);
});

test("danger is told by a mark too: on a node, and on an edge where no name covers it", () => {
  const { host, draw } = mount();
  draw({
    nodes: nodes.map((n) => (n.id === "c" ? { ...n, tone: "danger" } : n)),
    edges: edges.map((edge) => (edge.id === "ab" ? { ...edge, tone: "danger" } : edge)),
  });
  expect(node(host, "c").querySelector(".di-netgraph-alert")).not.toBeNull();
  const marks = [...host.querySelectorAll(".di-netgraph-alerts .di-netgraph-alert")];
  expect(marks).toHaveLength(1);
  const mark = marks[0].getBoundingClientRect();
  for (const label of host.querySelectorAll(".di-netgraph-label-ground")) {
    const box = label.getBoundingClientRect();
    const apart = box.right <= mark.left || mark.right <= box.left || box.bottom <= mark.top || mark.bottom <= box.top;
    expect(apart, label.parentElement!.textContent).toBe(true);
  }
});
