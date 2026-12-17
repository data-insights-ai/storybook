import { isValidElement, useState, type ReactNode } from "react";
import { Button } from "../../../actions/Button";
import { Menu, MenuItem } from "../../../actions/Menu";

type Sort = "none" | "ascending" | "descending";
type Sortable = { children?: ReactNode; sort?: Sort; onSort: () => void };

const arrow = (sort: Sort | undefined) => (sort === "ascending" ? "↑" : sort === "descending" ? "↓" : null);

/** The columns of a head that a press sorts by, in their order. */
function sortableColumns(columns: ReactNode[]): Sortable[] {
  return columns.flatMap((column) =>
    isValidElement<Partial<Sortable>>(column) && column.props.onSort ? [column.props as Sortable] : [],
  );
}

/**
 * The order of a register whose rows are stacked as cards: there are no
 * columns left to press, so one button names the order and its menu holds
 * every sortable column. Choosing the column in force turns the order
 * round, as pressing its head does.
 */
export function SortBar({ label, columns }: { label: string; columns: ReactNode[] }) {
  const [open, setOpen] = useState(false);
  const sortable = sortableColumns(columns);
  if (sortable.length === 0) return null;
  const current = sortable.find((column) => arrow(column.sort) !== null);
  return (
    <div className="di-table-sortbar">
      <Menu
        open={open}
        onOpenChange={setOpen}
        label={label}
        align="start"
        trigger={(props) => (
          <Button {...props} variant="secondary" size="sm">
            <span className="di-table-sortbar-label">{label}</span>
            {current ? <span>{current.children}</span> : null}
            <span aria-hidden>{arrow(current?.sort) ?? "↕"}</span>
          </Button>
        )}
      >
        {sortable.map((column, at) => (
          <MenuItem
            key={at}
            checked={column === current}
            onSelect={() => {
              setOpen(false);
              column.onSort();
            }}
          >
            {column.children}
            {column === current ? (
              <span className="di-table-sort" aria-hidden>
                {arrow(column.sort)}
              </span>
            ) : null}
          </MenuItem>
        ))}
      </Menu>
    </div>
  );
}
