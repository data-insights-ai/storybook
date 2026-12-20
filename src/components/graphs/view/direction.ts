export type Direction = "left" | "right" | "up" | "down";

const AXES: Record<Direction, [number, number]> = {
  left: [-1, 0],
  right: [1, 0],
  up: [0, -1],
  down: [0, 1],
};

/**
 * The node an arrow key moves to: the nearest one that lies in that
 * direction, within 60 degrees of it, a node straight ahead before one
 * as near but off to the side. Null when none lies that way.
 */
export function nextInDirection(
  from: string,
  direction: Direction,
  points: Map<string, { x: number; y: number }>,
): string | null {
  const origin = points.get(from);
  if (!origin) return null;
  const [ax, ay] = AXES[direction];
  let best: string | null = null;
  let bestScore = Infinity;
  for (const [id, point] of points) {
    if (id === from) continue;
    const dx = point.x - origin.x;
    const dy = point.y - origin.y;
    const along = dx * ax + dy * ay;
    const across = Math.abs(dx * ay - dy * ax);
    if (along <= 0 || across > along * Math.tan(Math.PI / 3)) continue;
    const score = along + 2 * across;
    if (score < bestScore) {
      bestScore = score;
      best = id;
    }
  }
  return best;
}
