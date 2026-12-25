## Building with this library

The system is a **Register**: the surface is a record, not a dashboard. Everything below follows from that.

### Setup — styles first, then two providers

Components read CSS custom properties from `:root`, so they are styled the moment `styles.css` is loaded; nothing has to wrap the tree for them to render. Two providers carry state an app owns. **`ThemeProvider`** themes the document root from the person's choice (`light`, `dark` or `auto`, which follows the device) before the first paint, and `useTheme` reads it back. **`SidebarProvider`** holds whether the `Sidebar` is expanded, for the sidebar family and its trigger. Other contexts (inside `Page`, `Sidebar`) are internal to their components; a product does not mount them.

The interactive components bring their focus handling, keyboard movement and accessible names with them. Buttons, fields, selects, checkboxes and radios are native elements, a dialog is a native `<dialog>`, and menus, tabs and the typed date and time segments are the package's own; the comboboxes, the date pickers' popovers, the tooltip and the sidebar's drawer run on Base UI, the calendars' month grid on `react-day-picker`. That behaviour comes with the component: never rebuild one of them from raw markup to change how it looks.

Light is the bare `:root` default. Dark is a remap under `[data-theme="dark"]`. **Theme the document root** — that is what a product does:

```jsx
document.documentElement.dataset.theme = "dark";   // or remove it for daylight
```

A region can also carry a theme, and the token layers resolve correctly inside it: every semantic role and every component slot is re-declared wherever `data-theme` is set. A region has to paint its own ground, because the surface is a choice the region makes and the ink is not:

```jsx
<div data-theme="dark" style={{ background: "var(--di-bg-page)" }}>…</div>
```

This exists so a page can show both themes at once — `Foundations/Color` puts the night sheet beside daylight with it. For a product, prefer the document root: a half-dark screen is not a register. And it is not the way to put a **dark surface on a light page** — that is what `--di-inverse-*` is for (`Toast`, `Tooltip`, the current `Steps` card) and `--di-sidebar-*` for the rail. Those mean "a plane sitting on navy, in either theme"; a themed region means "the register after dark". Different things.

### Compose, never invent

Build from the components in this system. **If something you need is missing, say so — do not approximate it with raw markup.** A missing control is a code change in the library (a new component, with its own story and an export), not something a design invents. A hand-rolled substitute looks right in the design and cannot ship: it has no tokens, no dark theme, no focus handling and no accessible name.

`Patterns/*` are **not** in this bundle. The security overview, case triage, organization home and the other example screens exist in the repo but are not package exports, so they are not available here. Compose screens from `Sidebar`, `AppShellBar`, `AppShellContent`, `PageHeader`, `AttentionList`, `Panel`, `DataTable` and the rest.

### How a screen is composed

- **The header only orients.** `PageHeader` holds the page's name, a `StatusPill` beside it and the meta (`PageHeaderMeta`: as of when, from where) — right of the name on a desktop, under it on a phone. No eyebrow, no claim, no rule, no button in a console header.
- **The first block is what needs the person**: `AttentionList` with at most three `AttentionItem`s; item 01 runs full width with the one primary button and the gold edge. When nothing is due, `Notice variant="line" tone="ok"` says "Everything is running".
- **A navy hero (`Panel surface="hero"`) only with a signature visual** — the chart that is the screen's argument — closed by `FigureRow variant="footer"`. Figures without a hero sit on `FigureRow variant="strip"`. Rules separate figures and nothing else.
- **A list beside its record is `Split variant="list"`**: the list pane a step above the ground, the selected row in the selection tint with the navy edge; on a phone the two are separate views with `SplitBack`.
- **Severity is `SeverityMark`**: one scale, a filled mark plus the word.
- Meta lines (`MetaLine`) break between items and never start a line with a separator; an item holding a component, such as a `TooltipTarget` for a name whose id a reader may need, is a `MetaLineItem` child, and a `RecordLine` takes its detail as children; a date in running text is a `<time>`, which never breaks; a `Toolbar align="end"` of closing buttons stacks full width on a phone.

A screen's frame is `SidebarProvider` with the `Sidebar`, then `SidebarInset` holding **`AppShellBar`** (the `SidebarTrigger`, a `Breadcrumb`, then `AppShellBarEnd` with app-wide status, which folds into one overflow button on a narrow bar, and `AppShellBarKeep` for the notification bell, which never folds) and **`AppShellContent`**. Below 900px the `Sidebar` is a drawer from the inline start; do not build a second mobile nav.

A `SidebarGroup` holds a `SidebarGroupLabel` and, at the heading's end, a **`SidebarGroupAction`** with the group's `Menu` or one or two icon-only ghost buttons; beside it the heading is one line and a name longer than its room ends in an ellipsis. With `onCollapsedChange` the label is the button that collapses the group (render only the open item while it is collapsed); with `dropTypes` and `onDrop` the group takes an item dragged onto it, and `SidebarGroupLabel`'s `dragType` and `dragValue` let a person drag the group by its heading. A drag is never the only way: the menus do the same from the keyboard. A `SidebarMenuItem` holds its `SidebarMenuButton` and, after it, an optional **`SidebarMenuAction`** with the row's `Menu` behind an icon-only small ghost button; it shares the slot at the row's end with the badge, shown on hover, focus and an open menu, and is hidden in the rail and on a touch screen, so offer its options another way there.

### Where a component sits

The Storybook sidebar is grouped by the question a developer asks, one group per job:

