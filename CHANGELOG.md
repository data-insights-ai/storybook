# Changelog

Each release, newest first: what changed and what a product has to do to take it. Releases before 0.24.0 are described by their tags' commits.

## 0.68.0

- `DataTable`, `InfiniteTable`, `CursorTable`: rows are chosen for an action with `selection`, `TableSelectColumn` and `TableSelectCell` (types `TableSelection`, `RowSelection`). The head's box says all, some or none; Shift with a click or the space bar takes a range; the box's whole cell is its target, 44px on a touch screen, and never opens the row; Up and Down move from box to box; clearing from the selection bar hands the focus to the head's box. On a phone the box leads the card and the head's box shows its label. A product that placed a `Checkbox` in a `TableCell` by hand replaces it:

  ```jsx
  <DataTable caption="Devices" indexed={false} selection={{ keys: devices.map((d) => d.id), selected, onChange: setSelected }}>
    <TableHead>
      <TableSelectColumn label="Select every device on this page" />
      …
    <TableRow key={d.id}>
      <TableSelectCell rowKey={d.id} label={`Select ${d.name}`} />
  ```

- `Figure`: `href` (with `onClick` for an app that routes itself) or `render` makes the whole figure a link, named by its label and value, with a chevron after the label; in a `FigureRow` too.
- `FigureRow`: figures that do not fit one row take equal rows of any size, so six stand in two or three columns on a phone; five still stack, since no figure stands alone under the others.
- `CellStack`: `primaryWidth="20rem"` wraps the value at that width and `secondaryWidth` the lines under it, also beside a filling column and in a name without a space; a `CellBadge` child stands beside the value.
- `CellSecondary`, `PageHeaderLede`, `DialogLede`: a line that holds an element, in place of the `secondary` or `lede` string. Text a person wrote reads in its own direction: `<CellSecondary><span dir="auto">{note}</span></CellSecondary>`.
- `DataTable`, `layout="measured"`: text a cell keeps for a screen reader, such as an icon button's name, no longer widens its column once the table scrolls sideways.
- `DataTable`: a selection bar inside the table's frame is as tall as the filter bar it replaces, so choosing a row no longer moves the rows.
- `./checks`: on a phone the way back of `PageSections` is the page's frame and may stand on the bare ground. A product that added `.di-page-sections-back` to `GROUND` itself takes that out.

## 0.67.0

- `NetworkGraph`: every node of a graph small enough to read has its name. A name stands under, over or beside its node, off the lines where another place is free, and is not cut at the frame of the fitted view. In a dense graph the details give way first, then the names of small hosts; danger, hubs, gateways and large groups are named before them. Names keep their places while the reader selects, pans and zooms.
- `NetworkGraph` places its nodes differently, once: they take the shape of the frame, and those of a small graph stand further apart. A screenshot of a graph changes; a test that reads a node's position may.
- `./checks`: the list of a `Split variant="list"` is a surface. A product that added `.di-split-list` to `SURFACES` itself takes that out.
- `InfiniteTable`, `CursorTable`: a page that a live update of the list cancelled is asked for once more; before, the list could stop at its end without a button, or call the page failed. `onLoadMore` and `fetchNextPage` may return the promise of the fetch: hand it on, and the table knows when the fetch is over and asks for nothing while it runs. Without it the table waits a second. A page that fails is now asked for twice before the retry button shows; a test that counts the requests may change.
- `DataTable narrow="stack"`: a stacked row carries its tint and its selection edge itself. The selection box of a chosen row, or of the row under the pointer, no longer covers the first letters of the first label, and after dark the tint no longer lies on the values twice.

## 0.66.1

- `DataTable layout="measured"`, `InfiniteTable`, `CursorTable`: where a component of the caller draws several columns, the filling column is found again. Before, a longer value widened the grid past its frame, and the grid could measure itself without end.
- `FilterBar`: what was folded while the fallback font stood comes back once the font has loaded and it fits.

## 0.66.0

- `PageHeader`: beside a title of several lines `PageHeaderMeta` keeps a column of 18rem; before, it could shrink to one letter a line.
- `Chart`, `TrendChart`, `Seismograph`: the axis labels and the values at a mark keep the system's text colours. Recharts 3.11 writes its own grey into them, too weak on a dark ground.
- `Seismograph`: periods shorter than a day are labelled where a day starts, or at a round hour while there is room, no longer at every nth period. New `formatTick` gives the axis a shorter form than the tooltip; without it the axis keeps `formatX`.
- `Distribution`: a row's `href` links its label to what it counts. `totalLabel` and `totalValue` may be left out where the page states the total already.
- `PlanCard`: a long feature wraps beside its dot instead of below it, and a badge in `PlanAction` keeps its own width.

## 0.65.0

A review of every source file. What a product has to look at comes first, then what is new, then what now works as it should.

**Breaking, or likely to change a product's tests**

- A modal `Dialog` (and with it `ConfirmDialog`, `ShortcutHelp` and the sheet of a `FilterBar`) renders at the end of `document.body`, in the theme, density, language and direction of the place it is written in. A form in a dialog is no longer a form inside its opener's form, and its submit no longer reaches that form's `onSubmit`; a click in a dialog no longer reaches the handlers of its React parents. A docked dialog still stands in the page's side column.
- `Dialog`: `onClose` is called only when the reader asked to close it, not when the caller sets `open` to false. A caller that leaves `open` true after `onClose` keeps the dialog. `ConfirmDialog` clears the text typed for `confirmText` each time it opens or closes; while `busy` it ignores Escape and Back.
- Controls that have reached their end keep the focus and say `aria-disabled` instead of `disabled`: the arrows of `Pagination`, the steps of `QuantityField`, the retry of a `LoadError` while it counts down.
- `Pagination` shows the first, the current and the last page in a window of 600px and below, so it fits a phone with 44px targets.
- `InfiniteTable`: `aria-rowcount` is -1 while `hasMore`. `memoryKey` names the register and its query: a new key is a new list. Home and End scroll the list.
- `TableRow onSelect` answers a plain click on the row only, not one in its dialogs or menus, nor the end of a drag that marks text.
- `CursorTable` with a `FilterBar` or a `Toolbar` shows loading and failure inside the table, so the search keeps its words and the focus. It reads past pages without a row.
- `SearchField` generates its `id`; it is no longer `search`. `MultiComboBox` with `freeEntry` and `options={[]}` draws the list field and needs `toggleLabel`; leave `options` out for a plain text field. `TextArea` and `CompletingTextArea` have three `rows` unless told otherwise.
- `DateField` and `DateRangePicker` report an empty value while the typed day does not exist in the month. `parseDateRange` and `periodOf` read ISO dates only. A disabled date field is not submitted with its form.
- `SidebarProvider` stores only a choice the person made, never the default. Its shortcut is Cmd or Ctrl with the key, not with Shift and not behind a dialog.
- `ProposalPanel`: the fold's heading stands one level below the question, and without `whyLabel` it takes `label`.
- `NetworkGraph` places its nodes differently, once: from now on a weight, a name or the order they come in moves nothing.
- `EventTimeline` with `lanes`: events without a drawn lane are no longer picked or named on hover.
- Class names: `.di-choice` no longer carries `is-disabled`; `.di-record-title-line` is always there.
- Component slots nothing used are gone: `--di-panel-border`, `--di-modal-width`, `--di-shell-rail-width`, `--di-shell-drawer-width`, `--di-shell-logo-width`, `--di-confidence-track-height`, `--di-chart-card-min`, `--di-chain-label-min`.
- `di-lint-tokens` also reads one-line rules, rem and em, and the `font` shorthand, and exits with 2 when it is given no path or finds no stylesheet. The surface check of `./checks` reports visible `aria-hidden` text on the bare ground; a fixed layer and a decorative graphic do not count.

**New**

- `ConfirmConsequences` (`items`): the list of consequences a `ConfirmDialog` draws, for a question with a third answer, which is a `Dialog placement="center"` with its own footer.
- `Button wrap`: a label that names a record runs onto more lines, inside a long word where it must, instead of past its card. A `Toolbar` on a phone gives such a button its row.
- `Loading shape="rows"`: the rows of a list alone, where its title and search already stand. `inset="surface"` keeps a gap from what follows it.
- `failedLabel` on `CopyValue`, `SecretReveal` and `TechnicalDetails`, `copyFailed` in the labels of `LoadError`: said when the browser refuses to copy. The value is then selected for the reader's own copy key, with or without the label.
- `TableEmpty` with an empty `message` leaves the row to its children. `Steps variant="list"` draws a `StepFooter`.
- `Chart` gives any series key its colour: that of `p95 ms` is `var(--color-p95_20_ms)`.
- `data-brand="false"` takes a region back to the neutral marks.

**Forms**

- Dates and times take what is typed: 29 February, a day over another month's, separators, the hour a clock change skips. A pending range is applied only with its last day. Enter submits the form. A `<fieldset disabled>` around them switches them off, and a keyboard that composes its text leaves no letter in a segment. A `DateRangePicker` narrower than 780px (900px on a touch screen) shows one month.
- `MultiComboBox freeEntry`: a comma, a semicolon or a space typed on a touch keyboard makes an entry, as on a desktop.
- `MultiComboBox` keeps values that have no option, also while options load, and its remove buttons are tab stops. Escape in a `ComboBox` keeps the value.
- `QuantityField` takes negative numbers and does not submit an invalid one. `FileField` replaces its file when another is dropped on the row, and says when it refuses one.
- `ChoiceGroup appearance="toggles"`: in a container narrower than the row the cells shrink together, so the last day of a week is no longer cut off at 320px.
- `LevelMeter`: the last lit segment takes the zone of the reading; 1% and 99% are neither empty nor full.

**Dialogs and messages**

