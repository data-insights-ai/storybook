import { Ellipsis } from "lucide-react";
import { useState } from "react";
import { ChoiceGroup } from "../../forms/choice/ChoiceGroup";
import { FilterSelect } from "../../forms/select/FilterSelect";
import { SearchField } from "../../forms/text/SearchField";
import { TextField } from "../../forms/text/TextField";
import { Menu, MenuItem } from "../Menu";
import { Button } from "../Button";
import { FilterBar, FilterBarEnd, FilterBarItem, FilterBarSheet, type FilterBarProps } from "./FilterBar";

export type Criteria = {
  q: string;
  severity: "" | "critical" | "high";
  owner: "" | "me" | "none";
  view: string;
  sort: "newest" | "oldest" | "severity";
  tag: string;
};

export const none: Criteria = { q: "", severity: "", owner: "", view: "", sort: "newest", tag: "" };

const idFor = (id: string, place: string) => (place === "sheet" ? `${id}-sheet` : id);

/**
 * A list's filters: the search, two filters, a quick view and the sort
 * inline, a tag only in the sheet, a menu at the end.
 */
export function CaseFilterBar({
  initial = none,
  sheet = "complete",
  sticky,
}: {
  initial?: Criteria;
  sheet?: FilterBarProps["sheet"];
  sticky?: FilterBarProps["sticky"];
}) {
  const [criteria, setCriteria] = useState(initial);
  const [menu, setMenu] = useState(false);
  const set = (patch: Partial<Criteria>) => setCriteria((current) => ({ ...current, ...patch }));
  return (
    <FilterBar
      label="Filter cases"
      filtersLabel="Filters"
      countUnit="set"
      closeLabel="Close"
      doneLabel="Done"
      clearLabel="Clear all"
      count={criteria.tag ? 1 : 0}
      sheet={sheet}
      sticky={sticky}
      onClear={() => setCriteria(none)}
    >
      <FilterBarItem name="search" keep grow>
        {(place) => (
          <SearchField
            id={idFor("case-search", place)}
            label="Search cases"
            placeholder="Title, host or operator"
            value={criteria.q}
            onChange={(event) => set({ q: event.target.value })}
          />
        )}
      </FilterBarItem>
      <FilterBarItem name="severity" active={criteria.severity !== ""}>
        {(place) => (
          <FilterSelect
            id="case-severity"
            place={place}
            label="Severity"
            all="Any severity"
            value={criteria.severity}
            options={[
              { value: "critical", label: "Critical" },
              { value: "high", label: "High" },
            ]}
            onChange={(severity) => set({ severity })}
          />
        )}
      </FilterBarItem>
      <FilterBarItem name="owner" active={criteria.owner !== ""}>
        {(place) => (
          <FilterSelect
            id="case-owner"
            place={place}
            label="Owner"
            all="Anyone"
            value={criteria.owner}
            options={[
              { value: "me", label: "Assigned to me" },
              { value: "none", label: "Unassigned" },
            ]}
            onChange={(owner) => set({ owner })}
          />
        )}
      </FilterBarItem>
      <FilterBarItem name="view" active={criteria.view !== ""}>
        {(place) => (
          <ChoiceGroup
            appearance="segments"
            name={idFor("case-view", place)}
            legend="Show"
            hideLegend={place === "bar"}
            options={[
              { value: "", label: "All" },
              { value: "open", label: "Open" },
              { value: "waiting", label: "Waiting" },
              { value: "closed", label: "Closed" },
            ]}
            value={criteria.view}
            onChange={(view: string) => set({ view })}
          />
        )}
      </FilterBarItem>
      <FilterBarItem name="sort">
        {(place) => (
          <FilterSelect
            id="case-sort"
            place={place}
            kind="sort"
            label="Sort by"
            value={criteria.sort}
            options={[
              { value: "newest", label: "Newest" },
              { value: "oldest", label: "Oldest" },
              { value: "severity", label: "Severity" },
            ]}
            onChange={(sort) => set({ sort: sort || "newest" })}
          />
        )}
      </FilterBarItem>
      <FilterBarSheet>
        <TextField
          id="case-tag"
          label="Tag"
          value={criteria.tag}
          onChange={(event) => set({ tag: event.target.value })}
        />
      </FilterBarSheet>
      <FilterBarEnd>
        <Menu
          open={menu}
          onOpenChange={setMenu}
          label="More actions"
          align="end"
          trigger={(props) => (
            <Button variant="secondary" iconOnly aria-label="More actions" {...props}>
              <Ellipsis aria-hidden />
            </Button>
          )}
        >
          <MenuItem onSelect={() => setMenu(false)}>Save this view</MenuItem>
        </Menu>
      </FilterBarEnd>
    </FilterBar>
  );
}
