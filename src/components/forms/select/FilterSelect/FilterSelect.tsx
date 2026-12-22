import { useState } from "react";
import { ArrowUpDown, ChevronDown, ListFilter } from "lucide-react";
import { cx } from "../../../../internal/cx";
import { Button } from "../../../actions/Button";
import { Menu, MenuGroup, MenuItem } from "../../../actions/Menu";
import { ChoiceGroup } from "../../choice/ChoiceGroup";
import "./FilterSelect.css";

export type FilterSelectProps<V extends string> = {
  /** The bar's button; the sheet's choices take `<id>-sheet`, since the bar's copy stays mounted behind the sheet. */
  id: string;
  /** Names the choice: "Role", "Sort by". It names the menu and leads the button's name in the bar, and heads the choices in the sheet. */
  label: string;
  /** The first choice, which shows everything ("All roles"); its value is `""`. A sort has none. */
  all?: string;
  value: V | "";
  options: readonly { value: V; label: string }[];
  onChange: (value: V | "") => void;
  /** Where the `FilterBarItem` draws it: `bar` or `sheet`. */
  place?: "bar" | "sheet";
  /** `filter` narrows the list and is set once it leaves `all`; `sort` orders it and is never set. */
  kind?: "filter" | "sort";
};

/**
 * One filter or the sort order of a list, for a `FilterBarItem`. In the bar
 * it is a button that names the filter ("Role") and, once it is set, its
 * choice after it ("Role: Administrator", the choice in the stronger
 * weight); the sort always shows its order ("Sort by: Newest"). It opens a
 * `Menu` of checkmarked choices; in the sheet it is the same choices
 * as a labelled list of radios. A filter set to anything but `all` takes
 * the selection look, and its `FilterBarItem` passes `active` so the folded
 * trigger counts it; a sort is never counted.
 *
 * **When to use:** one choice out of a few (up to about ten) above a list.
 * **When not to:** a choice of many or one typed → `ComboBox` in the sheet;
 * several values at once → `MultiComboBox`; a field in a form → `Select`.
 *
 * **Accessibility:** the button is named by what it shows, "Role" or
 * "Role: Administrator", so the name is the visible words; the
 * menu's choices are `menuitemradio`s, the one in force checked.
 */
export function FilterSelect<V extends string>({
  id,
  label,
  all,
  value,
  options,
  onChange,
  place = "bar",
  kind = "filter",
}: FilterSelectProps<V>) {
  const [open, setOpen] = useState(false);
  const choices: readonly { value: V | ""; label: string }[] =
    all === undefined ? options : [{ value: "", label: all }, ...options];
  if (place === "sheet") {
    return (
      <ChoiceGroup
        appearance="list"
        name={`${id}-sheet`}
        legend={label}
        options={choices}
        value={value}
        onChange={(next: string) => onChange(next as V | "")}
      />
    );
  }
  // A value that is no option any more still narrows the list, so it is named as it is.
  const current = choices.find((choice) => choice.value === value)?.label ?? (value || choices[0]?.label);
  const set = kind === "filter" && all !== undefined && value !== "";
  // A filter left at everything names only itself; a set one, the sort and a choice without "all" say what is in force.
  const shown = set || kind === "sort" || all === undefined;
  return (
    <Menu
      open={open}
      onOpenChange={setOpen}
      label={label}
      align="start"
      trigger={(props) => (
        <Button {...props} id={id} variant="secondary" className={cx("di-filter-select", set && "is-set")}>
          {kind === "sort" ? <ArrowUpDown aria-hidden /> : <ListFilter aria-hidden />}
          <span className="di-filter-select-text">
            <span className="di-filter-select-label">
              {label}
              {shown ? ":" : null}
            </span>
            {shown ? " " : null}
            {shown ? <span className="di-filter-select-value">{current}</span> : null}
          </span>
          <ChevronDown aria-hidden />
        </Button>
      )}
    >
      <MenuGroup label={label}>
        {choices.map((choice) => (
          <MenuItem
            key={choice.value}
            checked={choice.value === value}
            onSelect={() => {
              onChange(choice.value);
              setOpen(false);
            }}
          >
            {choice.label}
          </MenuItem>
        ))}
      </MenuGroup>
    </Menu>
  );
}
