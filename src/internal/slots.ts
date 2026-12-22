import { Children, cloneElement, Fragment, isValidElement, type ElementType, type ReactNode } from "react";

/**
 * Splits `children` into the elements of `type` and the rest, so a frame can
 * place a named slot where its docs promise whatever order the caller wrote.
 * Every element keeps the key of its place in the caller's markup, so a list
 * that grows before a sibling never remounts it, and two lists may share ids.
 */
export function takeSlot(children: ReactNode, type: ElementType): [ReactNode[], ReactNode[]] {
  const slot: ReactNode[] = [];
  const rest: ReactNode[] = [];
  for (const child of Children.toArray(children)) {
    if (isValidElement(child) && child.type === type) slot.push(child);
    else rest.push(child);
  }
  return [slot, rest];
}

/**
 * The children with every Fragment opened, at any depth, so slots written
 * inside `<>…</>` (or a list returned from a map) are found like direct ones.
 * An element's key names its fragment too, so it stays unique and stable.
 */
export function unwrapped(children: ReactNode): ReactNode[] {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement<{ children?: ReactNode }>(child) || child.type !== Fragment) return [child];
    return unwrapped(child.props.children).map((inner) =>
      isValidElement(inner) ? cloneElement(inner, { key: `${child.key}/${inner.key}` }) : inner,
    );
  });
}
