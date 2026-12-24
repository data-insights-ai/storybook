import { useState, type ComponentProps } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { Panel } from "../../layout/page/Panel";
import { NetworkGraph, NetworkGraphLegend, type NetworkGraphTarget } from "./NetworkGraph";
import {
  areaEdges,
  areaNodes,
  hostEdges,
  hostNodes,
  longNamedNodes,
  networkEdges,
  networkNodes,
  zoneEdges,
  zoneNodes,
} from "./networkGraph.sample";

type Props = ComponentProps<typeof NetworkGraph> & { title: string };

/** Holds the selection the way a product does, so a click shows. */
function Selecting({ title, selected: initial, onSelect, ...props }: Props) {
  const [selected, setSelected] = useState(initial);
  const select = (id: string | undefined, target: NetworkGraphTarget | undefined) => {
    setSelected(id);
    onSelect?.(id, target);
  };
  return (
    <Panel title={title} heading={2}>
      <NetworkGraph {...props} selected={selected} onSelect={select}>
        <NetworkGraphLegend
          entries={[
            { mark: "gateway", label: "Gateway" },
            { mark: "group", label: "Zone or network" },
            { mark: "host", label: "Host" },
            { mark: "external", label: "Outside" },
            { mark: "folded", label: "Folded" },
            { mark: "danger", label: "Open findings" },
            { mark: "fresh", label: "New" },
            { mark: "edge-danger", label: "Denied only" },
          ]}
        />
      </NetworkGraph>
    </Panel>
  );
}

const meta = {
  title: "Graphs/NetworkGraph",
  component: NetworkGraph,
  tags: ["layer:block", "autodocs"],
  args: {
    title: "Traffic between zones",
    label: "Network map",
    zoomInLabel: "Zoom in",
    zoomOutLabel: "Zoom out",
    fitLabel: "Show all",
    height: 520,
    nodes: zoneNodes,
    edges: zoneEdges,
    onSelect: fn(),
    onOpen: fn(),
  },
  argTypes: {
    title: { control: "text" },
    label: { control: "text" },
    zoomInLabel: { control: "text" },
    zoomOutLabel: { control: "text" },
    fitLabel: { control: "text" },
    upLabel: { control: "text" },
    height: { control: { type: "number", min: 240, step: 40 } },
    nodes: { control: "object" },
    edges: { control: "object" },
    children: { control: false },
  },
  render: (args) => <Selecting {...args} />,
} satisfies Meta<Props>;

export default meta;
type Story = StoryObj<typeof meta>;

const nodeNamed = (canvas: HTMLElement, name: string | RegExp) =>
  within(canvas).getByRole("button", { name, pressed: undefined });

// The margin of the frame within which the keyboard's focus moves the view to a node (FOLLOW_MARGIN in
// NetworkGraph.tsx; keep the two equal).
const FOLLOWED = 48;

async function nodeNearTheEdge(canvas: HTMLElement, zoomIn: HTMLElement): Promise<SVGGElement> {
  for (let step = 0; step < 4; step++) {
    const frame = canvas.querySelector<SVGSVGElement>("svg.di-netgraph-plot")!;
    const { width, height } = frame.getBoundingClientRect();
    for (const node of canvas.querySelectorAll<SVGGElement>("[data-node]")) {
      const [x, y] = (node.getAttribute("transform") ?? "").match(/-?[\d.]+/g)?.map(Number) ?? [];
      const room = Math.min(x ?? -1, y ?? -1, width - (x ?? 0), height - (y ?? 0));
      if (room > 8 && room < FOLLOWED) return node;
    }
    await userEvent.click(zoomIn);
  }
  throw new Error("no node near the frame's edge");
}

/**
 * The zones of a site around its two gateways. A click selects a zone,
 * Enter opens it to drill down, Escape lets it go; a click on an edge
 * selects the edge and writes its label beside it.
 */
