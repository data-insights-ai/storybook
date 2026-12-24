import type { NetworkGraphNode } from "../../layout/graph";
import type { Box } from "../../../view";
import {
  boxAt,
  holds,
  lengthIn,
  overlaps,
  shapesOf,
  touches,
  type Drawn,
  type LabelPlace,
  type LabelSize,
  type Line,
  type Shape,
} from "./boxes";

/** What a label has to find its place among. */
export type Scene = {
  nodes: NetworkGraphNode[];
  drawn: Drawn;
  sizes: Map<string, LabelSize>;
  /** The edges' lines: a label stands on one only where no other place is free. */
  lines: Map<string, Line>;
  /** What the reader sees: no label is cut at its edge. Left out where the view is zoomed or panned. */
  frame?: Box;
};

/** A placed label: where it stands beside its node, and the box it takes. */
export type Label = {
  place: LabelPlace;
  box: Box;
  /** The name alone, without the detail. */
  brief: boolean;
  /** It lies over small hosts: there was no other place for a name that matters more than they do. */
  overHosts?: boolean;
  /** How far its place is from the best one; what an earlier zoom chose has none. */
  cost?: number;
};
/** The labels that are drawn, by node, the most important first. */
export type Labels = Map<string, Label>;

/** Where a label may stand, the best place first. */
const PLACES: LabelPlace[] = [
  { side: "below", along: 0 },
  { side: "above", along: 0 },
  { side: "right", along: 0 },
  { side: "left", along: 0 },
  { side: "below", along: 0.5 },
  { side: "below", along: -0.5 },
  { side: "above", along: 0.5 },
  { side: "above", along: -0.5 },
  { side: "right", along: 0.7 },
  { side: "right", along: -0.7 },
  { side: "left", along: 0.7 },
  { side: "left", along: -0.7 },
  { side: "below", along: 1 },
  { side: "below", along: -1 },
  { side: "above", along: 1 },
  { side: "above", along: -1 },
];

/** What a line through a label costs, against 1 for each step down the list of places. */
const LINE_COST = 24;
/** What another node's shape right beside a label costs: the name could be taken for its. */
const NEAR_COST = 12;
const NEAR = 8;
/** What a name without its detail costs. */
const BRIEF_COST = 60;
/** What a host under the name of a gateway or a large group costs. */
const HOST_COST = 40;
/** Up to this many nodes a label without a place makes the others move aside. */
const ARRANGED_NODES = 100;

/** Danger, hubs, gateways and large groups: their names go over small hosts rather than missing. */
const MAIN_TIERS = 2;

/**
 * The nodes in order of whose name matters: danger, hubs, gateways and large
 * groups, new nodes, the other groups, hosts, the larger ones first. Neither
 * the order they come in nor a weight that changes a little decides.
 */
export function byImportance(nodes: NetworkGraphNode[]): { node: NetworkGraphNode; tier: number }[] {
  const heaviest = new Map<string, number>();
  for (const { kind, weight = 0 } of nodes) heaviest.set(kind, Math.max(heaviest.get(kind) ?? 0, weight));
  const tier = (node: NetworkGraphNode) => {
    // Half as wide as the largest of its kind, or more: the area grows with the weight.
    const large = (node.weight ?? 0) > 0 && (node.weight ?? 0) >= heaviest.get(node.kind)! / 4;
    if (node.tone === "danger") return 0;
    if (node.hub) return 1;
    if (node.kind === "gateway" || (node.kind === "group" && large)) return 2;
    if (node.fresh) return 3;
    if (node.kind !== "host") return 4;
    return large ? 5 : 6;
  };
  return nodes
    .map((node) => ({ node, tier: tier(node) }))
    .sort((a, b) => a.tier - b.tier || (a.node.id < b.node.id ? -1 : 1));
}

type Candidate = Label & { cost: number };

