import { shown } from "../../../src/checks/surfaces";
import { PANS } from "../focus/clip";
import { describe } from "./paint";

const HIDES = /hidden|clip/;
const SCROLLS = /auto|scroll/;

/** The widest line of an element's own text, as drawn. */
function textBox(el: Element): { left: number; right: number } | null {
  let left = Infinity;
  let right = -Infinity;
  for (const node of el.childNodes) {
    if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const line of range.getClientRects()) {
      if (line.width === 0) continue;
      left = Math.min(left, line.left);
      right = Math.max(right, line.right);
    }
  }
  return right > left ? { left, right } : null;
}

/**
 * Text cut at the side of a box that does not scroll: a letter sliced at a
 * card's edge, a value nobody can read. A box that ends its line in an
 * ellipsis says so and passes, except a table's cell: its column is there to
 * hold the value. What scrolls sideways in its own frame is not cut.
 */
export function cutoffFindings(root: Element): string[] {
  const findings: string[] = [];
  for (const el of root.querySelectorAll<HTMLElement | SVGElement>("*")) {
    if (el.closest(".di-sr, defs, title, desc") || !shown(el, el instanceof SVGElement)) continue;
    const text = textBox(el);
    if (!text) continue;
    for (let box: Element | null = el; box && box !== document.body; box = box.parentElement) {
      const style = getComputedStyle(box);
      if (SCROLLS.test(style.overflowX) || box.matches(PANS)) break;
      if (!HIDES.test(style.overflowX)) continue;
      const cell = box.closest("td, tbody th");
      if (style.textOverflow === "ellipsis" && !cell) break;
      const edge = box.getBoundingClientRect();
      // A box a pixel or two wide is the visually hidden pattern or a column folded away.
      if (edge.width <= 2) break;
      const over = Math.round(Math.max(text.right - edge.right, edge.left - text.left));
      if (over < 2) continue;
      findings.push(
        `${describe(el)} "${(el.textContent ?? "").trim().slice(0, 32)}" is cut ${over}px by ${describe(box)}`,
      );
      break;
    }
  }
  return findings;
}