- `Dialog`: a body that scrolls and holds nothing to focus is a tab stop named by the title. The actions of a `DialogFooter` stacked on a touch screen stand far enough apart for their targets. The scrim closes a dialog only when the press began there. A centred dialog stands above the on-screen keyboard. In Safari too the focus returns to the opener. A closing dialog fades out with its content, which leaves the page when the fade ends.
- `Toasts` and `ToastRegion` over an open modal `Dialog`: the receipt stands on the dialog, above its footer, and can be used there. The text of a `TableEmpty` or an `EmptyState` that appears comes into a status that already stands, which is what screen readers announce.
- `Toasts` wait while they are pointed at or focused, and `Infinity` keeps one. A `Tooltip` opens inside a dialog, and its text wraps. A blocked link runs no handler.

**Tables and layout**

- `Panel`, `Page`, `Disclosure`, `DetailSection`, `RecordCard`, `SignIn` and the tables keep the state and the focus of their content when a slot beside it comes or goes.
- `DataTable layout="measured"`, `InfiniteTable` and `CursorTable`: a table that opened on `TableEmpty` measures its columns on the first rows, and a longer value that arrives later widens its column instead of being cut. A table that scrolls sideways has its tab stop, its pinned name and its shade from the first paint. The row that holds the focus stays drawn however far it is scrolled away. A table one pixel wider than its frame is a tab stop too, so the keyboard can scroll it.
- `Panel narrow="inline"` and `"bleed"`: a labelled action no longer runs past the card on a phone.
- `DetailSection`: Escape cancels the edit alone, not a dialog around it. `PageSections` keeps its navigation below the app bar. `DisclosureGroup single` opens the first `defaultOpen`. A table in a `Disclosure` is inset by 12px.

**Records, text and navigation**

- `RecordCard`: controls in the body of a linked record can be pressed. `ClampText` opens when the focus reaches a hidden link. Long words break in `Prose`, long ids in a `TextLink mono`; components inside `Prose` keep their own look. `CodeBlock` always reads from left to right. `PlanGrid` gives an empty slot no room.
- `CommandBar` highlights the first row of results that arrive late. `Tabs` leaves arrows with a modifier to the browser. `Breadcrumb` folds again for another record. Page keys do nothing in an open menu or list.
- `BrandLogo`, `SignIn` and the sidebar's brand follow the theme of the region they stand in.

**Charts, graphs and timelines**

- `NetworkGraph`: edges between the same two nodes run side by side, the label of the selected edge covers no node and no name, and without `onOpen` Enter selects. The keyboard does not reach an edge: list the edges beside the graph. A node or an edge with `tone="danger"` carries an exclamation mark beside its colour, in the legend too.
- `--di-chart-highlight` is a darker gold in daylight, 3.6:1 on a surface instead of 2.4:1.
- Labels in `EventTimeline`, `NetworkGraph` and `TrendChart` are placed by the width their text has, in any script. A pinch on a trackpad zooms `EventTimeline`, `NetworkGraph` and `FlowEditor` in Safari; on a touch screen two fingers may start close together, and a pinch in a graph selects nothing.
- `EventTimeline`: zoom, pinch and pan keep the instant under the pointer, also across a folded stretch. Days start at local midnight across a clock change, and long records get months and years. The last value of a score runs to the end. A double click zooms out on an empty place only; keys with Ctrl, Cmd or Alt stay the browser's. With `useTimelineView`, a record that grows keeps the reader's view.
- `Seismograph`: the scrubber follows the time axis and can be dragged. `TrendChart`: projected bars are dashed outlines, values below 1 get decimals, a marker outside the data is not drawn. `Distribution` rounds to whole percents. `PeriodTimeline` leaves out a tick or a marker beyond its axis. `ChainTimeline` names merged markers by their steps ("01, 03").

**Touch, forced colours and right to left**

- On a touch screen the segments of a date, the arrows of `Pagination`, the "+N more" of a `TagList`, the action of a sidebar group and small controls in a `Disclosure`, a stacked table and a banner `Notice` keep their full 44px target; the box around them no longer cuts it. A `Toolbar` whose labels are all hidden draws no empty label row.
- An app installed on a desktop no longer takes a shorter window for an on-screen keyboard. A Home Screen app on iOS is known without a manifest too, and its keyboard inset no longer counts the status bar.
- In forced colours the chosen, current and pressed states, chart colours and table rows can be told apart. Components set in a right-to-left page mirror their edges, arrows and keys.

**Upgrade**

- A test that looks for a dialog inside the rendered container looks in `document.body` (`screen` or `within(document.body)`). A test for a disabled arrow or step asks for `aria-disabled`. A test that reads `aria-rowcount` expects -1 until the last page.
- A field in a modal dialog that belonged to a form around the dialog takes that form's `id` in its `form` attribute, or the dialog its own `onSubmit`. Code that relied on `onClose` after setting `open` to false runs where it sets it.
- Give `memoryKey` the query as well as the register. Add `failedLabel` where a value is copied.
- A portal, a `--di-panel-title-min: 0` or a wrapping rule a product added around these cases can go.

## 0.64.0

- New `FlowEditor` (Graphs): a flow of steps drawn from top to bottom, a trigger first; a step with `branches` (a condition, a parallel step) forks into columns side by side that join again, nested as deep as the data. It is controlled: `onAdd(kind, at)` and `onMove(stepId, to)` report a change and the caller passes the new `steps`; `addFlowStep` and `moveFlowStep` apply one to a tree of `FlowStep`s. A drop point stands before, between and after the steps of every list; a kind from the palette (`kinds`) or a placed step is dragged onto one. Without a drag, each drop point is an "Add step" button with the kinds, and each step's menu moves it up, down or to another branch (also Alt with an arrow key). Arrow keys move between steps; a click, Enter or Space selects one (`onSelect`). A step's `state` (waiting, running, done, failed, skipped) and `problem` show in a run's view. Once an added or moved step stands in the flow, a polite live region says where (`moved`, `added` labels); a move the caller did not apply is neither announced nor followed by the focus. `addFlowStep` clamps an index outside the list and leaves the flow as it is for a branch it does not hold. Its words are `flowEditorLabels.en`, `.de` and `.es`.
- `NetworkGraph`: its pan, zoom, fit and arrow-key code moved to a module both graphs share; nothing changes on screen.
- Upgrade: nothing breaks.

## 0.63.1

- `PageHeader` (console tier): a title is no longer capped at 960px (`--di-page-title-measure` is `none`): without a `PageHeaderAside` it stays on one line while the row has room.
- `PageHeader` with a `PageHeaderAside`: the actions keep their column beside the title again, also over a `lede`, so a long title wraps at their left edge into two even lines instead of running above the buttons. This takes back the whole-row title of 0.62.1.
- `DetailSection`: on a section narrower than 30rem the `lede` runs under the title and the button whenever the section has one action, also one from `DetailSectionActions` (such as a button that opens a side `Dialog`), not only Edit.
- Upgrade: nothing breaks; a product may still set `--di-page-title-measure`. A screenshot of a page with a long title, or of such a section on a phone, changes.

## 0.63.0