/** The places of one scene: what a label may take, whatever the other labels do. */
function placesIn({ nodes, drawn, sizes, lines, frame }: Scene) {
  const shapes = nodes.flatMap((node): (Shape & { id: string; plain: boolean })[] => {
    const at = drawn.get(node.id);
    const plain = node.kind === "host" && !node.marked && !node.hub && node.tone !== "danger";
    return at ? shapesOf(node, at).map((shape) => ({ ...shape, id: node.id, plain })) : [];
  });
  const segments = [...lines.values()];
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const labelAt = (id: string, place: LabelPlace, brief: boolean): Label => {
    const size = sizes.get(id)!;
    return { place, brief, box: boxAt(byId.get(id)!, drawn.get(id)!, brief ? size.brief : size.full, place) };
  };
  const hasDetail = (id: string) => sizes.get(id)!.full !== sizes.get(id)!.brief;
  const clear = (id: string, { box, overHosts }: Pick<Label, "box" | "overHosts">) =>
    (!frame || holds(frame, box)) &&
    !shapes.some((shape) => shape.id !== id && !(overHosts && shape.plain) && touches(box, shape));
  const costOf = (id: string, box: Box, rank: number) => {
    const near = shapes.some((shape) => shape.id !== id && touches(box, shape, NEAR));
    const crossed = segments.reduce((sum, line) => {
      const length = lengthIn(box, line);
      return length > 0 ? sum + LINE_COST + length / 4 : sum;
    }, 0);
    return rank + crossed + (near ? NEAR_COST : 0);
  };
  const known = { full: new Map<string, Candidate[]>(), brief: new Map<string, Candidate[]>() };
  /** The places clear of every shape, the cheapest first. */
  const candidates = (id: string, brief = false): Candidate[] => {
    const cache = known[brief ? "brief" : "full"];
    let own = cache.get(id);
    if (!own) {
      own = [...PLACES, ...framed(id, brief)]
        .map((place, rank) => ({ ...labelAt(id, place, brief), rank }))
        .filter((label) => clear(id, label))
        .map(({ rank, ...label }) => ({ ...label, cost: costOf(id, label.box, rank) }))
        .sort((a, b) => a.cost - b.cost);
      cache.set(id, own);
    }
    return own;
  };
  /** The place for a name alone that covers the fewest hosts, and nothing else. */
  const overHosts = (id: string, labels: Labels): Label | undefined => {
    let best: Label | undefined;
    let least = Infinity;
    for (const [rank, place] of PLACES.entries()) {
      const label = { ...labelAt(id, place, true), overHosts: true };
      if (!clear(id, label) || !freeOf(labels, label.box)) continue;
      const cost = rank + HOST_COST * shapes.filter((shape) => shape.plain && touches(label.box, shape)).length;
      if (cost < least) [best, least] = [label, cost];
    }
    return best;
  };
  /** Under and over the node, moved along it just as far as the frame's edge asks. */
  const framed = (id: string, brief: boolean): LabelPlace[] => {
    const at = drawn.get(id)!;
    const half = sizes.get(id)![brief ? "brief" : "full"].width / 2;
    if (!frame) return [];
    const along = (Math.min(frame.right - half, Math.max(frame.left + half, at.x)) - at.x) / half;
    return along === 0 || Math.abs(along) > 1
      ? []
      : [
          { side: "below", along },
          { side: "above", along },
        ];
  };
  return { labelAt, hasDetail, clear, candidates, overHosts, has: (id: string) => drawn.has(id) && sizes.has(id) };
}

const freeOf = (labels: Labels, box: Box) => {
  for (const other of labels.values()) if (overlaps(box, other.box)) return false;
  return true;
};

type Places = ReturnType<typeof placesIn>;

const findFree = (places: Places, labels: Labels, id: string, brief = false) =>
  places.candidates(id, brief).find(({ box }) => freeOf(labels, box));

/** The labels with one at the place it wants: each in its way moves to another free place, or null where one finds none. */
function settle(places: Places, labels: Labels, id: string, wanted: Label): Labels | null {
  const next = new Map(labels);
  next.delete(id);
  const moved = [...next].filter(([, label]) => overlaps(label.box, wanted.box)).map(([other]) => other);
  for (const other of moved) next.delete(other);
  next.set(id, wanted);
  for (const other of moved) {
    const place =
      findFree(places, next, other) ??
      (wanted.brief || labels.get(other)!.brief ? findFree(places, next, other, true) : undefined);
    if (!place) return null;
    next.set(other, place);
  }
  return next;
}

/** Gives a label without a place one that others can make. */
function makeRoom(places: Places, labels: Labels, id: string, brief: boolean): Labels | null {
  for (const wanted of places.candidates(id, brief)) {
    const next = settle(places, labels, id, wanted);
    if (next) return next;
  }
  return null;
}

const costOfAll = (labels: Labels) =>
  [...labels.values()].reduce((sum, { cost = 0, brief }) => sum + cost + (brief ? BRIEF_COST : 0), 0);

/** Moves a label off the lines where another one can stand aside for it, as long as all together stand better. */
function clearLines(places: Places, arranged: Labels, order: string[]): Labels {
  let labels = arranged;
  for (const id of order) {
    const own = labels.get(id);
    if (!own?.cost || own.cost < LINE_COST) continue;
    const before = costOfAll(labels);
    for (const wanted of places.candidates(id, own.brief)) {
      if (wanted.cost >= own.cost) break;
      const next = settle(places, labels, id, wanted);
      if (next && costOfAll(next) < before) {
        labels = next;
        break;
      }
    }
  }
  return labels;
}

