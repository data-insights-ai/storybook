/** The box that places an absolutely positioned child: its nearest positioned or transformed ancestor. */
function holderOf(host: Element): Element {
  for (let up: Element | null = host; up; up = up.parentElement) {
    const style = getComputedStyle(up);
    if (style.position !== "static" || style.transform !== "none" || style.translate !== "none") return up;
  }
  return document.documentElement;
}

/** A length of `translate`, in pixels of the box it moves. */
const shift = (value: string | undefined, size: number) =>
  !value ? 0 : value.endsWith("%") ? (parseFloat(value) / 100) * size : parseFloat(value) || 0;

/**
 * A pseudo-element has no client rect; an absolutely placed one is read
 * from its used offsets and size, moved by its `translate`. One in the flow
 * counts as its element's box.
 */
export function pseudoBox(host: Element, pseudo: "::before" | "::after") {
  const style = getComputedStyle(host, pseudo);
  const holder = style.position === "absolute" ? holderOf(host) : host;
  const outer = holder.getBoundingClientRect();
  if (style.position !== "absolute")
    return { left: outer.left, top: outer.top, right: outer.right, bottom: outer.bottom };
  const frame = getComputedStyle(holder);
  const width = parseFloat(style.width);
  const height = parseFloat(style.height);
  const [dx, dy] = style.translate === "none" ? [] : style.translate.split(" ");
  const left = outer.left + parseFloat(frame.borderLeftWidth) + parseFloat(style.left) + shift(dx, width);
  const top = outer.top + parseFloat(frame.borderTopWidth) + parseFloat(style.top) + shift(dy, height);
  return { left, top, right: left + width, bottom: top + height };
}
