import { useState } from "react";
import { Download, UserPlus } from "lucide-react";
import {
  NoticeText,
  Button,
  CellStack,
  ConfirmDialog,
  DataTable,
  DetailSection,
  DetailSectionForm,
  Dialog,
  DialogFooter,
  Fact,
  FactList,
  FilterBar,
  FilterBarEnd,
  FilterBarItem,
  FilterSelect,
  Loading,
  Notice,
  NoticeAction,
  NoticeBody,
  NoticeIcon,
  NoticeTitle,
  Page,
  PageHeader,
  PageHeaderAside,
  PageHeaderMeta,
  PageHeaderTitle,
  Pagination,
  Panel,
  SearchField,
  Select,
  StatusPill,
  TableBody,
  TableCell,
  TableColumn,
  TableEmpty,
  TableFooter,
  TableHead,
  TableRow,
  ToolbarAction,
} from "../..";
import { listWords, members, type Member, type Role } from "./members.sample";

const pageSize = 6;

/**
 * A list page: the header orients and holds the one primary action, the
 * filter bar narrows the list, the table sits on a panel with its count
 * and pages under it, and a row opens its member beside the list. A filter
 * that matches nothing says so in the table, with its way back. While the list
 * loads it keeps its shape; when it fails it says so in its place.
 */