- `Foundations/`: the brand and the tokens, shown (Start here, Color, Type, Space and shape, Our look, Logo). No component lives here.
- `Actions/`: let someone do something: `Button` (with `badge` for a count and `badgeUnit` for the word after it in its name, "3 unread", "99+ unread"; `size="field"` as tall as the field it stands in or beside; `wrap` lets a label that names a record run onto more lines instead of past its container), `Pressable` (a press with no face of its own round a face composed from the library: a card that opens its record, a tile, a title that opens its `Menu`; `layout` block or inline; nothing but the focus ring is its own), `FilterBar` (the search, filters and sort above a list on one row at every width, on the ground of the surface it stands on, folding into a sheet that rises from the bottom on a phone; `FilterTags` for toggle tags in it), `Toolbar` (selection bar, unsaved changes, a form's end, row actions; `sticky="top"` over a list takes the ground of the surface it stands on), `Menu` (in the top layer, fitting the window; `MenuSubmenu` for a submenu, beside its item at a desk and drilled in on a phone, with `MenuSubmenuDetail` for its current choice, `MenuCheckboxItem` for a setting that is on or off, `shortcut` for the key an item answers on the page, `anchor` for the control the trigger sits in, which the plane then opens against), `CopyValue`, `SecretReveal` (a secret shown once, right after it is made: why to copy it now, the value, the button that copies it), `LinkRow` (a few links side by side: a footer's pages, the legal pages).
- `Forms/`: let someone enter or choose: `TextField`, `TextArea`, `CompletingTextArea` (completes a word at the caret, such as a path in an expression), `SearchField`, `QuantityField` (a whole number, stepped with − and + or typed), `FileField`, `Select` (`FilterSelect` in a filter bar: a button that names the filter, "Severity", and once set its choice, "Severity: High", in the selection look; `kind="sort"` for the sort order, "Sort by: Newest"; it opens a menu of checkmarked choices), `ComboBox`, `MultiComboBox` (several values as entries in the field: from `options`, or made up by the reader with `freeEntry`), `ChoiceGroup`, `Radio` (inside a `ChoiceGroup`), `Switch`, `Checkbox`, `DateField` (one day, typed or picked), `TimeField` (`HH:MM`), `DateRangePicker` (a period: presets or a custom range), `RangeFilter` (a list's period in its filter bar), `CreateFlow`; every field draws its own `FieldLabel` above and `FieldHint` under it.
- `Tables/`: many rows to scan, sort and filter: `DataTable`, `InfiniteTable`, `CursorTable` (an `InfiniteTable` fed by a server cursor, with its loading, empty, no-match and failed states), `NewEntries`.
- `Records/`: one record or a short list of them: `RecordCard` (a label for the reader, such as "new", is a `Badge` in `RecordBadge` beside its name; its state is `RecordStatus` at the end; on a narrow record its labelled actions in `RecordActions` wrap under the name, and so does a row's state with nothing after it; a `RecordBody` of one block, such as a `TechnicalDetails`, spans the record; a sentence under the name, such as what a channel is for or a message's first line, is its `description`, never a `RecordDetail`, which is the mono meta track for facts), `FactList`, `ProposalPanel`, `AttentionList`, `IconTile` (`size="lg"` the side of a thumbnail, `--di-tile-lg`), `ResourcePath` (where a record lives, in prose), `TechnicalDetails` (raw identifiers to copy), `PlanGrid` (the plans of an offer side by side, a `PlanCard` each with its `PlanStatus`, `PlanFeature`s and one `PlanAction`; `emphasis` on the one plan to point to).
- `Figures/`: a number: `Figure` (`href` or `render` makes the whole figure a link to what it counts, named by its label and value), `FigureRow` (three, four or six figures: they take equal rows, and five stack on a phone), `Sparkline`.
- `Text/`: how text is set: `Eyebrow`, `MetaLine`, `TextLink`, `Kbd`, `Highlight`, `ClampText` (a passage held to a few lines until the reader asks for the rest), `Icon`, and the blocks `CodeBlock`, `PointList`, `PullQuote`, `TickRule`, `Prose` (running text for reading, with `ProseLede`), `CiteMark` and `SourceList` (numbered citations and the sources they lead to), `DiffMark` (what a change removed and added, inline or as a block).
- `Status/`: the state of a thing: inline, or a page's verdict: `StatusPill`, `SeverityMark`, `SealValue`, `Badge`, `Tag` (`mono` for a filter, a version or a hash), `LevelMeter`, and `Verdict`, a record page's state with its one sentence and summary (`VerdictStatus`, `VerdictLine`, `VerdictBody`).
- `Feedback/`: what happened or is happening: `Notice` (`variant` banner, line; a line notice may hold several `NoticeTitle`s, one line each; `inset="surface"` in a pane that runs to its edges starts its words at the pane's inset: the surface's, or `--di-pane-inset` that a product sets on a pane it draws itself), `EmptyState`, `Toast` (`toast()` and `Toasts` show receipts from anywhere; `placement="top"` where the bottom holds a composer; `data-toasts-above` on a bar of the product's own at the bottom lifts them above it), `Loading` (`shape` inline, app, list, detail, form, table; `inset="surface"` as on `Notice`), `Progress`, `RouteProgress`, `Delayed`, and the ways back: `LoadError` (a list or page that could not be read, with try again and a reference), `RouteBoundary` with `PageFailure`, `StaleNotice` (a list behind the server).
- `Charts/`: data on a scale: `Chart`, `TrendChart`, `Seismograph`, `Distribution`, `CoverageMatrix`; a dashboard figure is a `Panel` with a `Figure` and the chart, in a `Grid`.
- `Timelines/`: events and periods over time: `EventTimeline`, `TimelineSummary`, `ChainTimeline`, `PeriodTimeline`. `EventTimeline` folds a long quiet stretch into a break on its axis (`axis="broken"`, the default); `continuous` keeps time at one rate.
- `Graphs/`: how things connect: `NetworkGraph`, zones, networks, hosts and the gateways between them as nodes and the traffic between them as edges, readable up to a few hundred nodes; the caller folds a larger set into `folded` nodes, the graph never does. The layout comes from a fixed seed and never moves; every node of a small graph has its name, in a dense one the details give way first, then the names of small hosts; a drag pans, the toolbar zooms and fits. A click or Space selects a node, Enter or a double click opens it (`onOpen`, to drill down; without it Enter selects); edges between the same two nodes run side by side; the keyboard does not reach an edge, so list the edges beside the graph; `marked` nodes and edges dim the rest; `NetworkGraphLegend` under it names the marks the graph uses. `FlowEditor`: a workflow of steps from top to bottom, a trigger first; a step with `branches` (a condition, a parallel step) forks into columns that join again. The caller owns the steps: `onAdd(kind, at)` shows a drop point before, between and after the steps of every list (an "Add step" button that opens `kinds`, or a palette kind dragged onto it), `onMove(stepId, to)` lets a step be dragged or moved from its menu (up, down, to another branch; Alt with an arrow key); `addFlowStep` and `moveFlowStep` apply them to the tree. After an add or a move a polite live region says where the step now stands. Without both it is a run's view: each step's `state` (waiting, running, done, failed, skipped) and `problem` show. Words from `flowEditorLabels.en`, `.de`, `.es`. Desk only: on a phone show the steps as a list.
- `Layout/`: how a page is arranged: `Page`, `PageHeader` (`level={2}` for a section), `Panel` (`surface="hero"`, `tone="danger"`; `narrow="inline"` for a collection on a phone, its actions beside its title, its lead a lede; `narrow="bleed"` also without a surface, for the one collection of a page), `DetailSection`, `Section` (a titled part of a surface, no frame), `PageSections` (a vertical `TabNav` beside the open section, for a page of many sections), and `Stack`, `Grid`, `Split`, `Disclosure`, `EntryList` (a short list on ruled rows: what each entry is, what qualifies it at the end; `align="center"` beside a lead taller than a line).
- `Navigation/`: how a person moves: `Sidebar`, `Breadcrumb`, `Tabs` (`TabPanel gap` 16, 8 or 4 under the strip; `fill` in a frame of a fixed height, its child filling and scrolling), `TabNav` (`orientation="vertical"` with `TabNavGroup`s for many sections), `Pagination`, `Steps`, `CommandBar`.
- `Overlays/`: what opens over the page: `Dialog` (`placement` side, center, bottom; `dismissal="required"` for a step the page cannot go on without, left only through its own action; `initialFocus` `field` or `title`, `data-autofocus` on the element to start on; a bottom sheet on a touch screen starts on its title), `ConfirmDialog` (a yes or no question; one with a third answer is a `Dialog` in the centre with a button per answer and `ConfirmConsequences`, the list of what follows), `ShortcutHelp` (`open` and `onOpenChange` for a key of the product's own), `Flyout` (in the top layer; `size="sm"` for a small card as wide as its content; `anchor` and `align` start or end as on `Menu`), `Tooltip`.
- `Shell/`: the frame of the app: `AppShellBar`, `AppShellContent` (with `AppShellFooter`, what closes every page; `height="fill"` for a view that scrolls itself, the window below the bar with its last child filling it), `SignIn`, `BrandLogo` (the lockup at the head of a public page, or the mark alone), `SkipLink`, `ThemeProvider`, `DensityProvider`, `useKeyboardInset` (`Shell/KeyboardInset`; an on-screen keyboard: `--di-keyboard-inset` and `data-keyboard` on the root; a bar of the product's own pads its bottom by it).
- `Patterns/`: whole screens composed from the above, as examples. Not in this bundle.

Every example shows a component where it lives: content (a fact list, a figure, a chart, a quote, a button, a field) sits inside the surface it belongs to in a product, usually a `Panel`, sometimes a `Dialog`, a table or a `RecordCard`. Only surfaces (`Page`, `Panel`, `Dialog`, `Flyout`, `Toast`, the shell parts, the overlays) stand on the page ground on their own. Compose a variation the same way.

### Which component for which job

| Job | Use | Not |
| --- | --- | --- |
| What needs the person now | `AttentionList`, at most three items | a notice per item |
| The figures of a screen | `FigureRow` (`strip`, or `footer` under a hero `Panel`) | a row of panels with one figure each |
| A list beside one record | `Split variant="list"` | a table with a drawer |
| A severity | `SeverityMark` | a coloured word |
| What the one emphasised block asks for | `PanelLead`, its lead line above the proof and the actions | the ask buried in a note |
| A run of steps inside a surface | `Steps variant="list" tone="ruled"`: ruled rows, no box each | a box per step |
| A block of a record, or a plain surface | `Panel`, with a `title`, `surface="inset"` for a group inside another surface | |
| One measured value on its own surface | `Panel` with a `Figure`, a `FigureNote` or a `Sparkline` when it has them | |
| A small labelled figure set in a row inside something else | `Figure` in a `FigureRow` | |
| The detail of one row | `Dialog` (side) with an `eyebrow` naming the kind of record | |
| Work that needs more room than an inline form: a multi-field create or invite | `Dialog` (side) | |
| The first step of a create flow: one of a handful of kinds | `ChoiceGroup appearance="cards"`, with `planned` for the kinds that cannot be chosen yet | disabled cards |
| An irreversible action | `ConfirmDialog` | a modal for anything reversible |
| A panel dropping from a topbar control | `Flyout` | |
| Views of one record | `Tabs` | `TabNav`, whose tabs are places with their own URL |
| A settings page of many sections, each its own URL | `PageSections` with a vertical `TabNav` in `TabNavGroup`s | a horizontal strip that scrolls most sections out of sight |
| The search, filters and sort above a list or a chart | `FilterBar`: the `SearchField` that grows, a `FilterSelect` per filter and one `kind="sort"`, each in a `FilterBarItem`; they fold into the Filters sheet as the bar narrows, and on a phone only the search and the Filters icon with its count stay | a `Toolbar`, a native select drawn in the bar, a band behind the row, a second row of filters |
| A row's actions | `Menu` or `Toolbar variant="row"` | buttons repeated in every row |
| A list's own actions beside its search (create, export) | `ToolbarAction` in `FilterBarEnd`, a link with `href` or `render` when it opens a page: the icon alone on a phone | a `Button` with its label, which squeezes the search on a phone |
| Records in a list that each open their own page | `RecordCard layout="row"` with `href` or `render`: the whole row is the target, a chevron at its end | an "Open" button in every row |
| A message that stays on the page | `Notice` | `Toast`, the receipt of an action that already ran |
| A list of records on its card | `Panel` with its title and one `PanelActions`, a `FilterBar`, `RecordCard layout="row"`s, and `EmptyState` or `Loading` in the rows' place, all inside the panel | a wrapper of its own around the rows or the states, a gap or padding by hand |
| Nothing to show yet | `EmptyState` in the panel | an empty table, a `Notice` |
| A label for a control without one | `Tooltip` | a tooltip holding a fact that is nowhere else |
| A record read beside the decisions about it | `Split`, with what is read first (a verdict) in `SplitLead` | |
| A record's detail page, edited section by section | `DetailSection` | |
| A titled part of a panel or a sheet | `Section` | a bare heading styled by hand |
| A short list of a record read row by row: products and versions, matching lists, references | `EntryList` | a table inside a panel, hand-ruled list items |
| An old and a new value, words replaced, items added or removed | `DiffMark` | colour alone |
| A term and its value | `FactList` (`layout="pairs"` for a short list) | |
| Named points on a brand page: a heading over a paragraph, side by side | `PointList` | hand-built cards, `FactList` |
| A status | `StatusPill` | a coloured word, or colour alone |
| A recorded or inferred value | `SealValue` | a gold word |

### Styling idiom — tokens, not utility classes

There is no utility-class system. Style your own layout glue with `var(--di-*)`; never hand-write a `di-*` class, those belong to the components.

**Every dimension is a token too.** Spacing is `--di-space-2|4|6|8|12|16|24|32|48|64|96`, named by value; radius is `--di-radius-micro|control|inset|surface|container|pill`; type is `--di-font-size-100`…`-1000`. A raw px in `gap`, `padding`, `margin`, `border-radius` or `font-size` does not ship.

**Never write a raw colour.** No `#0A1F44`, no `rgb()`, no named colours — only `var(--di-*)`. This is not housekeeping: navy is both the ink and the action, and **after dark the action fill turns paper-white**. A hardcoded navy is correct in daylight and *invisible on the night sheet*, because navy cannot act against a navy ground. The token flips; a hex literal cannot.

| Need | Tokens |
| --- | --- |
| Surfaces | Depth is a step in tone: `--di-bg-chrome` (bands and the app bar, a step below), `--di-sidebar-bg` (ivory, a step above the ground; a step below it after dark), `--di-bg-page` (the ground), `--di-bg-surface` (a panel, a table, a list pane), `--di-bg-subtle` (inset), `--di-bg-strip`, `--di-bg-plane` (what floats, the selected row) |
| Ink | `--di-text`, `--di-text-muted`, `--di-text-subtle`, `--di-text-disabled`, `--di-text-on-strong`, `--di-text-on-seal` (ink on the filled seal) |
| Lines | `--di-rule`, `--di-rule-hairline`, `--di-border`, `--di-border-strong` |
| Space | `--di-space-2 4 6 8 12 16 24 32 48 64 96` — named by value, so `--di-space-12` is 12px |
| Radius | `--di-radius-micro` (4), `--di-radius-control` (8), `--di-radius-inset` (8), `--di-radius-surface` (12), `--di-radius-container` (12), `--di-radius-pill` |
| Type | `--di-font-display`, `--di-font-ui`, `--di-font-code`, `--di-font-size-100` … `-1000`, `--di-weight-regular/medium/semibold/bold` |
| Status | `--di-status-{ok,warn,danger,recorded,neutral}-{bg,fg,border,dot}` |
| The one thing | `--di-one`, `--di-one-edge`, `--di-one-ink` (navy in daylight, gold after dark) |
| Selection | `--di-select`, `--di-focus`, `--di-sidebar-focus` (navy-700, `#A9CBF3` after dark), `--di-sidebar-mark` (the sidebar's current page, the same navy), `--di-focus-ring-on-strong`, `--di-inverse-focus`, `--di-bg-selected` (the pale tint) |
| Severity | `--di-severity-{critical,high,medium,low,info}` |
| Record marks | `--di-mark`, `--di-mark-ring`, `--di-mark-surface`, `--di-mark-ink` (neutral; gold inside `data-brand`, which also draws `--di-chart-series` in the seal's gold and `--di-chart-highlight` in the text's ink for a product's signature chart); `--di-seal` only in a brand moment |
| Marked match | `--di-highlight-tint`, `--di-highlight-ink`, `--di-highlight-weight` (`Highlight`) |
| Motion | `--di-duration` (120ms), `--di-duration-slow` (200ms), `--di-ease` |
| Control height | `--di-control-h-sm` (28), `--di-control-h-md` (32, the standard), `--di-control-h-lg` (36), `--di-row-h` (40); compact 24 / 28 / 32 / 32, spacious 32 / 36 / 40 / 48 |
| Density | `--di-inset`, `--di-inset-group`, `--di-inset-tight`, `--di-gap-*`, `--di-icon-*`, `--di-option-h`, `--di-pill-h`, `--di-tip-h` — one value per density (`data-density`: compact, comfortable, spacious); `--di-target` (44) the touch target in every density |
| On navy | `--di-inverse-bg`, `-raised`, `-border`, `-text`, `-muted`, `-seal` — a surface sitting on navy re-points its roles from these |

Rules that make output look native rather than approximate:

- **Navy is the ink and the action.** No accent acts. One filled navy control per view, so it is never unclear which button commits.
- **Depth is a step in tone, not a line.** A table sits on a surface without a frame of its own.
- **Navy selects; `Highlight` marks a match by tint and weight.** Selection, focus and a compared series (`--di-chart-compare`, a lighter navy) are the navy family; `Highlight` is the pale selection tint and medium weight, never an edge. None of them is a status, so none is a `tone`, and none fills a button.
- **Gold marks the one thing in a view** — the first attention item, a verdict, the one value of a chart. In daylight it is an edge, a mark, or the small gold pill with navy words that names the one item (`emphasisLabel`) — **never gold text and never a gold wash under prose**; after dark gold text is allowed (`--di-one-ink`). The seal is the same gold and so a **brand moment only** — sign-in, the brand mark, empty and onboarding states, licence and certificate seals; never in an operational view beside the one thing, and `Button variant="seal"` is never an operational action. The record marks (`SealValue`, the inferred ring, a done step) are neutral in an operational view and turn gold only inside `data-brand`. Keep the word beside any mark.
- **Selection and focus are the navy family**: navy-700 in daylight, `#A9CBF3` after dark, the sidebar's current page included. Never ring focus in gold. Never remove a focus indicator.
- **Warn is its own amber**, so it never reads as the gold. Severity after dark runs orange for medium for the same reason.
- **Figures and machine values are mono and literal.** Timestamps are 24-hour UTC with the `Z` (`09:12:04Z`, `2026-09-18T09:12:04Z`); ordinals are zero-padded two digits (`01`, `02`). Figures are tabular.
- **Three families.** `--di-font-display` (Space Grotesk) is the page's name, a figure, a section head. `--di-font-ui` (IBM Plex Sans, 14px body) is prose. `--di-font-code` (IBM Plex Mono) is anything a machine wrote, and the capital label above a value.
- **Rules only between figures and table rows.** A surface carries a soft shadow at most; a detached plane — menu, modal, toast — a stronger one (`--di-shadow-plane`). No blur behind text.
- **A number only where the order is information.** The rows of a register carry their ordinal in a 38px index column (`--di-index-col`); the steps of a process are `Steps`; the `AttentionList` ranks; a story numbers its phases. A panel, a sheet, a tile or an empty state carries no number: a sheet opened from a row names its record in the `eyebrow`, and a failure says so in words beside its title.
- Motion runs at one of two durations and no others: `--di-duration` 120ms and `--di-duration-slow` 200ms, ease-out, one change at a time.

### API shape

- **Only ever text → a `string` prop. Anything that can hold a component → a slot.** A slot is a named sub-component written as a child, in any order: `<Panel><PanelFooter>…</PanelFooter></Panel>`, `<Notice><NoticeIcon/>…`, `<Toast><ToastAction>…`.
- **A variant is one union prop**, never a family of booleans: `hint` + `hintTone` (`neutral | warn | sealed | error`), `layout`, `tone`, `size`.
- **`tone` means one thing: status on the shared ramp** — `neutral | ok | warn | danger`, plus `recorded` and `inferred` on `StatusPill`. Anything that is not a status gets its own name: `surface` (`Panel`), `level` (a field’s `confidence`), `variant` (`Button`, `IconTile`, `Eyebrow`), `tier` (`PageHeader`, `Disclosure`, `FactList`), `layout` (`FactList`, `Switch`), `labelTrack` (`TextField`, `Select`), `size` (`Button`, `Notice`), `gap` (`Stack`). `neutral` is the word for "nothing special" — never `default`, never `info`.
- **One name per thing.** The hollow ring is `inferred` everywhere: `SealMark`, `StatusPill`, `Button`. Never `ai`. Gold as a value is `seal`, never `gold` — a public prop does not name a colour.
- **Every visible string is a prop.** Nothing has baked-in language.
- **`DataTable` takes no `rows` array.** Map your own data into `TableHead`, `TableBody`, `TableRow`, `TableIndex`, `TableCell`; a `FilterBar` (or the selection bar, a `Toolbar`, in its place) and `TableFooter` are slots. A grid wider than its frame scrolls sideways inside it: the row's name (the column marked `pinned`, else the first headed by words) stays at the inline start with every column before it, and a shade marks each side that hides columns. `narrow="stack"` turns each row into a block under 600px of frame instead, for a log, a list of events or a list of people read row by row; a row's actions (its last cell, unlabelled, `align="end"`) close the name's line. A `TableCell colSpan="all"` runs across every column, for a separator row between rows. A `TableGroupRow label` heads each run of rows that share a value the list is ordered by (seen in the last 24 hours, the last 7 days); a group with no rows gets none. `InfiniteTable` takes `groupOf(index)` instead and keeps the open group's row under its head while the page scrolls; after a page that did not arrive it asks no more until the reader presses its `retryLabel` button. A `narrow="stack"` table with sortable columns gives its `TableHead` a `sortLabel` ("Sort by"): stacked, one button with a menu holds the order. Rows chosen for an action take the table's `selection` (`keys` in reading order, `selected`, `onChange`, `isDisabled`; an `InfiniteTable` and a `CursorTable` know their keys): a `TableSelectColumn label` first in the head, a `TableSelectCell rowKey label` first in each row, in the ordinal's place, never a hand-placed `Checkbox`. Shift takes a range; the checked box alone marks a chosen row, `TableRow active` stays the row an open pane shows.
- **`Pagination` and `Switch` are controlled** — you own `page` / `checked`.
- **`Button` navigates when you give it an `href`** — it renders a real `<a>` carrying the same chrome, so a link that looks like a button is `<Button href="…" variant="secondary">`, never a hand-rolled anchor with button styling and never a `Button` wrapped in an `<a>`. In an app with a router, pass the router's link as `render` instead: `<Button render={<Link to="/pricing" />} variant="secondary">`, so it navigates without a page load. A blocked link (`disabled` or `loading`) drops its address and carries `aria-disabled`, because an anchor has no `disabled`. A button that waits but stays reachable (Send in an empty composer) takes `aria-disabled`: it stays in the tab order and its press does nothing; `disabled` takes it out. `TextLink` is the underlined link in text: `href`, `render` for a router's link, or neither for a `<button>` that acts. `Breadcrumb` items and `FlyoutItem` take `href` or `render` the same way.
- **`Icon` takes one Lucide icon as its child**: `<Icon label="Search"><Search aria-hidden /></Icon>`.
- **`Chart` wraps one Recharts chart**; `ChartConfig` names each series and its colour, and `ChartTooltip`/`ChartLegend` read the same config. Chart colours are only `--di-chart-series`, `--di-chart-highlight` (the one value, gold), `--di-chart-compare` (the comparison series, a lighter navy — also `LevelMeter`'s comparison track), `--di-chart-muted`, `--di-chart-band`. An ordered status scale (low → warn → danger: a stacked severity, a meter's zones, a `Distribution` row's `tone`) is `--di-chart-series`, `--di-chart-warn`, `--di-chart-danger` — not the status dots, which sit too close together to tell apart side by side. Kinds without an order (`EventTimeline` and `TimelineSummary` `series`) are `--di-chart-category-1` to `-6`, in the declared order; none is red, orange or gold. Never draw a one-off SVG chart; a network of nodes and edges is `NetworkGraph`, a workflow of steps `FlowEditor`.
- **A page or section heading is a slot, because it can hold a `Highlight`**: `<PageHeader eyebrow="…" lede="…"><PageHeaderTitle>…</PageHeaderTitle><PageHeaderAside>…</PageHeaderAside></PageHeader>`, the same for a section with `PageHeader level={2}`. A `Panel` or `Dialog` title stays a string — the page marks one place, and it is never a panel's title. A `lede` that holds an element is `PageHeaderLede` or `DialogLede` in its place.
- **Text a person wrote carries its own direction**: `<span dir="auto">` around it, in a `CellSecondary`, a `PageHeaderLede` or a `DialogLede`.
- Nothing a model proposes runs before an operator confirms it, and the confirmation states basis, scope and reversibility first.

### Exploring a variation

To try different colour, override token **values** — never swap a component's styling, and never write a hex into markup. One block at the top of the design and every component follows, in both themes:

```css
:root { --di-one: #B8912F; --di-fill-strong: #0E2A55; }
:root[data-theme="dark"] { --di-fill-strong: #F2F0E6; }
```

Keep the names and keep the roles: `--di-seal` stays the *recorded* mark, `--di-ai-ring` stays *inferred*, a status `-bg` stays a pale wash its `-fg` reads on. Redefining what a token **means** breaks the register even when the colour is pretty. When handing back, say which tokens you changed; engineering sets those values in the token files.

These rules are enforced in the library, not merely requested: an axe violation fails its tests, visible text must meet WCAG AA, and status must be a word plus a mark rather than colour alone. A design that follows them ships as-is.

### The type scale

Every step is a token. A **console** screen never goes above `-800`, and reaches
it only with the page's name on a wide head; the top two steps are the display
tier the brand pages use, and nothing else.

| Role | Token | Face | Size | Weight | Where |
| --- | --- | --- | --- | --- | --- |
| Display | `--di-brand-title-size` (`-800` to `-1000`) | Space Grotesk | 34–56px | 700 | Brand page title |
| Title | `--di-brand-section-title-size` (`-700` to `-800`) | Space Grotesk | 28–34px | 700 | Brand page section |
| Page | `--di-page-title-size` (`-700` to `-800`) | Space Grotesk | 28–34px | 700 | `PageHeader`: the page's name; `Figure` value |
| Section | `--di-font-size-600` | Space Grotesk | 20px | 700 | `PageHeader level={2}`, the attention heading |
| Brand lede | `--di-brand-lede-size` (`-550`) | IBM Plex Sans | 18px | 400 | `PageHeader tier="brand"` lede, a brand question (`Disclosure tier="brand"`) |
| Block | `--di-font-size-500` | IBM Plex Sans | 16px | 600 | A panel's or an attention item's title |
| **Body** | `--di-font-size-400` | IBM Plex Sans | **14px** | 400 | The console body — `base.css` |
| Interface | `--di-font-size-400` | IBM Plex Sans | 14px | 500 | Control labels |
| Hint | `--di-font-size-300` | IBM Plex Sans | 12px | 400 | Field hints, a panel's note |
| Meta | `--di-font-size-300` | IBM Plex Mono | 12px | 400 | `MetaLine`, `PageHeaderMeta` |
| Identifier | `--di-font-size-400` | IBM Plex Mono | 14px | 400 | Identifiers, hashes, timestamps |
| Label | `--di-font-size-200` | IBM Plex Mono | 11px | 500 | The label above a value — uppercase, 0.1em |
| Micro | `--di-font-size-100` | IBM Plex Mono | 10px | 500 | `Kbd`, tile ordinal |

`-550` is the ramp's one interpolated step, and it is the reason the brand tier
reads: 16 to 20 is where prose hierarchy lives, and with nothing between them a
page lede, a section lede and a card heading all landed on 16.

Figures are tabular throughout, so a column of readings does not jitter as it
updates.

### The dimensional ramps

`Foundations/Space and shape` draws these. The library refuses any value off
these ramps.

**Space** — 2, 4, 6, 8, 12, 16, 24, 32, 48, 64, 96. Fine at the bottom, coarse
at the top, because that is where the density is: a 28px control cannot be padded
on a 4px grid. 4 is a mark to its word; 6 is inside a dense control; 8 is inside
a standard one; 12 is a panel header or a table cell; 16 is panel content; 24 is
between panels; 32 between sections. The last two steps are the brand tier, the
way the top two type steps are: 48 separates the parts of a brand page, 64 and 96
separate the parts from each other, and **a console screen stops at 48**.

**Radius** — the smaller the thing, the tighter the corner. A tag or a tooltip is
4px, a button, a field or an inset 8px, and the surface holding them 12px, so a
field reads as set *into* the sheet rather than floating on it. Only a pill is fully round, and only because it is a mark.

**Control height** — md (32px) is the standard and covers every form control
unless told otherwise. sm (28) is a chip, or a row of buttons alone (a table row's actions).
A toolbar or filter bar is one height: beside a field or a search every control
is md, since a field has no smaller size. lg (36) is a lone
primary action, the command bar, the tab strip. 40 is a table row.

**Density** — the person chooses compact, comfortable (the default, the values
above) or spacious; `DensityProvider` sets `data-density` on the root, and any
region may set it on its own element. Density scales every size, inset and gap
inside a component, never the type or the page's frame, and a `size` (sm, md,
lg) stays a role: never pick a smaller size to make a screen denser. On a touch
screen every control is a 44px target in every density, and the hit area is apart
from the look: a button, a link, a choice, a close button keep their size and
place, their hit area reaches past them (`Foundations/Space and shape` → Hit
area); rows and options are 44px tall. `Foundations/Space and shape` shows the
same panel in all three; `densityLabels` names them in English,
German and Spanish.

**The index column** — 38px (`--di-index-col`): the ordinal of a row in
`DataTable` and `Loading shape="table"`, and the icon column of `Notice`.
Nothing else carries a number of its own.

### What this system refuses

Where a refusal produced a component, its reason is in that component's docs
(`CommandBar`, `ProposalPanel`, `ConfirmDialog`). The short version, because a
generator that does not know these will reach for them:

- **No undo-first.** Every action is confirmed *before* it runs, stating basis,
  scope and reversibility. What follows is a receipt carrying an audit id
  (`Toast`), never a way back.
- **No glassmorphism or backdrop blur.** A mono value behind frosted glass has
  no measurable contrast.
- **No gradient edges, glow, pulse or sparkle glyphs.** The least verifiable
  output cannot be the most decorated one.
- **No navigation that hides or reorders itself.** The rail is fixed, in the
  order the product declares.
- **An AI control is marked by a hollow ring and a gold hairline**, never by a
  gradient or a sparkle — the unsealed thing is the *less* decorated one.
- **Micro-interaction is a colour change on buttons**, 120ms, ease-out. No lift,
  no scale, no press. Never on a table row: forty thousand rows have to hold
  still.

### The register rules

`Foundations/Our look` shows these as do/don't pairs; the story tests measure
the ones a machine can.

- **Depth is a step in tone, not a line.** Never a surface on the same surface:
  a panel inside a panel takes the inset tone and drops its edge; a table on a
  surface drops its frame. A line only separates rows of a table or figures of
  a row. Only a detached plane (menu, dialog, toast) casts a shadow.
- **One outline per object.** Nothing outlined sits within 8px inside something
  outlined. Selection inside a frame is a fill; items in a framed row are framed
  cells with no track, or unframed in one frame.
- **Text keeps 12px from its surface's edge.** Rows, menus and media run to the
  edge on purpose. Footers and secondary zones are a quieter tone than the
  content; controls under a list start on its text edge, or sit centred.
- **One strongest element per view;** the header orients, it does not compete.
  One bold voice per block (only the title), one label style per block (mono
  capitals above values, or sentence-case labels beside them). An opened part
  belongs to its head: same surface, same inset, its text on the title's edge.
- **Selection is the pale tint plus a navy edge** — the tint shows what
  is chosen, the edge carries the contrast. Never a solid background in the selection colour:
  segments take a raised neutral thumb, toggles and chosen days the primary ink.
- **Focus is one ring model:** `--di-focus-ring-width` solid
  `--di-focus-ring-color`, on `:focus-visible` only. A free-standing control
  takes it outside at `--di-focus-ring-offset`; an item that touches its
  neighbours or sits in a clipping frame (menu and option rows, sidebar items,
  table rows, tabs, segments) takes it inside; a framed item in a group takes it
  on its edge, so focus and selection are one indicator, never two rings. Inside
  a strong fill it is `--di-focus-ring-on-strong`. Every scroll frame keeps
  `--di-focus-ring-reach` as padding, so a ring is never cut.
- **Marks of provenance:** a filled dot is recorded and verifiable, a hollow
  ring is inferred. The word beside the mark carries the meaning. Marks are ink
  in an operational view, so gold stays with the one object; gold marks only in
  a brand context. Timestamps are ISO 8601 in mono; the tick rule is the only
  ornament, and only beside a measurement.
- **A number only where order is information:** steps of a process, the rank
  in an attention list. Never on a panel, a dialog, a card or an empty notice.
- **Danger stays apart:** irreversible actions sit in a `Panel tone="danger"`,
  one `DangerAction` each, and the confirmation (`ConfirmDialog`) carries the
  danger signal itself.
- **Wording:** a button is a verb and an object ("Rotate key"). A state is a
  word beside its mark. An empty list says why and offers one way out. A failure
  says what failed and what still works — no "Oops", no apology, no exclamation
  mark. A confirmation states basis, scope and reversibility before the action;
  what follows is a receipt with the audit id. Sentence case; capitals only in a
  mono label. No hype words, no emoji. German addresses the reader with "Sie",
  Spanish with "usted"; German runs about a third longer and wraps between
  words, a button keeps its label on one line unless it takes `wrap`.

### The mark

Six fixed assets, each with one context: **Primary** (navy on ivory or paper — the default lockup), **Inverse** (ivory on navy — sidebar, cover, dark fields), **Monochrome** (one colour, when the pair cannot be printed), **Mark only** (the symbol, when the name is already in the sentence) **Mark, inverse** (the same symbol on navy; the gold node is the tittle) and **Mark, mono** (the symbol in one ink, where the mono lockup has no room). A lockup is never rebuilt from the mark and a typeface.

Minimum sizes: **20px** height digital (UI, web, small cards), **10mm** in print (letterheads, cards), **16px / 6mm** for the mark alone (favicons, avatars).

Clear space: X is the height of the mark's cap. Keep at least **1X** of empty space on all four sides.

Six things never to do — the logo is one unit, and each of these breaks the meaning:

- **Don't stretch or skew** — scale it uniformly.
- **Don't recolour** — only navy and gold, or the inverse.
- **Don't put it on gold** — the mark disappears. Inverse is for navy.
- **Don't add a drop shadow** — the mark is flat.
- **Don't use a photograph** — solid navy or ivory only.
- **Don't rotate** — the mark stays horizontal.

Beside another mark: match optical height, not the bounding box. The separator is a vertical rule — never an ampersand, slash, plus or multiplication sign. In a strip of three or more, use the monochrome logo.

### Where the truth is

Read the real files before styling: `styles.css` and its `@import` closure carry every token; each component's `<Name>.d.ts` is its exact API and `<Name>.prompt.md` its usage notes. They beat any summary here.

### A brand page

The same library, at the display tier. There is **no parallel set of brand
components** — `PageHeader` (at either `level`), `Disclosure` and `FactList`
carry a `tier`, and `brand` is the other value.

- **`tier="brand"`** sets the title on the top of the ramp and measures it to
  16ch (`PageHeader`) or 22ch (`PageHeader level={2}`), with the lede at
  `--di-brand-lede-size`. It carries **no bottom margin**: a brand page's
  rhythm belongs to the `Stack` around it. The title is sized by the width of
  its own head, not the window, so a title in half a page is set for half a
  page; a long German word hyphenates in the language `lang` names.
- **`Disclosure tier="brand"`** for the page's questions and answers (an FAQ):
  the question at 18px over a 16px answer. **`FactList tier="brand"`** sets any
  layout to be read: values at 16px, labels at 14px, captions at 12px.
- **Tune a size by its variable, never by restyling a class:**
  `--di-brand-title-size`, `--di-brand-section-title-size`,
  `--di-brand-lede-size`, `--di-brand-quote-size`,
  `--di-brand-disclosure-title-size`, `--di-brand-disclosure-body-size`,
  `--di-brand-fact-label-size`, `--di-brand-fact-caption-size`,
  `--di-brand-fact-value-size`, `--di-brand-fact-statement-size`,
  `--di-brand-point-title-size`, `--di-brand-point-body-size`; the console
  has `--di-page-title-size`, `--di-disclosure-title-size`,
  `--di-disclosure-gap` (head to body), `--di-figure-hero-size`.
- **`Stack gap={48}`, `{64}`, `{96}`** is that rhythm. 48 separates the parts of
  a page, 64 and 96 separate the parts from each other. A console screen stops at
  48.
- **`PointList`** for a band of named points (trust tiles, what a release
  carries): a heading over a paragraph each, at the `heading` level the page's
  outline asks for; the heading runs 18 to 20px with the list's column.
- **`FactList layout="grid"`** for a band of terms; **`PullQuote`** for the page's
  one sentence of rhetoric (no attribution — a pull quote with a byline is a
  testimonial); and **`Grid`** for a two-column band.
- **`labelTrack="prose"`** on `TextField` and `Select`, where a person is filling
  a form in for themselves rather than reading a record.
- **`Button size="lg"`** for the page's call to action, with `href` or a router
  link in `render`.
- **`Eyebrow`** has two variants and they are not interchangeable. `sealed` is the
  section label beside the seal with a rule to the edge, and there is **one per view**.
  `plain` is the label alone and repeats down a page — it is what `PageHeader` renders
  from its `eyebrow` string. A page that repeated the
  sealed one would be claiming a seal per heading.

The Foundations pages are rendered from exactly these components and nothing
else, which is what keeps the tier honest.

### A build

```jsx
<Panel title="Source register">
  <PanelMeta><SealValue stateLabel="Sealed">09:12:04Z</SealValue></PanelMeta>
  <DataTable caption="Sources" indexed={true}>
    <TableHead>
      <TableColumn index={true}>Ordinal</TableColumn>
      <TableColumn sort="ascending">Host</TableColumn>
      <TableColumn>Manifest</TableColumn>
      <TableColumn align="end">State</TableColumn>
    </TableHead>
    <TableBody>
      <TableRow>
        <TableIndex>01</TableIndex>
        <TableCell>
          <CellLead>
            <CellIcon><Server aria-hidden /></CellIcon>
            <CellStack primary="registry.example.org" secondary="WS-01 · registry" />
          </CellLead>
        </TableCell>
        <TableCell>
          <SealValue state="sealed" stateLabel="Sealed">a4f9c21e</SealValue>
        </TableCell>
        <TableCell align="end"><StatusPill tone="ok">running</StatusPill></TableCell>
      </TableRow>
    </TableBody>
  </DataTable>
  <PanelFooter>1–5 of 24</PanelFooter>
  <PanelActions><Button variant="primary">Seal entry</Button></PanelActions>
</Panel>
```

A `Panel` is one surface at one inset all round (24px, 16px on a phone): the head, the content and the footer are rows 16px apart, never bands. The title is the display face and the block's one bold line; `PanelLead`, the body and `PanelNote` are regular weight. A state sits beside the title it qualifies (`PanelStatus` holding a `StatusPill`); a count or a time sits at the head's end (`PanelMeta`); `PanelActions` sit at the end of the `PanelFooter` row, or at the head's end when there is no footer.

`TableHead` holds `TableColumn` (props: `index`, `sort`, `align`, `width`, `pinned`, `rowHeader`) — there is no `as="th"`; `rowHeader` on the column that names each row makes its body cells `<th scope="row">`. `TableRow` takes `active` and `tone`; `TableCell` takes `align` and `mono`. A cell's lead is `CellLead` + `CellIcon` + `CellStack`; a long value takes `primaryWidth="20rem"` and a description under it `secondaryWidth="20rem"` to wrap there, a line that holds an element is a `CellSecondary` child in place of `secondary`, and a `Badge` beside the value sits in a `CellBadge` inside the `CellStack`.

**A line that reports a measured value is a slot, not a string.** A count, a timestamp, a version, a delta, a caveat or a basis routinely arrives sealed, in the mono track, or with a state beside it, and a `string` prop can carry none of that. These are the slots: `PanelMeta`, `StepFooter`, `ProposalNote`, `RecordCount`, `RecordDetail`, `FigureNote`, `RecordBasis`, `SignInVersion`. Text a person reads as prose — `title`, `label`, `caption`, `legend`, `body`, and every `*Label` accessible name — stays a string prop.
