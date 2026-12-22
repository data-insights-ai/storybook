import { useState } from "react";
import { Download, FolderOpen, Plus } from "lucide-react";
import {
  Button,
  EmptyState,
  EmptyStateAction,
  EmptyStateIcon,
  FilterBar,
  FilterBarEnd,
  FilterBarItem,
  FilterSelect,
  Loading,
  Page,
  Panel,
  PanelActions,
  RecordCard,
  RecordStatus,
  SearchField,
  StatusPill,
  ToolbarAction,
} from "../..";

type Kind = "" | "open" | "closed";
export type ListCardState = "ready" | "loading" | "more" | "empty";

const cases = [
  { id: "0148", title: "Phishing wave on the finance mailboxes", line: "Twelve reports since Monday.", open: true },
  { id: "0147", title: "Outdated agent on srv-fs-02", line: "Stopped reporting after the last update.", open: true },
  { id: "0145", title: "Expired certificate on the mirror", line: "Renewed by Nora Feld at 09:12:04Z.", open: false },
  { id: "0143", title: "Login from an unknown network", line: "Confirmed as a travelling operator.", open: false },
];

/**
 * A list on a card, composed from the parts that exist: the panel's title
 * and its one action, the filter bar on the card's ground (no band), the
 * rows at the density's row height, and the states in the rows' place, inside
 * the card: the empty state, a filter that matches nothing with its way
 * back, the first load, and the next page loading at the end.
 */
export function ListCardScreen({ state = "ready" }: { state?: ListCardState }) {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<Kind>("");
  const shown =
    state === "empty"
      ? []
      : cases.filter(
          (entry) =>
            (kind === "" || entry.open === (kind === "open")) &&
            entry.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
        );
  const filtered = query.trim() !== "" || kind !== "";
  return (
    <Page>
      <Panel title="Cases" heading={2}>
        <PanelActions>
          <Button size="sm">
            <Plus aria-hidden /> New case
          </Button>
        </PanelActions>
        <FilterBar label="Filter cases" filtersLabel="Filters" countUnit="set" closeLabel="Close" doneLabel="Done">
          <FilterBarItem name="search" keep grow>
            {() => (
              <SearchField
                id="list-card-search"
                label="Search cases"
                placeholder="Title or host"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            )}
          </FilterBarItem>
          <FilterBarItem name="state" active={kind !== ""}>
            {(place) => (
              <FilterSelect
                id="list-card-state"
                place={place}
                label="State"
                all="Any state"
                value={kind}
                options={[
                  { value: "open", label: "Open" },
                  { value: "closed", label: "Closed" },
                ]}
                onChange={(value) => setKind(value as Kind)}
              />
            )}
          </FilterBarItem>
          <FilterBarEnd>
            <ToolbarAction icon={<Download aria-hidden />} label="Export" />
          </FilterBarEnd>
        </FilterBar>
        {state === "loading" ? <Loading shape="rows" rows={4} label="Loading cases" /> : null}
        {state !== "loading" && shown.length === 0 && filtered ? (
          <EmptyState title="No case matches" body="Try another word from the title, or show every state.">
            <EmptyStateAction>
              <Button variant="secondary" onClick={() => (setQuery(""), setKind(""))}>
                Clear filters
              </Button>
            </EmptyStateAction>
          </EmptyState>
        ) : null}
        {state !== "loading" && shown.length === 0 && !filtered ? (
          <EmptyState title="No cases" body="A case opens when a report needs a decision.">
            <EmptyStateIcon>
              <FolderOpen aria-hidden />
            </EmptyStateIcon>
            <EmptyStateAction>
              <Button variant="secondary">New case</Button>
            </EmptyStateAction>
          </EmptyState>
        ) : null}
        {state !== "loading" && shown.length > 0 ? (
          <div>
            {shown.map((entry) => (
              <RecordCard
                key={entry.id}
                layout="row"
                heading={false}
                title={entry.title}
                description={entry.line}
                href={`#case-${entry.id}`}
              >
                <RecordStatus>
                  <StatusPill tone={entry.open ? "warn" : "neutral"}>{entry.open ? "open" : "closed"}</StatusPill>
                </RecordStatus>
              </RecordCard>
            ))}
          </div>
        ) : null}
        {state === "more" ? <Loading label="Loading more cases" /> : null}
      </Panel>
    </Page>
  );
}