- `TableHead` takes `sortLabel` ("Sort by", in the reader's language). In a `narrow="stack"` table whose rows are stacked as cards, one button then names the order and its menu holds the sortable columns; choosing the column in force turns the order round. Without `sortLabel` the sortable heads stay under each other above the first card, as before. Wider, where the rows are a grid, nothing changes.
- `DetailSection`: on a section narrower than 30rem whose only action is Edit, the `lede` runs the whole width under the title and the button instead of breaking beside the button.
- Upgrade: nothing breaks. Pass `sortLabel` to the `TableHead` of a stacked table with `onSort` columns: `<TableHead sortLabel="Sort by">`.

## 0.62.1

- `PageHeader` (console tier): a title is measured to 960px instead of 680px (`--di-page-title-measure`).
- `PageHeader` with a `lede` and a `PageHeaderAside`: the actions stand beside the lede only, so a long title takes the whole row instead of wrapping beside an empty column. On a header of 56rem or wider this holds while `PageHeaderStatus` is absent or empty; with a state beside the name the columns stay as they were. Below 40rem nothing changes.
- Upgrade: nothing breaks. A screenshot of a page with a long title changes.

## 0.62.0

- `DateField` and `DateRangePicker`: the calendar's month above the grid is a month select and a year select, so a month years away is two choices instead of many clicks on the month buttons. Both are native selects, reached by Tab and changed with the arrow keys. Years run from 50 before today to 10 after it, or from `min` to `max`; months outside `min` and `max` are not offered. The month shown is still announced as it changes.
- New optional labels `month` and `year` (default "Month" and "Year") name the selects in `DateFieldLabels` and `DateRangeLabels`.
- Upgrade: nothing breaks. Pass `month` and `year` in the product's language.

## 0.61.0

- `NetworkGraph`: `onUp` and `upLabel` give the controls a button that goes back up to the level above, such as from a zone's networks to the zones. It stands first, before zoom in, and shows only with both props.
- Upgrade: nothing breaks.

## 0.60.2

- `Disclosure`: a folded disclosure inside an open one keeps its chevron pointing down. Only the open disclosure's own chevron turns, and only its own head keeps the open shading.
- `DataTable layout="measured"` (and `InfiniteTable`, `CursorTable`): a head whose columns change, such as a selection column shown only while rows can be chosen, is measured again. Before, the widths locked for the old columns stayed, shifted onto the wrong ones, and a filling column could shrink to a few pixels with its label over the next one. A grid laid out in a hidden panel (a tab not shown) is measured once it shows, never at no width.
- Upgrade: nothing breaks.

## 0.60.1

- The dependency `lucide-react` moves from `^0.544.0` to `^1.88.0`. No prop and no export of the package changes; the components take the icon names Lucide 1 gives as current. A product on lucide-react 1 now bundles one copy.
- What a screen shows: Lucide 1 redrew a few icons the components draw themselves: the tick in `Notice tone="success"`, the calendar in `DateField` and `DateRangePicker`, the page in `FileField`. Same size and stroke, slightly different lines; a screenshot baseline that shows them changes.
- Lucide 1 sets `aria-hidden` on an icon without an accessible name. The components already hid their decorative icons and name the labelled ones through `Icon label`, so nothing a screen reader reads changes.
- The dependency `@tanstack/react-virtual` moves from `3.14.17` to `3.14.32`. From 3.14.21 a virtualizer measures its frame by `clientHeight` instead of `offsetHeight`; `InfiniteTable` in a frame behaves the same in a browser. A test that fakes the frame's height (jsdom) sets both.
- Upgrade: take lucide-react 1 in the product as well, so it bundles one copy. The old icon names stay valid in Lucide 1 as aliases, the brand icons (`Github`, `Slack` and the like) are gone. Renamed in the stories and pattern screens, old → new, same drawing:

  | 0.x name | 1.x name |
  | --- | --- |
  | `AlertCircle` | `CircleExclamationPoint` |
  | `AlertTriangle` | `TriangleExclamationPoint` |
  | `OctagonAlert` | `OctagonExclamationPoint` |
  | `ShieldAlert` | `ShieldExclamationPoint` |
  | `CheckCircle2` | `CircleCheck` |
  | `MoreHorizontal`, `MoreVertical` | `Ellipsis`, `EllipsisVertical` |
  | `Building2` | `BuildingComplex` |
  | `FileCheck2` | `FileCheckCorner` |
  | `Link2` | `LinkHorizontal` |
  | `Trash2` | `Trash` |

## 0.60.0

- `hintTone="warn"` on `FieldHint` and every field that takes a `hint` (`ChoiceGroup`, `TextField`, `Select`, `DateField`, `TimeField`, `QuantityField` and the rest): the line under a control says what choosing there risks, before anyone chooses, with the warning icon in the status warn colour. The control stays valid, unlike `error`; the line stays the control's description, so a screen reader reads it with the control.
- Upgrade: nothing breaks. A product that showed such a warning as a `Notice` beside a control, outside its description, can pass it as the control's `hint` with `hintTone="warn"`.

## 0.59.0

- New slot `--di-pane-inset`: a product sets it on a pane it draws itself (a conversation, a list pane), and a `Notice variant="line"` or a `Loading` with `inset="surface"` in that pane starts its words at that inset, so they line up with the pane's own head. Unset, they take the inset of the surface they stand in, as in 0.58.0.
- `Flyout align`: `"end"` (the default, as before) or `"start"`, the edge of the trigger, or of the `anchor`, the panel lines up with, as on `Menu`.
- Upgrade: nothing breaks. A pane of a product's own sets `--di-pane-inset` (for example `var(--di-space-16)`, `var(--di-space-12)` on a phone); a trigger at the start of its control passes `align="start"` to its `Flyout`.

## 0.58.0

- `AppShellContent height="fill"`: for a view that scrolls itself (a conversation, a map, a board). The page is the window below the bar and never scrolls; the blocks above take what they need and the last child the rest, so it scrolls in its own frame and what stands at its foot stays in view. On a phone the view is the screen, without gutter or gap. A `Panel` given a height lets its content shrink, so a frame in it scrolls.
- `Panel narrow`: how a panel stands on a phone. `stack` (the default, as before) drops the meta and actions under the title; `inline` is for a collection: the title wraps beside its actions and never drops them, the lead reads as a quiet lede in the hint size, an `EmptyState`'s body is set at the hint size; `bleed` is that without a surface, for the one collection of a page, its rows at the page's gutter.
- `Notice variant="line" inset="surface"` and `Loading inset="surface"` (shape `inline`): in a pane that runs its content to its edges, the words start at the inset of the surface they stand in, while a line's rules span the pane.
- `Button size="field"`: as tall as a field (and as wide, icon only), for a button inside a field's frame or beside it; on a touch screen that is the 44px target itself.
- `Menu anchor` and `Flyout anchor`: a ref to the control the trigger sits in (a composer, a search). The plane opens against that control, clear of all of it and aligned to its edge, instead of against the trigger.
- `TabPanel gap` (16, the default, 8 or 4) sets the space under the strip; `TabPanel fill` fills a frame of a fixed height under the strip, and its child fills the panel, so the frame does not jump between tabs.
- `EntryList align="center"`: an entry's end stands at the middle of a lead taller than a line (an avatar beside a name and an address), not on its first line's baseline.
- `IconTile size="lg"`: the side of a thumbnail, the new token `--di-tile-lg` (48px comfortable); a thumbnail beside it takes the same token. `--di-tile-md` is the standard tile.
- New `Pressable`: a native button or link with no face of its own, round a face composed from the library (a card that opens its record, a tile, a title that opens its `Menu` as its `trigger`). Only the focus ring is its own; on a touch screen its hit area reaches 44px. `layout` block (the default) or inline; `href` and `render` as on `Button`.
- Touch targets: `TextLink`, an icon-only `Button`, `SidebarMenuButton`, a collapsible `SidebarGroup`'s heading, `MenuItem` (also outside a menu's plane) and a `Button` in a bottom `Dialog` already reach 44px on a touch screen (`pointer: coarse`) by default since 0.48.0: rows and options are 44px tall, other controls keep their look and their hit area reaches the target. Nothing changes here; a narrow window with a mouse keeps the desk sizes.
- Upgrade: nothing breaks. A product can replace its own overrides with the props above: a full-height page, a phone layout of a list card, a pane inset on line notices and waits, a field-high button, a plane offset under a composite control, a tab panel that fills its frame, an entry's end centred on an avatar, a thumbnail-size tile, a raw button round a card. Its own 44px rules for the controls named under touch targets can go.

## 0.57.2

- `AppShellBar`: what is held under the bar (a sticky toolbar, filter bar or table head, `--di-sticky-top`) stops right at its foot. Before, it stopped 1px lower, because the bar's height already holds its bottom rule, and a line of the list scrolling under them showed between the two. Tab scrolls a control 1px less far clear of the bar, for the same reason.
- Upgrade: nothing to change.

## 0.57.1

