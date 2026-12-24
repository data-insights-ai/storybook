import { fitRoom, fitView, MAX_FIT } from "../../view";
import { boundsOf, type Placed } from "./layout";

/** The most a layout is drawn out along the frame's longer side. */
const MAX_SPREAD = 1.6;
/** Up to this many nodes each is given the room its name takes; past it names give way instead. */
const ROOMY_NODES = 60;
/** The room of a name as it usually is, in pixels: the names themselves move no node. */
const NAME = { width: 120, height: 38 };
/** On a phone a name's room is at most this share of the frame. */
const NAME_SHARE = 0.3;
const NAME_ROUNDS = 120;
/** The last rounds keep only the shapes apart, by this much: in a full frame the names' rounds may push two together. */
const SHAPE_ROUNDS = 60;
const SHAPE_GAP = 6;

/**
 * The layout with the room of the frame in it: drawn out along the side on
 * which the frame has some left, and in a small graph with the nodes moved
 * apart until each has the room of a name under it, as far as the frame
 * allows. Only the layout and the frame's size decide, so the same graph in
 * the same frame is always the same drawing, whatever its nodes are called.
 */
export function withRoom(layout: Map<string, Placed>, width: number, height: number): Map<string, Placed> {
  const placed = spread(layout, width, height);
  return placed.size <= ROOMY_NODES ? apart(placed, width, height) : placed;
}

function spread(placed: Map<string, Placed>, width: number, height: number): Map<string, Placed> {
  const box = boundsOf(placed.values());
  const room = fitRoom(width, height);
  const fit = (span: number, across: number) => Math.min(MAX_FIT, across / Math.max(1, span));
  const ratio = fit(box.right - box.left, room.x) / fit(box.bottom - box.top, room.y);
  const wide = Math.min(MAX_SPREAD, Math.max(1, ratio));
  const tall = Math.min(MAX_SPREAD, Math.max(1, 1 / ratio));
  return new Map([...placed].map(([id, p]) => [id, { ...p, x: p.x * wide, y: p.y * tall }]));
}

type Body = { id: string; x: number; y: number; r: number; edge: { x: number; y: number } };

function apart(placed: Map<string, Placed>, width: number, height: number): Map<string, Placed> {
  const box = boundsOf(placed.values());
  const { k } = fitView(box, width, height);
  const room = fitRoom(width, height);
  const middle = { x: ((box.left + box.right) / 2) * k, y: ((box.top + box.bottom) / 2) * k };
  const bodies = [...placed].map(([id, p]): Body => ({
    id,
    x: p.x * k,
    y: p.y * k,
    r: p.r * Math.min(1, k),
    // How far it may go: its place in the fitted frame.
    edge: { x: Math.max(0, room.x / 2 - p.r * k), y: Math.max(0, room.y / 2 - p.r * k) },
  }));
  const name = Math.min(NAME.width, width * NAME_SHARE);
  // In a frame too full for every name each asks for less.
  const asked = bodies.reduce((sum, { r }) => sum + Math.max(name, 2 * r) * (2 * r + NAME.height), 0);
  const share = Math.min(1, (room.x * room.y) / asked);
  const part = (rounds: number, move: (a: Body, b: Body) => boolean) => {
    for (let round = 0; round < rounds; round++) {
      let moved = false;
      for (const [i, a] of bodies.entries()) for (const b of bodies.slice(i + 1)) moved = move(a, b) || moved;
      if (!moved) return;
      for (const body of bodies) {
        body.x = Math.min(middle.x + body.edge.x, Math.max(middle.x - body.edge.x, body.x));
        body.y = Math.min(middle.y + body.edge.y, Math.max(middle.y - body.edge.y, body.y));
      }
    }
  };
  part(NAME_ROUNDS, partNames(name * share, NAME.height * share));
  part(SHAPE_ROUNDS, partShapes);
  return new Map(bodies.map(({ id, x, y }) => [id, { ...placed.get(id)!, x: x / k, y: y / k }]));
}

/** Moves two nodes apart sideways or up and down, whichever is nearer, until the upper one's name fits between or beside them. */
const partNames = (width: number, height: number) => (a: Body, b: Body) => {
  const [upper, lower] = a.y <= b.y ? [a, b] : [b, a];
  const across = Math.max(width, a.r + b.r) - Math.abs(a.x - b.x);
  const down = upper.r + height + lower.r - (lower.y - upper.y);
  if (across <= 0.5 || down <= 0.5) return false;
  if (across < down) {
    const by = (across / 4) * (a.x <= b.x ? 1 : -1);
    a.x -= by;
    b.x += by;
  } else {
    upper.y -= down / 4;
    lower.y += down / 4;
  }
  return true;
};

/** Moves two shapes that touch apart, along the line between them. */
function partShapes(a: Body, b: Body) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy);
  const by = (a.r + b.r + SHAPE_GAP - length) / 2;
  if (by <= 0.25) return false;
  const [ux, uy] = length > 0 ? [dx / length, dy / length] : [1, 0];
  a.x -= ux * by;
  a.y -= uy * by;
  b.x += ux * by;
  b.y += uy * by;
  return true;
}