/**
 * The labels that are drawn, each beside its node: in order of what matters
 * (`byImportance`) each takes the best place that covers no node, no label
 * placed before it and as few lines as can be. One that finds none leaves
 * its detail out; in a graph small enough to arrange, the others move aside
 * for it first. The name of a gateway or a large group that still has no
 * place lies over small hosts.
 *
 * `keep` holds places found before, such as at another zoom: a label keeps
 * its own as long as it is free there, so zooming moves none without need. With `only` no
 * label is drawn that `keep` does not hold.
 */
export function placeLabels(scene: Scene, keep?: Labels, only = false): Labels {
  const places = placesIn(scene);
  const ranked = byImportance(scene.nodes).filter(({ node }) => places.has(node.id));
  const order = ranked.map(({ node }) => node.id);
  const main = new Set(ranked.filter(({ tier }) => tier <= MAIN_TIERS).map(({ node }) => node.id));
  const arranged = scene.nodes.length <= ARRANGED_NODES;
  let labels: Labels = new Map();
  for (const id of order) {
    const kept = keep?.get(id);
    if (!kept) continue;
    const label = { ...places.labelAt(id, kept.place, kept.brief), overHosts: kept.overHosts };
    if (places.clear(id, label) && freeOf(labels, label.box)) labels.set(id, label);
  }
  const left = order.filter((id) => {
    if (labels.has(id) || (only && !keep?.has(id))) return false;
    const free =
      findFree(places, labels, id) ??
      (!arranged && main.has(id) ? (findFree(places, labels, id, true) ?? places.overHosts(id, labels)) : undefined);
    if (free) labels.set(id, free);
    return !free;
  });
  for (const id of left) {
    const aside = arranged ? makeRoom(places, labels, id, false) : null;
    const brief = aside ? undefined : findFree(places, labels, id, true);
    if (brief) labels.set(id, brief);
    else labels = aside ?? (arranged ? makeRoom(places, labels, id, true) : null) ?? labels;
    const over = main.has(id) && !labels.has(id) ? places.overHosts(id, labels) : undefined;
    if (over) labels.set(id, over);
  }
  if (arranged && !keep) labels = clearLines(places, labels, order);
  if (!only) addDetails(places, labels);
  return new Map(order.filter((id) => labels.has(id)).map((id) => [id, labels.get(id)!]));
}

/** Writes the detail again under each name that has the room for it where it stands. */
function addDetails(places: Places, labels: Labels) {
  for (const [id, { brief, place }] of [...labels]) {
    if (!brief || !places.hasDetail(id)) continue;
    const full = places.labelAt(id, place, false);
    const others = new Map(labels);
    others.delete(id);
    if (places.clear(id, full) && freeOf(others, full.box)) labels.set(id, full);
  }
}

/**
 * The labels with those the reader asked for: `reserved` is the room of the
 * selected edge's label, `always` (the selected and the focused node) say who
 * they are wherever they stand, `wanted` (a marked path) where a place is
 * clear of the nodes. Only a label in their way moves, or gives way when no
 * other place is free; every other one stays where it is.
 */
export function insist(
  scene: Scene,
  labels: Labels,
  { reserved, always, wanted }: { reserved?: Box; always: string[]; wanted: string[] },
): Labels {
  const asked = [...always, ...wanted].filter((id, i, all) => all.indexOf(id) === i);
  if (!reserved && asked.every((id) => labels.has(id))) return labels;
  const places = placesIn(scene);
  const next = new Map(labels);
  const settled: Box[] = reserved ? [reserved] : [];
  const taken = (box: Box) => settled.some((other) => overlaps(other, box));
  const evicted: string[] = [];
  const evict = (box: Box) => {
    for (const [id, label] of next)
      if (overlaps(label.box, box)) {
        next.delete(id);
        evicted.push(id);
      }
  };
  if (reserved) evict(reserved);
  for (const id of asked) {
    if (!places.has(id)) continue;
    let own: Label | undefined = next.get(id);
    if (!own) {
      const free = places.candidates(id).filter(({ box }) => !taken(box));
      own =
        free.find(({ box }) => freeOf(next, box)) ??
        free[0] ??
        (always.includes(id) ? places.labelAt(id, PLACES[0], false) : undefined);
    }
    if (!own) continue;
    next.delete(id);
    evict(own.box);
    next.set(id, own);
    settled.push(own.box);
  }
  for (const id of evicted) {
    if (next.has(id)) continue;
    const other = [...places.candidates(id), ...places.candidates(id, true)].find(
      ({ box }) => !(reserved && overlaps(reserved, box)) && freeOf(next, box),
    );
    if (other) next.set(id, other);
  }
  return next;
}
