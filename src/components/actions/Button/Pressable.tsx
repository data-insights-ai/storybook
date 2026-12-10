import type { AnchorHTMLAttributes, ButtonHTMLAttributes, Ref } from "react";
import type { useRender } from "@base-ui/react/use-render";
import { cx } from "../../../internal/cx";
import { renderInto } from "../../../internal/renderInto";
import "./Pressable.css";

type Common = {
  /** `block` takes the width it is given, for a card or a tile; `inline` stays in its line, for a title that opens a menu. */
  layout?: "block" | "inline";
};

/** `href` decides the element, as on `Button`: none is a `<button>`, an `href` an `<a>`, `render` a router's link. */
type ButtonProps = Common &
  ButtonHTMLAttributes<HTMLButtonElement> & { href?: never; render?: never; ref?: Ref<HTMLButtonElement> };
type LinkProps = Common & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "type"> & { href: string; render?: never };
type RenderProps = Common &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "type" | "href"> & { href?: never; render: useRender.RenderProp };

/**
 * A press with no face of its own: a native button (or link) that draws
 * nothing but the focus ring, round a face the caller composes from the
 * library: a `RecordCard`, a tile, a figure, a title with its mark.
 *
 * **When to use:** the whole of a rich face is the one target: a card that
 * opens its record, a tile that picks a choice, a conversation's title that
 * opens its menu (as `Menu`'s `trigger`). **When not to:** anything with a
 * label is a `Button`; a word or a name that opens a record is a
 * `TextLink`; a row of a table is a `DataTable` row; a face that holds a
 * second control (a button, a link, a field) cannot sit in a press, since
 * one control may not hold another: give that face its own link instead.
 *
 * **Look:** none: no ground, frame, padding, hover or type of its own; the
 * face keeps its look, and the text inherits its colour and font. The focus
 * ring is the system's, round the face, at a surface's radius when the face
 * is a surface. On a touch screen its hit area reaches 44px round a small
 * face.
 *
 * **Accessibility:** a `<button>` (`type="button"`), or an `<a>` with `href`
 * or `render`. Its name is the face's text, read as one phrase, so keep
 * headings and lists out of a face that is a button; an `aria-label` holds
 * the words the face shows (WCAG 2.5.3).
 */
export function Pressable(props: ButtonProps | LinkProps | RenderProps) {
  const { layout = "block", className: extra, render, ...rest } = props;
  const className = cx("di-press", "di-hit", layout === "inline" && "is-inline", extra);
  if (render !== undefined) return renderInto(render, { ...rest, className });
  if (props.href !== undefined) {
    const { children, ...anchor } = rest as AnchorHTMLAttributes<HTMLAnchorElement>;
    return (
      <a {...anchor} className={className}>
        {children}
      </a>
    );
  }
  const { type = "button", ...button } = rest as ButtonHTMLAttributes<HTMLButtonElement>;
  const { children: face, ...native } = button;
  return (
    <button {...native} type={type} className={className}>
      {face}
    </button>
  );
}
