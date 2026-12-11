import type { ReactNode } from "react";
import { cx } from "../../../internal/cx";
import "./IconTile.css";

/**
 * One icon on a small square tile, the lead of a row or a card. `variant` is
 * the tile's look: `neutral` on the surface, `inverse` on navy, `ok` for
 * something healthy. The icon inside is decorative; the text beside the tile
 * carries the meaning.
 *
 * `size="md"` leads a row of one line; `"lg"` stands in a column of
 * thumbnails (a file without a preview among images), as large as they are:
 * a thumbnail beside it takes `--di-tile-lg` for its side, so the names
 * after both stand in one column.
 */
export function IconTile({
  children,
  variant = "neutral",
  size = "md",
}: {
  children: ReactNode;
  /** Which of the three tile looks. */
  variant?: "neutral" | "inverse" | "ok";
  /** `md` beside one line; `lg` the size of a thumbnail, `--di-tile-lg`. */
  size?: "md" | "lg";
}) {
  return <span className={cx("di-tile", `di-tile-${variant}`, size === "lg" && "di-tile-lg")}>{children}</span>;
}