export function ListPageScreen({
  lang = "en",
  state = "ready",
  query = "",
}: {
  lang?: "en" | "de";
  state?: "ready" | "loading" | "error";
  query?: string;
}) {
  const w = listWords[lang];
  const [q, setQ] = useState(query);
  const [role, setRole] = useState<Role | "">("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<Member>();
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  // Another member, or none, always starts in the read view.
  const show = (member?: Member) => (setOpen(member), setEditing(false));

  const shown = members.filter(
    (m) => `${m.name} ${m.email}`.toLowerCase().includes(q.trim().toLowerCase()) && (role === "" || m.role === role),
  );
  const pages = Math.max(1, Math.ceil(shown.length / pageSize));
  const current = Math.min(page, pages);
  const rows = shown.slice((current - 1) * pageSize, current * pageSize);

  return (
    <>
      <Page width="list">
        <PageHeader lede={w.lede}>
          <PageHeaderTitle>{w.title}</PageHeaderTitle>
          {state === "ready" ? <PageHeaderMeta>{w.meta.join(" · ")}</PageHeaderMeta> : null}
          <PageHeaderAside>
            <Button shortcut="n">
              <UserPlus aria-hidden />
              {w.invite}
            </Button>
          </PageHeaderAside>
        </PageHeader>

        <FilterBar
          label={w.filter}
          filtersLabel={w.filters}
          countUnit={w.filtersSet}
          closeLabel={w.close}
          doneLabel={w.done}
        >
          <FilterBarItem name="search" keep grow>
            {() => (
              <SearchField
                id="screen-members-search"
                label={w.search}
                placeholder={w.searchHint}
                value={q}
                onChange={(e) => (setQ(e.target.value), setPage(1))}
              />
            )}
          </FilterBarItem>
          <FilterBarItem name="role" active={role !== ""}>
            {(place) => (
              <FilterSelect
                id="screen-members-role"
                place={place}
                label={w.role}
                all={w.allRoles}
                value={role}
                options={[
                  { value: "owner", label: w.roleFilter.owner },
                  { value: "admin", label: w.roleFilter.admin },
                  { value: "member", label: w.roleFilter.member },
                ]}
                onChange={(next) => (setRole(next), setPage(1))}
              />
            )}
          </FilterBarItem>
          <FilterBarEnd>
            <ToolbarAction icon={<Download aria-hidden />} label={w.export} />
          </FilterBarEnd>
        </FilterBar>

        {state === "loading" ? (
          <Loading label={w.loading} shape="table" rows={pageSize} delay={0} />
        ) : state === "error" ? (
          <Notice tone="danger">
            <NoticeIcon />
            <NoticeText>
              <NoticeTitle>{w.errorTitle}</NoticeTitle>
              <NoticeBody>{w.errorBody}</NoticeBody>
            </NoticeText>
            <NoticeAction>
              <Button variant="secondary">{w.retry}</Button>
            </NoticeAction>
          </Notice>
        ) : (
          <Panel padded={false}>
            <DataTable caption={w.caption} narrow="stack">
              <TableHead>
                <TableColumn width="fill" pinned>
                  {w.columns.name}
                </TableColumn>
                <TableColumn>{w.columns.role}</TableColumn>
                <TableColumn>{w.columns.seat}</TableColumn>
                <TableColumn align="end">{w.columns.seen}</TableColumn>
              </TableHead>
              <TableBody>
                {rows.map((member) => (
                  <MemberRow
                    key={member.id}
                    member={member}
                    lang={lang}
                    active={open?.id === member.id}
                    onOpen={() => show(member)}
                  />
                ))}
                {rows.length === 0 ? (
                  <TableEmpty message={`${w.emptyTitle} ${w.emptyBody}`}>
                    <Button variant="ghost" size="sm" onClick={() => (setQ(""), setRole(""))}>
                      {w.clear}
                    </Button>
                  </TableEmpty>
                ) : null}
              </TableBody>
              <TableFooter>
                <span>
                  {w.shown((current - 1) * pageSize + 1, (current - 1) * pageSize + rows.length, shown.length)}
                </span>
                {pages > 1 ? (
                  <Pagination
                    page={current}
                    pages={pages}
                    onPageChange={setPage}
                    label={w.pages}
                    previousLabel={w.previous}
                    nextLabel={w.next}
                    pageLabel={w.page}
                  />
                ) : null}
              </TableFooter>
            </DataTable>
          </Panel>
        )}

        <Dialog
          open={open !== undefined}
          onClose={() => show()}
          eyebrow={open ? w.roles[open.role] : ""}
          title={open?.name ?? ""}
          lede={open?.email}
          closeLabel={w.close}
        >
          <DetailSection
            key={open?.id}
            title={w.roleSection}
            heading={3}
            editLabel={w.edit}
            editing={editing}
            onEdit={() => setEditing(true)}
          >
            <FactList layout="columns">
              <Fact label={w.role}>{open ? w.roles[open.role] : ""}</Fact>
              <Fact label={w.seatFact}>{open?.seat ? w.assigned : w.none}</Fact>
            </FactList>
            <DetailSectionForm
              saveLabel={w.save}
              cancelLabel={w.cancel}
              onSubmit={() => setEditing(false)}
              onCancel={() => setEditing(false)}
            >
              <Select id="screen-member-role" label={w.role} mono={false} defaultValue={open?.role}>
                <option value="owner">{w.roles.owner}</option>
                <option value="admin">{w.roles.admin}</option>
                <option value="member">{w.roles.member}</option>
              </Select>
            </DetailSectionForm>
          </DetailSection>
          <DialogFooter>
            <Button variant="danger" onClick={() => setConfirm(true)}>
              {w.remove}
            </Button>
          </DialogFooter>
        </Dialog>
      </Page>
      <ConfirmDialog
        open={confirm}
        tone="danger"
        title={w.confirmTitle(open?.name ?? "")}
        body={w.confirmBody}
        confirmLabel={w.confirmLabel}
        cancelLabel={w.cancel}
        onConfirm={() => (setConfirm(false), show())}
        onClose={() => setConfirm(false)}
      />
    </>
  );
}

function MemberRow({
  member,
  lang,
  active,
  onOpen,
}: {
  member: Member;
  lang: "en" | "de";
  active: boolean;
  onOpen: () => void;
}) {
  const w = listWords[lang];
  return (
    <TableRow active={active} onSelect={onOpen}>
      <TableCell pinned>
        <CellStack primary={member.name} secondary={member.email} prose />
      </TableCell>
      <TableCell label={w.columns.role}>{w.roles[member.role]}</TableCell>
      <TableCell label={w.columns.seat}>
        {member.invited ? (
          <StatusPill tone="warn">{w.invited}</StatusPill>
        ) : (
          <StatusPill tone={member.seat ? "ok" : "neutral"}>{member.seat ? w.seat : w.noSeat}</StatusPill>
        )}
      </TableCell>
      <TableCell label={w.columns.seen} align="end" mono>
        {member.lastSeen === "" ? w.never : member.lastSeen}
      </TableCell>
    </TableRow>
  );
}