- `Toolbar sticky="top"` takes the ground of the surface it stands on (the panel's, on the bare page the page's), as a sticky `FilterBar` does. Before, a toolbar without `frame="bar"` had no ground: held over a list, such as a filter bar with a note under it, it showed the rows scrolling under it between its controls.
- The layers that stay in view while the page scrolls are tokens, lowest first: `--di-layer-list-head` (a list's held head), `--di-layer-list-bar` (the filter or selection bar over it), `--di-layer-foot-bar` (the unsaved-changes band), `--di-layer-app-bar`. The values are unchanged.
- Upgrade: nothing to change. A product that painted a ground behind its own sticky toolbar can drop it.

## 0.57.0

- `NetworkGraph`: each gateway stands among the groups it joins, and gateways keep apart; before, every gateway was pulled to the centre, so with several gateways their groups mixed and edges ran across other nodes. A gateway's links are short and strong, other links weaker, and the room kept round a node is larger, so labels fit.
- `NetworkGraph`: a label covers no node (the selected or focused node's label always shows, under it), and a label whose room under its node is taken stands over it before it is left out. Before, a crowded node lost its label while the room above it was free.
- `NetworkGraph`: only the keyboard's focus moves the view to a node near the edge. Before, the first click of a double click on such a node moved it, so the second click missed and the node did not open.
- `NetworkGraph`: on a frame narrower than 900px the room kept round the layout is a share of its width (8%) instead of 72px a side, so a phone draws the layout larger.
- `NetworkGraph`: every node lands in another place than in 0.56.1, and a fitted graph on a wide frame is drawn a little smaller (more room round a gateway's groups and their labels, 44px above and below the layout instead of 16 and 40): a screenshot baseline of a `NetworkGraph` changes.
- Upgrade: nothing to change in code. A focus that follows a press on the drawing, a product's own `focus()` on a node among them, no longer moves the view. A product that drew traffic between two groups of one gateway as a direct edge can run it through the gateway (group to gateway, gateway to group), so the gateway stands between them and no edge crosses it.

## 0.56.1

- `Notice variant="line"`: a title that wraps continues under its first word, not under the dot. Before, on a phone the second line started at the dot.
- `Notice variant="line"` may hold several `NoticeTitle`s: one line each, under one rule, instead of two notices with two rules and a gap between them.
- Upgrade: put two calm facts that belong together in one line notice instead of two.

## 0.56.0

- New group `Graphs/` with `NetworkGraph`: zones, networks, hosts and gateways as nodes, traffic as edges, readable up to a few hundred nodes. The caller folds a larger set (a `folded` node); the graph never does. The layout is computed once from a fixed seed, so the same data always lands in the same places and nothing moves. A drag pans, Ctrl or Cmd with the wheel and a pinch zoom, the toolbar zooms in, out and back to the whole (`zoomInLabel`, `zoomOutLabel`, `fitLabel`). A click or Space selects a node, Enter or a double click opens it (`onOpen`), a click selects an edge (`onSelect(id, "node" | "edge")`); the drawing is one Tab stop and the arrow keys move between nodes. `marked` nodes and edges dim the rest; `NetworkGraphLegend` names the marks.
- New dependency: `d3-force` (ISC), for the layout.
- `Dialog dismissal="required"`: a step the page cannot go on without, such as a new version the page needs. It is a modal `alertdialog` with `closedby="none"` and no close button; Escape, Back and the scrim do not close it, and it opens again should the browser close it anyway (browsers let a page refuse only one close request per press, so a second Escape or Back used to close it while the product still held it open). `onClose` is never called; only the dialog's own action leaves it. The default is `dismissible`, as before.
- Upgrade: nothing to change.

## 0.55.0

- The design system is under the datAInsights Design System License (`LICENSE`) instead of all rights reserved: it may be used, copied and changed to build, run and distribute datAInsights products and changed versions of them. Using it in another product is not allowed, and the names and logos are not licensed. `package.json` names the licence.
- Upgrade: nothing to change.

## 0.54.4

- `RecordBody` with one child (a `TechnicalDetails`, a `Disclosure`) spans the record. Before, the child was only as wide as its content, so a short value left a disclosure narrower than the row.
- `RecordCard layout="row"` whose head ends in a `RecordStatus` with no actions after it: below a 400px record the state goes under the name, as labelled actions already did. Before, it stayed beside the name down to 288px, so at a phone's width the detail line wrapped beside the pill.
- Upgrade: drop a product's own rules that stretch a record body's disclosure or move a row's state under its name.

## 0.54.3

- Fix: in a checkbox or radio list on a touch screen or a narrow window, the box lies above its row's 44px target, so a pointer on the box reaches the input rather than the label over it (automated clicks were refused as covered; a tap toggled the option either way).

## 0.54.2

- `ChoiceGroup` on a touch screen or a narrow window: the rows of a checkbox or radio list stand a 44px target apart, and each row's target reaches half the gap above and below it, so a tap anywhere on a row toggles its option and no two targets overlap. The list's outer edges stay where they were. Before, the rows stood about 8px apart and each label's grown target overlapped its neighbours'.
- Upgrade: drop a product's own touch rules for `.di-choice-list` rows.

## 0.54.1

- Fix: a `DetailSection` inside a `Panel` or a dialog has no tone of its own, also when the product's styles load after the design system's; before, its own background and shadow could show as a box inside the panel.

## 0.54.0

- New `SidebarMenuAction`: an item's action (one `Menu` behind an icon-only small ghost `Button`), written after its `SidebarMenuButton`. It shares one slot at the row's end with the badge: the badge at rest, the action on hover, focus within the item and while its menu is open. The badge fades and stays in the item's accessible name. A row without a badge keeps the slot free, so its label never runs under the action. Hidden in the collapsed rail and on a touch screen.
- New story: `Navigation/Sidebar` → Row Actions.
- Upgrade: a product that places its own action over a sidebar row moves it into `SidebarMenuAction` and drops its positioning and hover rules.

## 0.53.6

- `MultiComboBox`: a chosen option's check sits on the middle of its label's first line, also in an option with lines under its label (`detail`, `marks`). Before, it stood about 1.5px above that line there.
- The mark and the words of a menu choice and of a `MultiComboBox` option stand in the shared option primitive's `.di-option-choice`: `.di-menu-choice` → `.di-option-choice`.
- Upgrade: a product's CSS that names `.di-menu-choice` names `.di-option-choice`; nothing else to do.

## 0.53.5

- `MenuItem` with `checked` and `MenuCheckboxItem`: the check sits on the middle of the label's first line in a row of any height. Before, it was placed from the row's top, so on a touch screen, whose rows are 44px, it stood about 8px above a one-line label, and about 2px at a desk. The mark and the label now stand together in `.di-menu-choice`, centred in the row.
- Upgrade: nothing to do; drop a product's own nudging of a menu's check mark.

## 0.53.4

- `Flyout` focuses only when it opens: a new `onOpenChange` while it is open (a page that passes an inline callback and re-renders on every keystroke) no longer pulls the focus back to the panel. When it opens, what its content focused itself (`autoFocus`) keeps the focus; else the element marked `data-autofocus`, else the first field, else the panel, as in a `Dialog`. Before, the panel took the focus after its content had.
- `Flyout`: a press in a menu, list or dialog opened from the panel no longer closes the panel, as its Escape already did not.
- `Button` keeps an `aria-disabled` it is given: the button looks disabled, stays in the tab order and its press (click, Enter, Space, a form's submit) does nothing, as while `loading`. Before, the attribute was dropped and the button acted.
- `Dialog`: new prop `initialFocus`, `field` (the first field, or the title with none) or `title`. An element marked `data-autofocus` still comes first. Default: `field`, except a `bottom` sheet on a touch screen, which now opens on its title, so a search above a picker's choices no longer raises the keyboard over them; a tap on the field brings it.
- New stories: `Overlays/Flyout` → Opens On Its Field, Opens On A Marked Element, Keeps Open Under Its Dialog; `Actions/Button` → Focusable Disabled; `Overlays/Dialog` → A Phone Picker With A Search, Opens On Its Title.
- Upgrade: drop a product's own refocusing of a field in a `Flyout`, its outside-press guard for layers opened from one, and its wrapper that kept `aria-disabled` on a `Button`; set `initialFocus="field"` on a bottom sheet that should raise the keyboard on a touch screen.

## 0.53.3

- `Dialog` at the bottom (and at the side, which also stands on the window's bottom edge) keeps the screen's safe area under its last row: on an iPhone in a Home Screen app the row no longer lies on the home indicator, where a swipe leaves the app. The room is the larger of the dialog's inset and the new slot `--di-safe-bottom` (`env(safe-area-inset-bottom)`); while a keyboard is in, the sheet stands on the keyboard and keeps its inset only. `DateRangePicker`'s phone sheet reads the same slot.
- `useKeyboardInset()`: turning the phone starts the tallest visible height from the visual viewport. Only a turn while typing in a browser tab starts from `window.innerHeight`, which a tab keeps whole under the keyboard, so a keyboard kept through the turn still counts. Before, every turn started from the window's height, and a visible part that iOS 26 left short (WebKit bug 297779) counted as a keyboard at the next focus: `data-keyboard` was set and `--di-keyboard-inset` held the missing part.
- `SidebarGroupLabel` beside a `SidebarGroupAction` stays on one line in every density and never breaks inside a word: it gives up its end padding to the actions, a name longer than its room ends in an ellipsis, and the label keeps the whole name as its accessible name. With a chevron and two icon-only actions, "Direct messages" fits in compact and comfortable and is cut in spacious, whose mono labels keep their 0.1em tracking. A heading without actions still wraps, between words only, and hyphenates a word of twelve letters or more. Two actions in a heading stand a gap apart.
- New stories: `Overlays/Dialog` → A Phone Picker Above The Home Indicator; `Navigation/Sidebar` → Headings Beside Actions.
- Upgrade: drop a product's own padding of a bottom dialog for the home indicator; give a group heading's actions `iconOnly`.

## 0.53.2

- `AppShellBarEnd`: the overflow button shown while its popover loads hands the focus to the loaded trigger. Before, a keyboard that had reached the button lost the focus to the page when the trigger replaced it.
- Removed stories that only showed a component after dark through the theme global, which the dark test pass already renders: `Patterns/Register` → Night, `Forms/Choice/Radio` → Disabled Selected Night, `Forms/Choice/Checkbox` → Disabled Checked Night, `Forms/Select/ComboBox` → Night, `Charts/Seismograph` → Night, `Navigation/Sidebar` → Dark, `Actions/FilterBar` → Night. The toolbar's theme shows any story after dark.
- Flaky tests failed the tag runs of 0.53.0 and 0.53.1, as they had those of 0.47.0 to 0.50.0, so 0.53.0 was never published; 0.53.2 carries 0.53.0 and 0.53.1. The stories no longer act on the overflow button before its popover has loaded or expect a phone sheet's choice before its history step, the chart motion test no longer runs under a pointer an earlier test left, the browser projects share the cores instead of opening a page per core each, and CI runs the tests on four runners in the Playwright image.
- Upgrade: nothing to do; take 0.53.0's upgrade notes if coming from 0.52.0.

## 0.53.1

- `useKeyboardInset()` finds the keyboard in a Home Screen app on iOS. The keyboard is in while a field that takes typing is focused (a textarea, a text-like input, contenteditable, not read-only) and the visual viewport is shorter than the tallest it was at this width by more than 150px; turning the phone measures anew. The inset is that tallest height less the visual viewport's top and height. Before, the keyboard counted as in only below three quarters of `window.innerHeight`, which a Home Screen app shrinks with the keyboard, so `open` stayed false, `--di-keyboard-inset` stayed 0 and a composer padded by it stayed under the keyboard. A visual viewport that iOS 26 leaves short after the keyboard went (WebKit bug 297779) no longer counts as a keyboard once the field is left. `--di-visible-top` and `--di-visible-height` are unchanged: the visual viewport's `offsetTop` and `height`.
- New story: `Shell/KeyboardInset` → Composer in a Home Screen app; the page's docs say when the keyboard counts as in.
- Upgrade: drop a product's own keyboard detection for Home Screen apps.

## 0.53.0

- `MenuSubmenu` drills in on a phone or a touch screen (`(max-width: 720px), (pointer: coarse)`), as a phone's own menus do: the menu around it (a `Menu`, or the `role="menu"` of a product's action sheet) shows the submenu's items in its place, under a back row with the item's label and a back chevron, and eases from its height to the submenu's; the items slide in, held still under `prefers-reduced-motion`. The focus goes to the first item; the back row, ArrowLeft or Escape return to the item that opened it. Before, the submenu opened as a box beside its item and covered the sheet, its item and the current choice. At a desk it still opens beside its item. New prop `backLabel` (default "Back"), read before the label on the back row: "Back, Remind me".
- `MenuSubmenu`'s current choice is a slot, `MenuSubmenuDetail`, written among its items, that holds words or a component (a `StatusPill`); it stays part of the item's name. The `detail` prop is gone.

  ```tsx
  // before
  <MenuSubmenu label="Remind me" detail="Off">…</MenuSubmenu>
  // after
  <MenuSubmenu label="Remind me" backLabel={t("back")}>
    <MenuSubmenuDetail>Off</MenuSubmenuDetail>
    …
  </MenuSubmenu>
  ```

- `Menu`: a press on the trigger of an open menu closes it. Before, the press took the focus from the menu, that blur closed it and the click opened it again.
- `useKeyboardInset()`: when a keyboard comes in, the focused field's form is scrolled into view only where it fits the frame that scrolls around the field (a dialog's body, the page, less its scroll padding); otherwise the field alone, so a field in a tall form no longer ends under a dialog's footer. `--di-visible-top` and `--di-visible-height` are unchanged.
- `ToastRegion` (and so `Toasts`) at the bottom stands above a bar of the product's own that carries `data-toasts-above` (a composer, a player): while a receipt is shown it measures the bar and follows its size, the window's and the keyboard's. `--di-toast-offset` is the gap above the bar.
- New stories: `Actions/Menu` → Submenu on a phone, Submenu on a phone open, Trigger closes (Submenu and keys shows a component as the detail); `Shell/KeyboardInset` → Field in a tall form; `Feedback/Toast/Toasts` → Above a bar.
- Upgrade: replace `detail="…"` with a `MenuSubmenuDetail` child and pass `backLabel` in the product's language; drop a product's own scrolling of a field in a tall form after `useKeyboardInset`; put `data-toasts-above` on a bottom bar and drop a hand-set `--di-toast-offset` that cleared it.

## 0.52.0

- `FactList layout="stacked"`: a `mono` value longer than its column (a URL, a key) breaks where it would leave the column, and only there; one that fits keeps its parts together.
- `Notice variant="line"`: the title is set at the body size, semibold, in the reading face (before: 18px in the display face, louder than the panel it stood in).
- A form's number field (`Stack variant="form"`) keeps the form's width: only its input is short, so its hint reads on the form's measure instead of wrapping at 10rem.
- `Toasts` and `ToastRegion` take `placement="top"` for a screen whose bottom holds a composer or a Send button; at the bottom the region stands above an on-screen keyboard. New slot `--di-toast-offset` (16px) moves it clear of a bar of the product's own.
- New stories: `Feedback/Toast/Toasts` → At the top; `Records/FactList` → Stacked checks a long endpoint; `Feedback/Notice` → Line All Clear checks the title's size; `Layout/Stack` → Form checks a number's hint.
- Upgrade: drop a product's own breaking of stacked mono facts, its smaller line-notice titles and its toast offsets; set `placement="top"` on `Toasts` where the bottom holds a composer.
- Two story checks wait for their menu and their change instead of reading them at once; on a busy CI runner they failed, so 0.49.0 and 0.50.0 were not published. 0.51.0 carries both.

## 0.51.0

- `useKeyboardInset()`: follows an on-screen keyboard while any component uses it and returns `{ open, inset, top, height }`. On the root it keeps `--di-keyboard-inset` (what the keyboard covers from the window's bottom edge), `--di-visible-top` and `--di-visible-height` (the part the reader sees) and `data-keyboard` while a keyboard is in; when one comes in, the focused field is scrolled into view with its form. It replaces the dialog's own visual-viewport follower; `Dialog` and `Toolbar sticky="bottom"` use it themselves.
- `Dialog` sheets are as tall as the part the reader sees, so their footer stays above the keyboard; the unsaved-changes bar (`Toolbar sticky="bottom"`) stands on the keyboard, and the page keeps the keyboard's height free at its end and in its scroll padding, so Tab and a tap bring a field clear of both.
- A side `Dialog` is the whole width on a screen up to 720px (before: 400 or 480px of a wider phone).
- On a screen up to 720px a form's select and number take the form's width.
- A `DangerAction` in a narrow `Panel tone="danger"` (under 36rem) stacks: its text, then its button under it at the start.
- New stories: `Shell/KeyboardInset` → Sheet above the keyboard, Bar above the keyboard, Composer on the keyboard (a phone with a simulated keyboard); `Layout/Panel` → Danger in a narrow panel; `Layout/Stack` → Form checks the phone measure.
- Upgrade: set `interactive-widget=resizes-visual` in the viewport meta, call `useKeyboardInset()` once in the shell, pad a bar of your own by `--di-keyboard-inset` and read `data-keyboard` on the root for layouts of your own; drop a product's own visual-viewport hook, its full-width side dialog, form field and danger-row rules for phones.

## 0.50.0

- `Menu` and `Flyout` open in the top layer (a manual popover) beside their trigger, tied to it by CSS anchor positioning where the browser has it and placed by script elsewhere, so no scroll frame, transformed row or stacking context cuts them off or covers them. Before, `Flyout` was absolutely positioned under its trigger.
- A menu or flyout that fits neither below nor above its trigger opens where there is more room, limited to it, and scrolls inside; it is placed again when the window, the on-screen keyboard (the visual viewport) or its own size changes (a submenu, a new item).
- `MenuSubmenu`: an item that opens a submenu beside it (`aria-haspopup="menu"`; ArrowRight, Enter, Space or a press open it with the focus on its first item, ArrowLeft or Escape close it), with an optional `detail`, the current choice.
- `MenuItem shortcut` (and `shortcutLabel` for how the keys read): the key caps at the item's end and `aria-keyshortcuts`; hidden on a touch screen.
- `MenuCheckboxItem`: a `menuitemcheckbox` that a click, Enter or Space turns on or off, the menu staying open.
- `ShortcutHelp` takes `open` and `onOpenChange`, for a product that opens it on a key of its own (Ctrl+/ from a text field); "?" still opens it.
- `Flyout size="sm"`: as wide as its content, up to the 440px of `md` (the default).
- `ToastRegion` is a polite live region (`role="status"`) from the start, so a receipt that appears in it is announced once; `Toast` itself is no longer a `status`. A tap on a receipt on a touch screen holds it until it is dismissed, and `Toasts duration` sets how long a receipt stays (6000ms by default).
- New stories: `Actions/Menu` → Submenu and keys, Checkbox items, Fits the window; `Overlays/Flyout` → In a scroll frame; `Overlays/ShortcutHelp` → On a key of the product; `Feedback/Toast/Toasts` → Announced and held.
- Upgrade: drop a product's own top-layer lifting of a flyout, its own menu height limit, its in-place submenus and key caps, its radio pair standing in for a checkbox, its dispatched "?" for a second key and its live region around `Toasts`. A test that found a receipt by `getByRole("status")` inside the region finds the region itself now.

## 0.49.0

- A list composes on its card by default. In a `Panel` the `FilterBar` (or the selection bar in its place) keeps the page's rhythm (`--di-rhythm-toolbar`) to what follows it, also with its sheet's dialog between them in the markup and when the first row is a linked `RecordCard`, whose target reaches above it; before, the bar touched the first row and its focus ring. The same holds on a `Page`. `Loading` after the rows keeps a row's gap from them. The filter bar and the empty state draw no band, frame or inset of their own on the card.
- `RecordCard layout="row"` in a list (beside other rows) is at least the density's row height (`--di-row-h`, 44px on a touch screen), its content centred.
- `Switch layout="row"` reaches its container's end, so its switch lines up with a card's other actions (before: at most 36rem wide; `--di-switch-row-width` is gone).
- A `Panel`'s title beside a labelled action takes the width they leave and wraps balanced; the actions drop under it only when that is less than `--di-panel-title-min` (12rem). Before, a long title could break after its first word.
- New stories: `Patterns/List on a card` (List on a card, Empty, Loading, Loading more), `Layout/Panel` → Long title beside an action, `Forms/Switch` → Row in a card.
- Upgrade: drop a product's own gaps between a filter bar and its rows, its own padding around an empty state or a loading line on a card, and any `--di-switch-row-width`.

## 0.48.1

- The first published release since 0.46.0: it carries 0.47.0 and 0.48.0, whose tags did not publish because a check failed on CI.
- A `DataTable`'s foot keeps its text 12px from its edge in compact too (`--di-inset-tight`; before 8px).

## 0.48.0

- The hit area is apart from the look. On a touch screen a control keeps the size and the place it has on a desk, in every density, and its hit area (`.di-hit`) reaches 44px round its centre: `Button` of every size and icon only (before: only `sm` and the link; `md` and `lg` grew to 44px), `TextLink`, a `Checkbox`'s or `Radio`'s label, `Dialog`'s close (before: grew to 44px), the sidebar drawer's close (before: grew to 44px) and a collapsible `SidebarGroup`'s heading. Compact no longer draws its controls at the comfortable heights on a touch screen. A field is still the 44px target itself (its frame is where a finger writes), and so are rows and options, which touch their neighbours, and the command bar's input row; a button in a `FilterBar` or a `Toolbar` that holds a field stands as tall as the field, so the row stays one line.
- A collapsible `SidebarGroup`'s heading is at least 24px tall everywhere (`--di-target-min`), with a group action beside it or not.
- New story: `Foundations/Space and shape` → Hit area, the controls with their hit area drawn.
- Upgrade: drop a product's own hit areas around the controls above and its own 44px target property; for a control of its own, use `--di-target` (44px on every screen). A layout that counted on a 44px `md` button on a phone gets the desk height, 32px.

## 0.47.0

- Density has a third step: `data-density="spacious"` beside `compact` and `comfortable` (still the default). Spacious is about 8/7 of comfortable: controls 32 / 36 / 40px, a row 48px, an option 36px, icons 14 to 28px, the surface inset 32px, and every gap one rung up the space ramp. `Density` is `"compact" | "comfortable" | "spacious"`, `densityChoices` lists them from the tightest, and the new `densityLabels` names them in English, German and Spanish. The Storybook toolbar, `Foundations/Space and shape` and `Shell/DensityProvider` (new story: Spacious) show all three.
- Every component follows the density: paddings, margins and gaps inside a component moved from `--di-space-*` to `--di-gap-*`, so `Notice`, `Toast`, `Tooltip`, `ComboBox`, `MultiComboBox`, `Select`, `FileField`, `ChoiceGroup`, `DateRangePicker`, `Calendar`, `Chart`, `CoverageMatrix`, `Sidebar`, `AppShellBar`, `Steps`, `Tabs`, `FilterTags`, `Badge`, `Verdict`, `CodeBlock`, `SourceList`, `EventTimeline`, `TimelineSummary`, `DataTable`'s toolbar, foot and stacked rows and others now tighten in compact and open in spacious. A small surface (`Notice`, `Toast`, `CodeBlock`, a choice card, `FigureRow`, the command bar's zones) keeps its inset on the new `--di-inset-tight`, 12px in compact and comfortable and 16px in spacious, so nothing comes closer than 12px to its edge. The app bar's height, the collapsed sidebar's rail, the command bar's input, a tooltip and a step's bullet are measured from the density too. The type, the page's frame (`Page`, `AppShellContent`, `PageSections`), prose and the brand tier stay as they are in every density. `lint:tokens` has a new rule, `density`, that fails on `--di-space-*` in a component's padding, margin or gap.
- On a touch screen every control is a 44px target in every density (before: 40px, and several controls fell short). New primitive `.di-hit`: a hit area round a control's centre that reaches 44px while the control keeps its look; `Button` (sm and link), `TextLink`, `CopyValue`, `Tag`, `Switch`, `Dialog`'s close, `Steps`, `DataTable`'s sort, `DateField`'s calendar button and segments, `MultiComboBox`, `Seismograph`, `ProposalPanel` and `EventTimeline`'s lane names take it. Sidebar items, group toggles, breadcrumb links, tabs, a large button, a combobox's toggle and a search field's input reach 44px as well; a popup option and a list row are 44px on a touch screen in every density. A new story-test pass, `storybook-touch`, checks every control of every story with a coarse pointer; `storybook-spacious` runs the surface checks in spacious.
- One pattern for the search, filters and sort above a list: `FilterBar`. `Toolbar` loses its list variant: `role="search"` is gone (`ToolbarRole` is `"group" | "region"`), and with it the beige band behind the row (`--di-bg-page` on every list toolbar, sticky or not), the hidden field labels and the phone's second row of filters. `Toolbar` keeps the selection bar, unsaved changes, a form's end, a one-line form and a row's actions.
- `FilterBar` has no ground of its own: it stands on the surface it is in. `sticky="top"` keeps it under the app bar over a list that scrolls, on the ground of the surface it stands on (`--di-surface-bg`, the page's on the bare ground), with 8px of air above and below, and tells the list's sticky head its height. On a phone the Filters sheet rises from the bottom edge. With `sheet="complete"` a `keep` item (the search) is no longer repeated in the sheet. `DataTable`, `InfiniteTable`, `CursorTable` and `Loading shape="table"` take a `FilterBar` into the frame's head, as they took the list toolbar; `Page` measures its side column from it.
- `FilterSelect` is a button that names the filter ("Severity") and, once set, its choice after it ("Severity: High", the choice in the stronger weight; the sort always shows its order, "Sort by: Newest"), and opens a `Menu` of checkmarked choices (`menuitemradio`); in the sheet it is a labelled list of radios. It is named by what it shows. `all` is optional; `kind="sort"` draws the sort icon and is never counted. A filter set to anything but `all` takes the selection look (the tint inside a 2px edge). No native select in the bar any more. New stories: `Actions/FilterBar` → Filters Set, Keyboard, Sticky, Night, On A Phone, On A Phone Filters Set, On A Phone Night; `Forms/Select/FilterSelect` → Set, Sort.
- A search field shows no key hint on a touch screen, which has no keys; the placeholder keeps the room.
- `RecordCard` takes `description`: a sentence under the name in the reading face (what a channel is for, a message's first line). `RecordDetail` stays the meta track for facts, which drew a sentence passed to it in monospace. New story: `Records/RecordCard` → With Description.
- `Button` with a label and a `badge`: a space between the label and the count, so the text that is seen ("Filters 1") is part of the name ("Filters, 1 set") for axe's `label-content-name-mismatch`.
- New slots: `--di-list-bar-h` (the sticky row above a list and the selection bar in its place), `--di-filter-select-max`. `--di-filter-bar-grow-min` is 140px (before 160px), so a 360px phone in spacious keeps the search, the Filters button and an action on one row. Removed: `--di-toolbar-filter-min`.
- Upgrade (density): nothing to do for compact and comfortable. To offer spacious, accept `"spacious"` wherever the product stores and validates the person's density and add it to its setting, for example with `densityChoices` and `densityLabels`. A product stylesheet that tightens its own rows for `[data-density="compact"]` should bind those paddings to `--di-gap-*`, which follow all three densities, instead. A test that read `--di-shell-bar-height` as a number reads the bar's computed height instead; the token is now a `calc()`.
- Upgrade (filters): move every `Toolbar role="search"` to a `FilterBar`, and its native filter selects to `FilterSelect` in a `FilterBarItem`; actions in `ToolbarEnd` go to `FilterBarEnd`. A sentence in `RecordDetail` moves to `description`.

  ```tsx
  // before
  <Toolbar label="Filter files" role="search">
    <SearchField id="files-search" label="Search files" value={q} onChange={onSearch} />
    <FilterSelect id="files-kind" label="Kind" all="All files" value={kind} options={kinds} onChange={setKind} />
    <Select id="files-sort" label="Sort" hideLabel value={sort} onChange={onSort}>…</Select>
  </Toolbar>
  <RecordCard title="#engineering" layout="row" heading={false}>
    <RecordDetail>Builds, reviews and releases</RecordDetail>
  </RecordCard>

  // after
  <FilterBar label="Filter files" filtersLabel="Filters" countUnit="set" closeLabel="Close" doneLabel="Done">
    <FilterBarItem name="search" keep grow>
      {() => <SearchField id="files-search" label="Search files" value={q} onChange={onSearch} />}
    </FilterBarItem>
    <FilterBarItem name="kind" active={kind !== ""}>
      {(place) => (
        <FilterSelect id="files-kind" place={place} label="Kind" all="All files" value={kind} options={kinds} onChange={setKind} />
      )}
    </FilterBarItem>
    <FilterBarItem name="sort">
      {(place) => (
        <FilterSelect id="files-sort" place={place} kind="sort" label="Sort by" value={sort} options={sorts} onChange={setSort} />
      )}
    </FilterBarItem>
  </FilterBar>
  <RecordCard title="#engineering" layout="row" heading={false} description="Builds, reviews and releases" />
  ```

  `FilterBar` takes the whole width of its container: a parent column with `align-items: flex-start` shrinks it to its controls, so stretch it. A product that set `--di-toolbar-filter-min` drops it. A screen laid out for 40px touch targets gets 4px more per control on a phone.

## 0.46.0

- `SignIn`: `kicker`, `eyebrow`, `restriction` and `foot` are optional, and an absent one leaves nothing behind. Without `eyebrow` the card opens with the title, without the seal and its rule; without `restriction` it ends with the fields; without `kicker` the line under the card starts with `foot`, and without both there is no line under the card. Given, each renders as before. New story: `Shell/SignIn` → Card Alone.
- Upgrade: nothing to do. A page that passed an empty string to hide one of them can leave the prop out instead.

## 0.45.0

- `Dialog`: a `ConfirmDialog` or another `Dialog` opened inside a modal `Dialog` no longer closes it when it closes. React passed the inner dialog's `close` and `cancel` events on to the outer one, which took them as its own; it now closes only on its own.
- `DetailSection` takes `heading` (2, 3 or 4; 2 by default) for a section in a side `Dialog` or under a section's own h2. New story: `Layout/Page/DetailSection` → Under A Heading.
- `RecordCard` takes a `<button>` in `render` for a record that opens in a side `Dialog`: the title reads as the title, without a button's frame or fill, and the whole row is its target. New story: `Records/RecordCard` → Rows That Open A Dialog.
- `TabNav` takes `orientation="vertical"`: a column of rows, the current one in the selection tint with the navy edge at its start, a long label on a second line. New `TabNavGroup` names a run of its links ("Account", "AI"), a `group` named by its mono caption. New story: `Navigation/TabNav` → Vertical.
- New `PageSections` (`PageSectionsNav`, `PageSectionsMain`, `PageSectionsBack`): a page of many sections, each its own route. From a page width of 720px the vertical `TabNav` stands in a column at the start and stays in view; narrower, `view="nav"` shows the navigation alone and `view="section"` the open section under its way back. New stories: `Layout/Page/PageSections` → Default, On A Phone.
- `SidebarGroup` collapses: with `collapsed` and `onCollapsedChange` its `SidebarGroupLabel` is a button with `aria-expanded` that opens and collapses it; the caller renders what stays shown while it is collapsed. In the collapsed rail the label stays the group's name only, never a button the keyboard stops on.
- New `SidebarGroupAction`: the group's action, a `Button` or a `Menu`, at the end of its heading; hidden in the collapsed rail.
- `SidebarGroup` takes a drop: `dropTypes` names the drag data types it accepts, in any case, `onDrop` gets the drag's data, and the focus ring marks the group while a drag is over it, also while it passes over the group's items. `SidebarGroupLabel`'s `dragType` and `dragValue` make the heading draggable. New story: `Navigation/Sidebar` → Arranged Groups.
- `RecordCard`: on a narrow record the labelled actions in `RecordActions`, under the name, wrap onto as many lines as they need; before, they stayed on one line and a second or third button ran past the record's edge at 390px. New story: `Records/RecordCard` → Actions On A Phone.
- `InfiniteTable` and `CursorTable` with `maxRows`: the next page is asked for once the reader scrolls within a frame's height (`maxRows` rows) of the last row. Before, the frame watched the space after the rendered rows, which is always just past them, and asked for every page at once.
- `Button`: the name holds the drawn count, so a count capped at "99+" is named "Notifications, 99+ unread", not "Notifications, 128 unread", which axe's `label-content-name-mismatch` (WCAG 2.5.3) rejects. `badgeLabel` (the count in words) → `badgeUnit` (the word after the drawn count). `FilterBar`: `countLabel` (a function of the count) → `countUnit`. The story tests now run axe's `label-content-name-mismatch`.
- `ChainTimeline`: a marker's name starts with the ordinal it draws, "01 08:12 Sign-in from a public address", or "01–02 …" for a merged marker; before, the name left out the drawn number.
- `CommandBar`, `ComboBox` and `MultiComboBox` take `maxLength`: typing stops at the limit, as in `SearchField`, so a search stays within what the server takes. `MultiComboBox` applied its `maxLength` only with `freeEntry`; it now limits the typed text in every mode, 320 characters by default. New stories: `Navigation/CommandBar`, `Forms/Select/ComboBox` and `Forms/Select/MultiComboBox` → Length Limit.
- Upgrade: a group without the new `SidebarGroup` props renders as before. Pass the word, not the phrase, for a button's count:

  ```tsx
  // before
  <Button iconOnly aria-label="Notifications" badge={unread} badgeLabel={`${unread} unread`}>
  <FilterBar countLabel={(n) => `${n} set`} … />
  // after
  <Button iconOnly aria-label="Notifications" badge={unread} badgeUnit="unread">
  <FilterBar countUnit="set" … />
  ```

  A settings page whose horizontal `TabNav` scrolled most of its sections out of sight can put them in `PageSections` with `TabNav orientation="vertical"` and `TabNavGroup`s.

  A dialog that kept its confirmations outside itself, or ignored `close` events of other dialogs in its `onClose`, can drop that.

  A record that put its labelled actions in a `Toolbar` inside `RecordActions` to make them wrap can drop the `Toolbar`. A framed `InfiniteTable` or `CursorTable` left without `maxRows` to keep it from loading every page can take `maxRows` again. A search that cut its typed text in the change handler to the length the server takes can pass `maxLength` instead.

## 0.44.4

- `Sidebar` on a phone: an Escape that a `Menu`, `Dialog` or `Flyout` opened from the drawer used to close itself leaves the drawer open; the next Escape closes the drawer. Before, one Escape closed both and the focus went to the trigger.
- `Flyout`: the Escape that closes it is prevented and taken before other listeners on the document or the window, so it closes only the flyout, also over a docked `Dialog`. A `Menu`, list or dialog open in or over the panel keeps its own Escape: the first Escape closes it, the next the flyout. New story: `Navigation/Sidebar` → Drawer Layers.
- Upgrade: nothing to change. An app that stopped Escape around such a layer to keep the drawer open can remove that.

## 0.44.3

- `TimeField`, `DateField` and the typed days and times of `DateRangePicker`: each segment (hour, minute, AM/PM, day, month, year) is a target of at least 24×24px in either density, compact included, and passes axe's `target-size` (WCAG 2.2 SC 2.5.8). Before, a two-digit segment or AM/PM was about 21×21px, and the separator beside it left too little space for the spacing exception. The text stays centred in its segment. New token `--di-target-min` (24px), the smallest hit area anywhere. New stories: `Forms/Dates/TimeField` and `Forms/Dates/DateField` → Segment targets.
- Upgrade: nothing to change. Each segment of two digits or AM/PM takes about 3px more width, so a field sized to its content (as the range picker's times are) grows by that much.

## 0.44.2

- `ComboBox` and `MultiComboBox`: while the list is open the page around it stays in the accessibility tree. Before, Base UI hid everything beside the input, the list and each live region with `aria-hidden`, as for a modal, so a screen reader lost the field's toggle, its entries, the controls beside a live region (such as a `CopyValue`'s button) and the rest of the page, and axe reported `aria-hidden-focus` for each focusable control there. A combobox's list is a popup, not a modal; what a modal `Dialog` makes inert stays inert. New stories: `Forms/Select/ComboBox` and `Forms/Select/MultiComboBox` → Open list keeps page.
- Upgrade: nothing to change. A test that expected the page around an open list to be hidden expects it readable.

## 0.44.1

- `DataTable layout="measured"` and `InfiniteTable`: a column locks to a whole pixel, rounded up; before, it locked to the fraction its head settled on, and where a platform draws text a fraction wider, the value that set the column (the widest status pill or name) showed an ellipsis though it fits. A grid that fits its frame takes the added pixels from its filling column, or else its widest, so it still fits; a grid that scrolls sideways grows by them.
- Upgrade: nothing to change.

## 0.44.0

- `ToolbarAction`: takes `shortcut` and `title` as `Button` does, and `href` or `render` to be a link, so a list's create action that opens a page folds to its icon on a phone like any other toolbar action. New story: `Actions/Toolbar` → Create action.
- `ChoiceGroup appearance="cards"`: an option's description shows whole; before, a card cut it after two lines.
- `FactList layout="columns"`: fewer facts than fit in a row share its width (`auto-fit`); before, empty columns kept their room and a long value wrapped in a 200px column beside them.
- Upgrade: nothing to change. A list toolbar whose actions are `Button`s with a label can write them as `ToolbarAction`, so the search keeps its room on a phone:

  ```tsx
  <ToolbarEnd>
    <ToolbarAction variant="primary" icon={<Plus aria-hidden />} label="New key" render={<Link to="/keys/new" />} shortcut="n" />
  </ToolbarEnd>
  ```

## 0.43.0

- `TableColumn`: `rowHeader` marks the column whose value names each row; its body cells render as `<th scope="row">` (role `rowheader` when the rows are stacked), so a screen reader says the row's name with every other cell. They look like the cells beside them. Works in `DataTable`, `InfiniteTable` and `CursorTable`.
- Upgrade: nothing to change. A table whose first column names its rows can add `rowHeader` to that `TableColumn`.

## 0.42.0

- `RecordBadge` (new): a slot of `RecordCard` for a short label for the reader beside the name, on its line: a `Badge` such as "new" or "beta". The name and the badge share a line (`di-record-title-line`, `di-record-badge`); a name that fills it sends the badge under it, on a narrow record too. The record's state stays `RecordStatus` at the end.
- Upgrade: nothing to change. A record that placed a label beside its name by restyling the head's classes can drop that for `RecordBadge`.

## 0.41.1

- `RecordCard`: a `Menu` at a record's end (its "⋯" trigger) stays beside the name on a narrow record, as an `iconOnly` button does; before, its anchor counted as a labelled action and went under the name.
- Upgrade: nothing to change.

## 0.41.0

- `RecordCard` takes `href`, or a router's link in `render`, for a record that opens its own page: the title becomes the link and the whole record its target, tinted on hover and ringed on focus (`is-linked`, `di-record-link`). A linked row without `RecordActions` ends in a chevron (`di-record-go`), for a touch screen that has no hover to show it; controls in `RecordActions`, `RecordInsight` and `RecordFooter` keep their own press above the link.
- `RecordCard` on a narrow record: a control that is only an icon (an `iconOnly` button, the chevron) stays at the end beside the name, and only the state goes under the name; before, below 400px it went under the name on a line of its own. A labelled action goes under the name as before. A row that ends in a state alone keeps it on the line down to 288px, as a card does; before, every row moved its end under the name below 400px.
- `Steps variant="cards"`: when one card fills the line, each card is as tall as what it says instead of the stage height.
- Upgrade: nothing to change. A list whose rows each carried an "Open" button can drop it for `href` or `render` on the row.

## 0.40.0

- `EventTimeline`: given `lanes`, the lanes are the plot: one row per lane, with hover, brush, zoom and picking acting on the lanes themselves, instead of one row of everything with the lanes folded beneath it. A lane's name stands above its track; with `onLanePick` it is a button that narrows to the lane, pressed (`aria-pressed`) while `activeLane` names it. `lanesLabel` and the fold are gone.
- `EventTimeline`: `helpLabel` (required) names the button that shows the keys and gestures; they stay folded until asked for, open from the line under the plot (`di-timeline-foot`) and remain the plot's description for a screen reader. The zoom controls keep their place.
- `EventTimeline`: the class names follow: `di-timeline-foot`, `di-timeline-lane-name` and `di-timeline-lane-names` are new; `di-timeline-lane-label`, `di-timeline-lanes-block`, `di-timeline-lanes-chevron`, `di-timeline-lanes-fold`, `di-timeline-lanes-inner` and `di-timeline-lanes-toggle` are gone.
- `EventTimeline`: the hover callback is reported in a transition, so moving over a gap no longer chains urgent renders; the readout keeps its own width at the stage's edge and sets it only when it changed, so placing it no longer squeezes and moves it without end.
- `MultiComboBox`: `hideLabel` reads the label without showing it, so the field sits in a filter bar as `FilterSelect` does. Focus alone no longer opens the list, as in `ComboBox`: Tab only focuses the field; ArrowDown, typing or the toggle open it. A dialog that focuses it first shows its other fields rather than the list over them.
- `TableColumn`: `width` takes a length in rem (`"9rem"`), which fixes the column, so a table whose rows change (one list, then another) keeps its columns in place.
- `ChartKey`: an entry's swatch takes only its swatch fields (`swatch`, `color`, `icon`), not the whole entry with its key.
- `DataTable`: a stacked row's selection box sits at the card's edge, not on its text edge.
- Upgrade: an `EventTimeline` passes `helpLabel` and drops `lanesLabel`; to let a reader narrow to a lane, pass `onLanePick` and the `activeLane` it sets. Styles or tests that name the removed `di-timeline-lane*` classes move to the new ones. A test that expected a `MultiComboBox` list to open on focus presses ArrowDown or clicks the toggle.

## 0.39.0

- `Section` (new): a titled part of a panel, a sheet or a reading page, with no frame of its own; `heading` sets its level, `id` lets a link or a script move focus to its heading.
- `EntryList` (new): a short list read row by row on ruled lines, each `Entry` with an `EntryEnd` at the line's end (`mono` for a machine value) and an `EntryDetail` under it.
- `DiffMark` (new): what a change removed and added, struck through on the danger wash or set on the ok wash and named aloud by `label`; `sign` for a list item, `layout="block"` for a passage replaced whole.
- `LinkRow` (new): a few links side by side that wrap as words do; `label` makes it a navigation landmark, `size="sm"` sets it in the hint size.
- `AppShellFooter` (new): what closes every page inside `AppShellContent`, its `note` and a `LinkRow`.
- `PlanCard` takes `lead` (who the plan is for, under its name) and `emphasis` (the gold edge of the plan a page points to); its price and period read with a space between them ("€9 a month").
- A key hint (`Kbd`) in the `AppShellBar` is left out on a phone.
- A `blockquote` in `Prose`, a passage quoted from a source, is set in by a hairline.
- Upgrade: nothing to change.

## 0.38.0

- `SplitLead` (new): what the main column of a `rail` split opens with. Beside the rail it heads the main column, the rail standing beside both from the top; on a phone it comes first, above an `asideFirst` rail.
- Upgrade: nothing to change.

## 0.37.0

- `AttentionItem` takes `dir` for its title: `auto` for a title someone else wrote.
- Upgrade: nothing to change.

## 0.36.0

- `Verdict` (new): a record page's state, its one sentence and its summary, before anything else on the page: `VerdictStatus`, `VerdictLine`, `VerdictBody`; `emphasis` gives it the gold edge, `label` names it as a region.
- Two measure slots, `--di-measure-reading` (68ch: `Prose`, a `Verdict`'s summary) and `--di-measure-verdict` (40ch: a `Verdict`'s sentence).
- `Prose` (new): running text for reading: 16px body to about 68 characters, section heads in the display face set apart by space; `ProseLede` opens it at 18px.
- `CiteMark` (new): a numbered citation mark that links to its source.
- `SourceList` (new): the numbered sources the marks lead to, one `SourceEntry` each.
- `AttentionItem` takes `lang` for a title in another language than the page.
- Upgrade: nothing to change.

## 0.35.0

- `MetaLineItem` (new): an item of a `MetaLine` that holds a component, such as a `TooltipTarget` for a name whose id a reader may need. A `MetaLine` takes either `items` or `MetaLineItem` children, never both.
- `RecordLine` takes its detail as children, which may hold a component: `detail` → `children`.

  ```tsx
  <RecordLine primary="registry.example.org" detail="09:12:04Z" />
  // becomes
  <RecordLine primary="registry.example.org">09:12:04Z</RecordLine>
  ```

- `MetaLine` spaces its items by the gap and clips nothing, so a focused item's ring shows whole at a line's ends in every browser.
- A `CopyValue` of several lines wraps only at its spaces, so an id such as `CVE-2026-1234` is never split at its hyphen; a run of 24 or more characters still breaks where it must.
- Upgrade: replace `detail=` on each `RecordLine` with its children.

## 0.34.0

- `MultiComboBox` searches on a server: with `onQueryChange` the caller finds the options for what was typed and passes them already matched, `loading` (with `loadingLabel`) says a search runs, and a chosen entry keeps its label across searches. Each search highlights its first match; Enter picks it, and Enter while `loading` picks nothing, so it never takes a row left from the last search. Enter on typed text never submits the form around the field.
- `MultiComboBoxOption` takes `detail` (lines under the label, such as a title and a product) and `marks` (`MultiComboBoxMark`: status pills with `label` and `tone`); both types are exported.
- Upgrade: nothing to change.

## 0.33.0

- A `list` or `detail` `Page` keeps its side column only where the page itself is 1920px or wider (was 1280px). The column is held empty while nothing is in it, so on a narrower page it took 344px from a wide register for nothing, and a table got narrower as the window grew past the old threshold. Below 1920px of page a side `Dialog` covers the content as a sheet, as it already did on narrower pages, and a `PageAside` follows the sections.
- Upgrade: nothing to change. A product page whose side dialog should stay beside the content on a desktop checks it at a page of 1920px or more (2560px windows with an app sidebar).

## 0.32.0

- `RecordCard` takes `lang` for its title and `Tag` takes `lang` for its name and title: data in another language than the page, such as an English CVE title on a German page, says its language, so a screen reader reads it in that language. A tag with `onRemove` says it on the name alone, so its remove label keeps the page's language.
- Upgrade: nothing to change; pass `lang` where a record's title or a tag is source data.

## 0.31.1

The first release of these changes; the v0.31.0 tag stopped at CI and was never published.


- `ClampText` (new): a passage held to 2–6 lines (`lines`) with a "Show more" link-styled button (`moreLabel`, `lessLabel`) that opens it in place; the button is there only when the text runs past the lines, measured again on resize and once the fonts have loaded.
- A `RecordCard` card whose head ends in `RecordActions` stacks its mark, name and actions in one column below 400px of card, so buttons no longer squeeze the title to a sliver on a phone. Rows keep their layout.
- Upgrade: nothing to change.

## 0.30.0

- `Step` takes `state="failed"`: where a process stopped, a cross on the critical status ground instead of the current fill, its name in the status ink, read as `stateLabels.failed` (new, optional; `StepStateLabels` is exported). The line under a narrow `progress` track names the current step, else the failed one, else the last once every step is done.
- Upgrade: nothing to change; pass `failed` in `stateLabels` where a step can fail.

## 0.29.0

- `Split` (`rail`, the default) puts the aside beside the main column by the split's own width, not the window's: once the main column keeps 40rem beside the 320px rail (about 984px of split). An app sidebar beside the split now counts, so a strip of tabs or a timeline in the main column is no longer squeezed between the two. Narrower, the aside follows the main column, or comes first with `asideFirst`. The rail split now stands in a frame (`.di-split-frame`, the container it is measured by), as the `list` split already did; `className` goes on that frame.
- A stacked `DataTable` card wraps the name and the scope of each tag in a compact `TagList` (`max`) inside the tag instead of cutting them; in a grid row they keep one line as before.
- Upgrade: a product that styled a rail split through `className` or a selector on `.di-split` checks that it still applies to the frame or to the split inside it.

## 0.28.1

- A `layout="measured"` table (`DataTable`, `InfiniteTable`, `CursorTable`) measures its columns again once it turns out to scroll sideways. A pill or tag beside a pinned filling name is no longer cut when the page opens at a width where the grid scrolls.
- `Sidebar` group labels wrap onto a second line instead of being cut at the sidebar's edge.
- Upgrade: nothing to change.

## 0.28.0

- `EventTimeline` and `TimelineSummary` draw categorical series, not severity tones. The caller declares `series: TimelineSeries[]` (`{ id, label }`, at most six); stacking and the key follow that order, and series i is drawn in `--di-chart-category-(i + 1)` (new tokens, light and dark, none red, orange or gold). `TimelineBar` counts per series id (`counts`), `TimelineEvent` and `TimelineCell` name their `series`, and every event's line has one length. `TimelineEpisode` carries `counts` and stretches per series; a summary row names its series in an inline `ChartKey` instead of a severity mark. What is not declared is not drawn, picked or counted, and a bar target is the caller's own bar; a bucket with nothing drawn is a `gap`. `ChartKey` takes `inline`.
- Upgrade: replace `toneLabels` with `series`; build bars as `{ start, end, counts }`, events and cells with `series` instead of `tone` (drop `magnitude`); drop `tone` and `toneLabel` from `TimelineSummaryEpisode`; read episode counts from `counts`; `TimelineTone` and the `--di-tsummary-severity` slot are gone.

## 0.27.0

- `@data-insights-ai/ui/checks`: the on-a-surface rule for a product's pages, as a script a browser test runs in its page (`page.evaluate(surfaceScript())`), with `SURFACES` and `GROUND`. Content stands on a surface (a strip `FigureRow` is one); only the page's frame stands on the bare ground, and the page's footer is the `footer` that ends `main`. A footer anywhere else, and a footer `FigureRow` on the ground, are findings. The entry imports no component or stylesheet. See the README, "Check a product's pages".
- Upgrade: replace the product's own copy of the rule with `surfaceScript()`; move a note that stands in a `footer` inside the page into a `Notice variant="line"` or the page's footer.

## 0.26.0

- `LoadError` counts down a wait of a minute or less and names the time a longer one ends (an hourly or daily allowance), in `locale`. Upgrade: `LoadErrorLabels.retryAfter` takes the seconds only; add `retryAt(time)`, and pass `locale`.

## 0.25.0

The list and feedback pieces the products each drew themselves, combined from all of them:

- `CursorTable`: an `InfiniteTable` fed by a server cursor list, with a skeleton while the first page loads, `CursorTableFailed` for a list that could not be read, `CursorTableEmpty` on a surface for a list that never held a row, and the table with its head kept and a `TableEmpty` child while a filter matches nothing; group rows and counted entries as `InfiniteTable` has them.
- `FilterSelect`, `FilterTags` and `RangeFilter` for a `FilterBar`: each reads its label in the bar and shows it in the sheet, whose copy takes its own id.
- `periodOf`, `periodSearch` and `anyTime`: a list's period in the URL with a default period, "any time" kept as `range=all`; `usePeriod` fixes a period's instants when it is chosen, so later pages read the same range, and moves a preset on a new `now`.
- `toast()`, `dismissToast()` and `Toasts`: receipts from anywhere, with one action or a download; a receipt stays while the reader points at or focuses it.
- `LoadError` (a failure in plain words, try again that waits out a rate limit and says how long, a reference to copy), `RouteBoundary` (a new `resetKey` tries the page again) with `PageFailure`, and `StaleNotice` (a list behind the server, announced once, focus to its heading after reading again).
- `ResourcePath` (where a record lives, each part linked while it exists, the app's router link through `renderLink`) and `TechnicalDetails` (raw identifiers to copy, empty ones left out).
- Upgrade: replace the product's own copies of these; nothing existing changed.

## 0.24.0

- `di-lint-tokens <dir>…` is a bin of the package: the token lint for a product's stylesheets. It also fails on any `--di-*` property a product sets other than the slots in `component.css` (rule `token`). `type` and `radius` now catch rem and em as well as px. See the README, "Check a product's stylesheets".
- `--di-disclosure-gap`, the step from a `Disclosure`'s head to its body, is a slot in `component.css`, so a page may tune it.
- `data-brand` on a region also draws `--di-chart-series` in the seal's ink and `--di-chart-highlight` in the text's ink, so the one value still differs from every series: a product's signature chart on its brand surface takes the gold from the system instead of re-pointing the tokens.
- Upgrade: replace a re-pointed `--di-chart-series` with `data-brand` on the chart's region, and bind `--di-font-code` where a stylesheet named `--di-font-mono` (the `layer` rule now checks products).