export const Zones: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("group", { name: "Network map" })).toBeVisible();
    const dmz = nodeNamed(canvasElement, "dmz, 3 networks · 2 findings");
    await userEvent.click(dmz);
    await expect(args.onSelect).toHaveBeenLastCalledWith("dmz", "node");
    await waitFor(() => expect(nodeNamed(canvasElement, /^dmz/)).toHaveAttribute("aria-pressed", "true"));

    nodeNamed(canvasElement, /^dmz/).focus();
    await userEvent.keyboard("{Enter}");
    await expect(args.onOpen).toHaveBeenLastCalledWith("dmz");

    await userEvent.keyboard("{Escape}");
    await expect(args.onSelect).toHaveBeenLastCalledWith(undefined, undefined);
    await waitFor(() => expect(nodeNamed(canvasElement, /^dmz/)).toHaveAttribute("aria-pressed", "false"));

    // Space selects as a click does; the arrows move to a neighbour.
    await userEvent.keyboard(" ");
    await expect(args.onSelect).toHaveBeenLastCalledWith("dmz", "node");
    const focusedDmz = nodeNamed(canvasElement, /^dmz/);
    for (const key of ["{ArrowLeft}", "{ArrowRight}", "{ArrowUp}", "{ArrowDown}"]) {
      await userEvent.keyboard(key);
      if (document.activeElement !== focusedDmz) break;
    }
    await expect(document.activeElement).not.toBe(focusedDmz);
    await expect(document.activeElement?.getAttribute("role")).toBe("button");
    await userEvent.keyboard("{Escape}");

    const gatewayNamed = () => canvas.queryByText("fw-edge", { selector: ".di-netgraph-labels text" }) !== null;
    const named = gatewayNamed();
    const edge = canvasElement.querySelector<SVGGElement>('[data-edge="core-backup"] .di-netgraph-edge-hit')!;
    await userEvent.click(edge);
    await expect(args.onSelect).toHaveBeenLastCalledWith("core-backup", "edge");
    await waitFor(() => expect(canvas.getByText("2.4k flows", { selector: "text" })).toBeVisible());

    // The label stands clear of every node and every name, and costs the gateway none.
    const labelBox = canvasElement.querySelector(".di-netgraph-label.is-edge")!.getBoundingClientRect();
    await expect(gatewayNamed()).toBe(named);
    for (const other of canvasElement.querySelectorAll(".di-netgraph-hit, .di-netgraph-labels > g")) {
      const box = other.getBoundingClientRect();
      const over =
        box.left < labelBox.right &&
        labelBox.left < box.right &&
        box.top < labelBox.bottom &&
        labelBox.top < box.bottom;
      await expect(over, other.parentElement?.getAttribute("aria-label") ?? other.textContent ?? "").toBe(false);
    }
  },
};

/** Every node has its name, inside the drawing and clear of the other names and nodes. */
async function everyNodeNamed(canvas: HTMLElement, nodes: { label: string }[]) {
  const labels = [...canvas.querySelectorAll(".di-netgraph-labels > g")];
  await expect(labels).toHaveLength(nodes.length);
  const frame = canvas.querySelector(".di-netgraph-plot")!.getBoundingClientRect();
  const boxes = labels.map((label) => label.getBoundingClientRect());
  for (const [i, box] of boxes.entries()) {
    const name = labels[i].textContent ?? "";
    const inside =
      box.left >= frame.left && box.right <= frame.right && box.top >= frame.top && box.bottom <= frame.bottom;
    await expect(inside, `${name} is cut`).toBe(true);
    const under = boxes.find(
      (other) =>
        other !== box &&
        other.left < box.right &&
        box.left < other.right &&
        other.top < box.bottom &&
        box.top < other.bottom,
    );
    await expect(under === undefined, `${name} lies on another name`).toBe(true);
  }
}

/** The areas of a network and its firewalls. Every node has its name, also the large one its lines leave on every side. */
export const Areas: Story = {
  args: { title: "Traffic between areas", nodes: areaNodes, edges: areaEdges },
  play: ({ canvasElement, args }) => everyNodeNamed(canvasElement, args.nodes),
};

/** Long names end in an ellipsis and move along their node before the frame would cut them, also on a phone. */
export const LongNames: Story = {
  args: { title: "Traffic between areas", nodes: longNamedNodes, edges: areaEdges },
  play: ({ canvasElement, args }) => everyNodeNamed(canvasElement, args.nodes),
};

/** Traffic there and back, and what was denied: edges between the same two zones stand side by side, each picked on its own. */
export const SharedPairs: Story = {
  args: {
    edges: [
      ...zoneEdges,
      { id: "servers-core", source: "servers", target: "fw-core", weight: 2400, label: "2.4k flows", directed: true },
      { id: "out-denied", source: "outside", target: "fw-edge", label: "denied", tone: "danger", directed: true },
    ],
  },
  play: async ({ args, canvasElement }) => {
    await userEvent.click(canvasElement.querySelector('[data-edge="servers-core"] .di-netgraph-edge-hit')!);
    await expect(args.onSelect).toHaveBeenLastCalledWith("servers-core", "edge");
  },
};

/**
 * The networks of one zone around its gateway; the small ones folded into
 * one node. A double click opens a node where it stands, also one near the
 * frame's edge: only the keyboard's focus moves the view.
 */
export const Networks: Story = {
  args: { title: "Networks in servers", nodes: networkNodes, edges: networkEdges },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const node = nodeNamed(canvasElement, /^10\.20\.11\.0\/24/);
    const fitted = node.getAttribute("transform");
    await userEvent.click(canvas.getByRole("button", { name: "Zoom in" }));
    await waitFor(() => expect(node.getAttribute("transform")).not.toBe(fitted));
    await userEvent.click(canvas.getByRole("button", { name: "Show all" }));
    await waitFor(() => expect(node.getAttribute("transform")).toBe(fitted));
    const out = canvas.getByRole("button", { name: "Zoom out" });
    for (let i = 0; i < 8 && !(out as HTMLButtonElement).disabled; i++) await userEvent.click(out);
    await expect(out).toBeDisabled();
    await userEvent.click(canvas.getByRole("button", { name: "Show all" }));
    await waitFor(() => expect(node.getAttribute("transform")).toBe(fitted));

    // Zoomed in until a node stands within the margin the keyboard's focus follows, but still in the frame.
    const edgeNode = await nodeNearTheEdge(canvasElement, canvas.getByRole("button", { name: "Zoom in" }));
    const before = edgeNode.getAttribute("transform");
    await userEvent.dblClick(edgeNode);
    await expect(args.onOpen).toHaveBeenLastCalledWith(edgeNode.getAttribute("data-node"));
    await expect(edgeNode.getAttribute("transform")).toBe(before);

    // A keyboard's focus on the same node brings it into view.
    await userEvent.keyboard("{Escape}");
    edgeNode.blur();
    await userEvent.keyboard("{Shift}");
    edgeNode.focus();
    await waitFor(() => expect(edgeNode.getAttribute("transform")).not.toBe(before));
  },
};

/**
 * One network's hosts: the file server is a hub, a path to the outside is
 * marked and dims the rest, two hosts are new and the quiet ones are
 * folded into one node.
 */
/** Below the zones the controls lead back up: the button goes to the level above. */
export const WithTheWayUp: Story = {
  args: {
    title: "Networks in servers",
    nodes: networkNodes,
    edges: networkEdges,
    onUp: fn(),
    upLabel: "Up to the zones",
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const controls = canvasElement.querySelector<HTMLElement>(".di-netgraph-controls")!;
    await expect(within(controls).getAllByRole("button")[0]).toHaveAccessibleName("Up to the zones");
    await userEvent.click(canvas.getByRole("button", { name: "Up to the zones" }));
    await expect(args.onUp).toHaveBeenCalledOnce();
  },
};

export const Hosts: Story = {
  args: { title: "Hosts in 10.20.10.0/24", nodes: hostNodes, edges: hostEdges },
  play: async ({ canvasElement }) => {
    await expect(nodeNamed(canvasElement, /^10\.20\.10\.5,/)).not.toHaveClass("is-dimmed");
    await expect(nodeNamed(canvasElement, /^10\.20\.10\.27,/)).not.toHaveClass("is-dimmed");
    await expect(nodeNamed(canvasElement, /^10\.20\.10\.21,/)).toHaveClass("is-dimmed");
    await expect(nodeNamed(canvasElement, /^112 more hosts/)).toHaveClass("is-dimmed");
    await expect(canvasElement.querySelector('[data-edge="gw-out"]')).not.toHaveClass("is-dimmed");
    await expect(canvasElement.querySelector('[data-edge="fs-h21"]')).toHaveClass("is-dimmed");
  },
};
