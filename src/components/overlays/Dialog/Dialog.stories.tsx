import type { Meta, StoryObj } from "@storybook/react-vite";
import { StrictMode, useEffect, useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { Button } from "../../actions/Button";
import { Fact, FactList } from "../../records/FactList";
import { CellStack, DataTable, TableBody, TableCell, TableColumn, TableHead, TableRow } from "../../tables/DataTable";
import { ChoiceGroup } from "../../forms/choice/ChoiceGroup";
import { Radio } from "../../forms/choice/Radio";
import { Select } from "../../forms/select/Select";
import { TextField } from "../../forms/text/TextField";
import { Stack } from "../../layout/arrange/Stack";
import { Page } from "../../layout/page/Page";
import { Panel } from "../../layout/page/Panel";
import { PageHeader, PageHeaderTitle } from "../../layout/page/PageHeader";
import { TextLink } from "../../text/TextLink";
import { Dialog, DialogFooter, DialogLede } from "./Dialog";

const meta = {
  title: "Overlays/Dialog",
  component: Dialog,
  subcomponents: { DialogFooter, DialogLede },
  tags: ["layer:block", "autodocs"],
  parameters: {
    // `showModal()` makes the rest of the document inert; inline on the Docs page that would be the prose.
    docs: { story: { inline: false, height: "520px" } },
  },
  args: {
    open: false,
    title: "Jonas Brandt",
    lede: "jonas.brandt@data-insights.ai",
    eyebrow: "Member · WS-01",
    closeLabel: "Close",
    placement: "side",
    size: "md",
    dismissal: "dismissible",
    onClose: () => {},
    children: null,
  },
  argTypes: {
    dismissal: { control: "radio", options: ["dismissible", "required"] },
    placement: { control: "radio", options: ["side", "center", "bottom"] },
    size: { control: "radio", options: ["sm", "md", "lg", "xl"] },
    eyebrowTone: { control: "radio", options: ["quiet", "danger"] },
    children: { control: false },
  },
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;
type Args = Parameters<typeof Dialog>[0];

function Member(args: Args) {
  const [open, setOpen] = useState(false);
  return (
    <Panel title="Members" heading={2}>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open member
      </Button>
      <Dialog {...args} open={open} onClose={() => setOpen(false)}>
        <FactList layout="columns">
          <Fact label="Role">Administrator</Fact>
          <Fact label="Joined">3 Mar 2026</Fact>
          <Fact label="Last sign-in">Today, 08:47</Fact>
          <Fact label="Workspaces">WS-01, WS-04</Fact>
        </FactList>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setOpen(false)}>
            Change role
          </Button>
        </DialogFooter>
      </Dialog>
    </Panel>
  );
}

/**
 * A record opened from its row, from the right edge. The eyebrow names the
 * kind of record and its workspace, so the dialog stays tied to the row.
 * With no field to start in, focus lands on the title, never on the close
 * button; Escape returns it to the opener.
 */
export const FromARow: Story = {
  render: (args) => <Member {...args} />,
  play: async ({ canvasElement }) => {
    const opener = within(canvasElement).getByRole("button", { name: "Open member" });
    await userEvent.click(opener);
    const dialog = await within(canvasElement.ownerDocument.body).findByRole("dialog", { name: "Jonas Brandt" });
    await waitFor(() => expect(dialog).toBeVisible());
    await expect(getComputedStyle(canvasElement.ownerDocument.body).overflow).toBe("hidden");
    await waitFor(() => expect(within(dialog).getByRole("heading", { name: "Jonas Brandt" })).toHaveFocus());
    // One inset all round: as far from the top to the eyebrow as from the footer to the bottom.
    const box = dialog.getBoundingClientRect();
    const head = dialog.querySelector(".di-dialog-head")!.getBoundingClientRect();
    const actions = within(dialog).getByRole("button", { name: "Change role" }).getBoundingClientRect();
    await expect(Math.round(box.bottom - actions.bottom)).toBe(
      Math.round(parseFloat(getComputedStyle(dialog.querySelector(".di-dialog-head")!).paddingTop)),
    );
    await expect(head.top).toBe(box.top);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(opener).toHaveFocus());
    await userEvent.click(opener);
  },
};

/** A line a person wrote under the title: `DialogLede` holds it in a `dir="auto"`, so it reads in its own direction. */
export const LedeAPersonWrote: Story = {
  args: { open: true, placement: "center", size: "sm", title: "Head office", lede: undefined, eyebrow: undefined },
  render: (args) => (
    <Dialog {...args}>
      <DialogLede>
        <span dir="auto">بوابة المكتب الرئيسي</span>
      </DialogLede>
      <FactList layout="columns">
        <Fact label="Domains">2 verified</Fact>
      </FactList>
    </Dialog>
  ),
  play: async ({ canvasElement }) => {
    const dialog = await within(canvasElement.ownerDocument.body).findByRole("dialog", { name: "Head office" });
    const words = within(dialog).getByText("بوابة المكتب الرئيسي");
    await expect(getComputedStyle(words).direction).toBe("rtl");
    await expect(words.closest(".di-dialog-head")).not.toBeNull();
  },
};

function EditForm(args: Args) {
  const [open, setOpen] = useState(false);
  return (
    <Panel title="feed.example.io" heading={2}>
      <Button onClick={() => setOpen(true)}>Edit source</Button>
      <Dialog
        {...args}
        open={open}
        onClose={() => setOpen(false)}
        onSubmit={(event) => {
          event.preventDefault();
          setOpen(false);
        }}
      >
        <TextField id="source-name" label="Name" defaultValue="North hub" />
        <TextField
          id="source-host"
          label="Host"
          mono
          defaultValue="10.20.4.11"
          hint="An address or a name the collector resolves."
        />
        <DialogFooter>
          <Button variant="secondary" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button type="submit">Save</Button>
        </DialogFooter>
      </Dialog>
    </Panel>
  );
}

/** A form beside the list: focus starts in the first field, Enter saves, Escape cancels. */
export const EditAForm: Story = {
  args: { title: "Edit source", lede: undefined, eyebrow: "Source · WS-01" },
  render: (args) => <EditForm {...args} />,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Edit source" }));
    const dialog = await within(canvasElement.ownerDocument.body).findByRole("dialog", { name: "Edit source" });
    await waitFor(() => expect(within(dialog).getByLabelText("Name")).toHaveFocus());
  },
};

function Decision(args: Args) {
  const [open, setOpen] = useState(false);
  return (
    <Panel title="Register" heading={2}>
      <Button onClick={() => setOpen(true)}>Export register</Button>
      <Dialog {...args} open={open} onClose={() => setOpen(false)}>
        <p>The export carries every seal, so a recipient can verify it offline.</p>
        <FactList>
          <Fact label="Scope">WS-01 · 24,918 entries</Fact>
          <Fact label="Format">JSON Lines, gzip</Fact>
          <Fact label="Size">≈ 84 MB</Fact>
        </FactList>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={() => setOpen(false)}>Export</Button>
        </DialogFooter>
      </Dialog>
    </Panel>
  );
}

/**
 * A decision in the middle of the screen. Its eyebrow is quiet: an export
 * is not a warning. Only a dialog that asks before something irreversible
 * sets `eyebrowTone="danger"`, and that one is a `ConfirmDialog`.
 */
export const ADecision: Story = {
  args: {
    placement: "center",
    title: "Export the register?",
    lede: undefined,
    eyebrow: "Register · WS-01",
    closeLabel: undefined,
  },
  render: (args) => <Decision {...args} />,
  play: async ({ canvasElement }) => {
    const opener = within(canvasElement).getByRole("button", { name: "Export register" });
    await userEvent.click(opener);
    const dialog = await within(canvasElement.ownerDocument.body).findByRole("dialog", {
      name: "Export the register?",
    });
    await waitFor(() => expect(dialog).toBeVisible());
    // The checks after play measure colour; wait until the fade has ended.
    await waitFor(() => expect(getComputedStyle(dialog).opacity).toBe("1"));
    await waitFor(() => expect(within(dialog).getByRole("heading", { name: "Export the register?" })).toHaveFocus());
    await expect(within(dialog).getByText("Register · WS-01").closest(".di-eyebrow")).not.toHaveClass("is-danger");
    await expect(dialog.querySelector(".di-modal-icon, .di-dialog-icon")).toBeNull();
    // The space above the eyebrow equals the space below the actions.
    const box = dialog.getBoundingClientRect();
    const eyebrow = dialog.querySelector(".di-eyebrow")!.getBoundingClientRect();
    const actions = Math.max(
      ...Array.from(dialog.querySelectorAll(".di-dialog-footer button")).map((b) => b.getBoundingClientRect().bottom),
    );
    await expect(Math.abs(eyebrow.top - box.top - (box.bottom - actions))).toBeLessThanOrEqual(1);
  },
};

function Required(args: Args) {
  const [open, setOpen] = useState(false);
  return (
    <Panel title="Workspace" heading={2}>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Check for updates
      </Button>
      <Dialog {...args} open={open} onClose={() => setOpen(false)}>
        <p>A new version is installed. Reload to continue working.</p>
        <DialogFooter>
          <Button onClick={() => setOpen(false)}>Reload now</Button>
        </DialogFooter>
      </Dialog>
    </Panel>
  );
}

/**
 * A step the page cannot go on without, such as a new version the page
 * needs: an `alertdialog` with no close button, which Escape and Back do
 * not close, not even twice in a row. Only its own action leaves it.
 */
export const RequiredStep: Story = {
  args: {
    placement: "center",
    dismissal: "required",
    title: "Update required",
    lede: undefined,
    eyebrow: undefined,
    closeLabel: undefined,
  },
  render: (args) => <Required {...args} />,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Check for updates" }));
    const body = within(canvasElement.ownerDocument.body);
    const dialog = await body.findByRole("alertdialog", { name: "Update required" });
    await waitFor(() => expect(getComputedStyle(dialog).opacity).toBe("1"));
    await userEvent.keyboard("{Escape}");
    await userEvent.keyboard("{Escape}");
    await expect((dialog as HTMLDialogElement).open).toBe(true);
    await expect(within(dialog).getAllByRole("button")).toHaveLength(1);
    await userEvent.click(within(dialog).getByRole("button", { name: "Reload now" }));
    await waitFor(() => expect((dialog as HTMLDialogElement).open).toBe(false));
  },
};

const periods = [
  { id: "p-24h", label: "Last 24 hours" },
  { id: "p-7d", label: "Last 7 days" },
  { id: "p-30d", label: "Last 30 days" },
  { id: "p-q", label: "This quarter" },
];

function Picker(args: Args) {
  const [open, setOpen] = useState(false);
  const [period, setPeriod] = useState("p-7d");
  return (
    <Panel title="Activity" heading={2}>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        {periods.find((p) => p.id === period)?.label}
      </Button>
      <Dialog {...args} open={open} onClose={() => setOpen(false)}>
        <ChoiceGroup legend="Period">
          {periods.map((p) => (
            <Radio
              key={p.id}
              id={p.id}
              name="period"
              label={p.label}
              checked={period === p.id}
              onChange={() => setPeriod(p.id)}
            />
          ))}
        </ChoiceGroup>
        <DialogFooter>
          <Button onClick={() => setOpen(false)}>Apply</Button>
        </DialogFooter>
      </Dialog>
    </Panel>
  );
}

/** A picker on a phone rises from the bottom edge, within reach of the thumb; a press on the scrim closes it. */
export const APhonePicker: Story = {
  args: { placement: "bottom", title: "Show entries from", lede: undefined, eyebrow: undefined },
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "phone", isRotated: false } },
  render: (args) => <Picker {...args} />,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Last 7 days" }));
    const dialog = await within(canvasElement.ownerDocument.body).findByRole("dialog", { name: "Show entries from" });
    await waitFor(() => expect(dialog).toBeVisible());
    await waitFor(() =>
      expect(Math.round(dialog.getBoundingClientRect().bottom)).toBe(
        canvasElement.ownerDocument.documentElement.clientHeight,
      ),
    );
    await expectPickerWidth(dialog);
  },
};

/** The home indicator of an iPhone's Home Screen app; a browser here has none, so the story sets the slot. */
const homeIndicator = 34;

/**
 * In an iPhone's Home Screen app the picker stands over the home indicator,
 * where a swipe leaves the app: its last row keeps that room under it. With
 * a keyboard in, the sheet stands on the keyboard and keeps its inset only.
 */
export const APhonePickerAboveTheHomeIndicator: Story = {
  args: { placement: "bottom", title: "Show entries from", lede: undefined, eyebrow: undefined },
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "phone", isRotated: false } },
  beforeEach: () => {
    const root = document.documentElement;
    root.style.setProperty("--di-safe-bottom", `${homeIndicator}px`);
    return () => root.style.removeProperty("--di-safe-bottom");
  },
  render: (args) => <Picker {...args} />,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Last 7 days" }));
    const dialog = await within(canvasElement.ownerDocument.body).findByRole("dialog", { name: "Show entries from" });
    await waitFor(() => expect(dialog.getAnimations().length).toBe(0));
    const apply = within(dialog).getByRole("button", { name: "Apply" });
    const room = () => dialog.getBoundingClientRect().bottom - apply.getBoundingClientRect().bottom;
    await expect(room()).toBeGreaterThanOrEqual(homeIndicator);
    const root = document.documentElement;
    const inset = parseFloat(getComputedStyle(dialog).getPropertyValue("--di-dialog-inset"));
    root.toggleAttribute("data-keyboard", true);
    try {
      await expect(Math.round(room())).toBe(Math.round(inset));
    } finally {
      root.toggleAttribute("data-keyboard", false);
    }
  },
};

function SearchPicker(args: Args) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  return (
    <Panel title="Activity" heading={2}>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Choose a source
      </Button>
      <Dialog {...args} open={open} onClose={() => setOpen(false)}>
        <TextField
          id="source-search"
          label="Find a source"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <ChoiceGroup legend="Source">
          {sources.map((s) => (
            <Radio key={s.name} id={`source-${s.host}`} name="source" label={s.name} />
          ))}
        </ChoiceGroup>
      </Dialog>
    </Panel>
  );
}

/**
 * A picker with a search above its choices. On a touch screen it opens on
 * its title, so no keyboard comes up over the choices; a tap on the search
 * brings it. With a mouse or a keyboard, the search takes the focus.
 */
export const APhonePickerWithASearch: Story = {
  args: { placement: "bottom", title: "Choose a source", lede: undefined, eyebrow: undefined },
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "phone", isRotated: false } },
  render: (args) => <SearchPicker {...args} />,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Choose a source" }));
    const dialog = await within(canvasElement.ownerDocument.body).findByRole("dialog", { name: "Choose a source" });
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    await waitFor(() =>
      expect(
        coarse
          ? within(dialog).getByRole("heading", { name: "Choose a source" })
          : within(dialog).getByRole("searchbox", { name: "Find a source" }),
      ).toHaveFocus(),
    );
  },
};

/** `initialFocus="title"` opens a form on its title: a screen reader reads what the dialog is before its first field. */
export const OpensOnItsTitle: Story = {
  args: { title: "Rename source", initialFocus: "title", lede: undefined, eyebrow: undefined },
  render: (args) => <EditForm {...args} />,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Edit source" }));
    const dialog = await within(canvasElement.ownerDocument.body).findByRole("dialog", { name: "Rename source" });
    await waitFor(() => expect(within(dialog).getByRole("heading", { name: "Rename source" })).toHaveFocus());
  },
};

/** On a phone the picker spans the screen; above 600px it keeps a form's width, centred on the bottom edge. */
async function expectPickerWidth(dialog: HTMLElement) {
  const page = dialog.ownerDocument.documentElement.clientWidth;
  const probe = dialog.ownerDocument.createElement("div");
  probe.style.width = "var(--di-measure-form)";
  dialog.ownerDocument.body.append(probe);
  const form = probe.getBoundingClientRect().width;
  probe.remove();
  const box = dialog.getBoundingClientRect();
  await expect(Math.round(box.width)).toBe(Math.round(page > 600 ? Math.min(page, form) : page));
  await expect(Math.abs(box.left - (page - box.right))).toBeLessThanOrEqual(1);
}

/** The same picker on a wide screen: a form's width, centred, still rising from the bottom edge. */
export const APickerOnAWideScreen: Story = {
  args: { placement: "bottom", title: "Show entries from", lede: undefined, eyebrow: undefined },
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "desk", isRotated: false } },
  render: (args) => <Picker {...args} />,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Last 7 days" }));
    const dialog = await within(canvasElement.ownerDocument.body).findByRole("dialog", { name: "Show entries from" });
    await waitFor(() => expect(dialog).toBeVisible());
    await waitFor(() => expect(dialog.getAnimations().length).toBe(0));
    await expectPickerWidth(dialog);
  },
};

const sources = [
  { name: "North hub", host: "10.20.4.11" },
  { name: "Branch office", host: "10.40.1.3" },
];

function DockedPage({ children, ...args }: Args) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <Page width="list">
      <PageHeader>
        <PageHeaderTitle>Sources</PageHeaderTitle>
      </PageHeader>
      <DataTable caption="Sources">
        <TableHead>
          <TableColumn>Source</TableColumn>
        </TableHead>
        <TableBody>
          {sources.map((s) => (
            <TableRow key={s.name}>
              <TableCell>
                <CellStack secondary={s.host}>
                  <TextLink
                    href="#source"
                    onClick={(event) => {
                      event.preventDefault();
                      setOpen(s.name);
                    }}
                  >
                    {s.name}
                  </TextLink>
                </CellStack>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </DataTable>
      <Dialog {...args} open={open !== null} title={open ?? ""} onClose={() => setOpen(null)}>
        {children ?? (
          <FactList layout="columns">
            <Fact label="Host">{sources.find((s) => s.name === open)?.host}</Fact>
            <Fact label="State">Collecting</Fact>
          </FactList>
        )}
      </Dialog>
    </Page>
  );
}

/**
 * In a `list` or `detail` page wide enough for its side column, an `md`
 * side dialog docks there: no scrim, the list stays usable beside it.
 * Focus still lands on its title and returns to the row's link.
 */
export const DockedInAPage: Story = {
  args: { eyebrow: "Source · WS-01", lede: undefined },
  parameters: { layout: "fullscreen" },
  render: (args) => <DockedPage {...args} />,
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole("link", { name: "North hub" });
    await userEvent.click(link);
    const heading = await within(canvasElement.ownerDocument.body).findByRole("heading", { name: "North hub" });
    await waitFor(() => expect(heading).toHaveFocus());
  },
};

function AccessForm() {
  return (
    <Stack variant="form">
      <TextField id="access-name" label="Name" defaultValue="North hub" />
      <Select id="access-level" label="Access" defaultValue="viewer">
        <option value="viewer">Viewer</option>
        <option value="events">Read every collected event in this workspace and export it</option>
      </Select>
    </Stack>
  );
}

function AccessFormDialog(args: Args) {
  const [open, setOpen] = useState(false);
  return (
    <Panel title="North hub" heading={2}>
      <Button onClick={() => setOpen(true)}>Edit access</Button>
      <Dialog {...args} open={open} onClose={() => setOpen(false)}>
        <AccessForm />
      </Dialog>
    </Panel>
  );
}

async function expectSelectToKeepTheColumn(body: HTMLElement) {
  const select = await within(body).findByLabelText<HTMLSelectElement>("Access");
  const nameWidth = within(body).getByLabelText("Name").offsetWidth;
  await expect(select.offsetWidth).toBe(nameWidth);
  await userEvent.selectOptions(select, "events");
  await expect(select.offsetWidth).toBe(nameWidth);
}

/** A select in a dialog's form spans the column like the fields around it, whichever option is picked. */
export const ASelectInAForm: Story = {
  args: { title: "Edit access", lede: undefined, eyebrow: undefined },
  render: (args) => <AccessFormDialog {...args} />,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Edit access" }));
    await expectSelectToKeepTheColumn(canvasElement.ownerDocument.body);
  },
};

/** The same in the side column: docked, the form is as narrow as the rail. */
export const ASelectInADockedForm: Story = {
  args: { lede: undefined, eyebrow: undefined, children: <AccessForm /> },
  parameters: { layout: "fullscreen" },
  render: (args) => <DockedPage {...args} />,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("link", { name: "North hub" }));
    await expectSelectToKeepTheColumn(canvasElement.ownerDocument.body);
  },
};

// Content that takes focus as it mounts, before the dialog's own effects run.
function FocusOnMount() {
  useEffect(() => document.getElementById("watchlist-name")?.focus(), []);
  return <TextField id="watchlist-name" label="Name" defaultValue="Finance laptops" />;
}

function MountedWhileOpen(args: Args & { shortcut?: string }) {
  const { shortcut, ...dialog } = args;
  const [open, setOpen] = useState(false);
  return (
    <Panel title="Finance laptops" heading={2}>
      <Button variant="secondary" shortcut={shortcut} onClick={() => setOpen(true)}>
        Edit watchlist
      </Button>
      {open ? (
        <Dialog {...dialog} open onClose={() => setOpen(false)}>
          <FocusOnMount />
          <DialogFooter>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setOpen(false)}>Save</Button>
          </DialogFooter>
        </Dialog>
      ) : null}
    </Panel>
  );
}

/** A dialog opened by its page key returns focus to the control the key pressed. */
export const OpenedByShortcut: Story = {
  args: { title: "Edit watchlist", lede: undefined, eyebrow: undefined },
  render: (args) => (
    <StrictMode>
      <MountedWhileOpen {...args} shortcut="n" />
    </StrictMode>
  ),
  play: async ({ canvasElement }) => {
    const opener = within(canvasElement).getByRole("button", { name: "Edit watchlist" });
    (canvasElement.ownerDocument.activeElement as HTMLElement | null)?.blur();
    await userEvent.keyboard("n");
    await waitFor(() => expect(within(canvasElement.ownerDocument.body).getByRole("dialog")).toBeVisible());
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(opener).toHaveFocus());
  },
};

/** A dialog the product removes on close still returns focus to its opener, by Escape, Cancel or the close button. */
export const RemovedOnClose: Story = {
  args: { title: "Edit watchlist", lede: undefined, eyebrow: undefined },
  render: (args) => (
    <StrictMode>
      <MountedWhileOpen {...args} />
    </StrictMode>
  ),
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    const opener = within(canvasElement).getByRole("button", { name: "Edit watchlist" });
    await userEvent.click(opener);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(opener).toHaveFocus());
    await userEvent.click(opener);
    await userEvent.click(await body.findByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(opener).toHaveFocus());
    await userEvent.click(opener);
    await userEvent.click(await body.findByRole("button", { name: "Close" }));
    await waitFor(() => expect(opener).toHaveFocus());
  },
};

/**
 * The transition, both ways: a side dialog slides from the edge, a centred
 * one fades and settles down one step, the scrim fades with them, and
 * `allow-discrete` lets the native element animate out as well as in.
 */
export const Transition: Story = {
  args: {
    placement: "center",
    title: "Export the register?",
    lede: undefined,
    eyebrow: "Register · WS-01",
    closeLabel: undefined,
  },
  parameters: { controls: { disable: true } },
  render: (args) => <Decision {...args} />,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Export register" }));
    await waitFor(() =>
      expect(
        within(canvasElement.ownerDocument.body).getByRole("dialog", { name: "Export the register?" }),
      ).toBeVisible(),
    );
  },
};

function WaitingForm(args: Args) {
  const [open, setOpen] = useState(false);
  return (
    <Panel title="API keys" heading={2}>
      <Button onClick={() => setOpen(true)}>New API key</Button>
      <Dialog {...args} open={open} onClose={() => setOpen(false)} onSubmit={(event) => event.preventDefault()}>
        <TextField id="key-name" label="Name" defaultValue="SIEM import" />
        <DialogFooter note="Choose at least one permission.">
          <Button variant="secondary" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button type="submit" disabled>
            Issue key
          </Button>
        </DialogFooter>
      </Dialog>
    </Panel>
  );
}

/** Why the action waits stands at the footer's start; the actions keep their order at its end. */
export const WaitingForAChoice: Story = {
  args: { title: "Issue an API key", lede: undefined, eyebrow: undefined },
  render: (args) => <WaitingForm {...args} />,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "New API key" }));
    const dialog = await within(canvasElement.ownerDocument.body).findByRole("dialog", { name: "Issue an API key" });
    const note = within(dialog).getByText("Choose at least one permission.");
    const cancel = within(dialog).getByRole("button", { name: "Cancel" });
    const issue = within(dialog).getByRole("button", { name: "Issue key" });
    if (window.innerWidth > 600) {
      await expect(note.getBoundingClientRect().right).toBeLessThanOrEqual(cancel.getBoundingClientRect().left);
      await expect(cancel.getBoundingClientRect().right).toBeLessThanOrEqual(issue.getBoundingClientRect().left);
    }
  },
};

/** At a page's side column the reason takes the row above; the actions stay together on theirs. */
export const WaitingAtTheSideColumnsWidth: Story = {
  args: { title: "Issue an API key", lede: undefined, eyebrow: undefined },
  render: (args) => <WaitingForm {...args} />,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "New API key" }));
    const dialog = await within(canvasElement.ownerDocument.body).findByRole("dialog", { name: "Issue an API key" });
    dialog.style.setProperty("--di-dialog-width", "var(--di-rail-width)");
    const note = within(dialog).getByText("Choose at least one permission.");
    const cancel = within(dialog).getByRole("button", { name: "Cancel" });
    const issue = within(dialog).getByRole("button", { name: "Issue key" });
    if (window.innerWidth > 600) {
      await expect(issue.getBoundingClientRect().top).toBe(cancel.getBoundingClientRect().top);
      await expect(cancel.getBoundingClientRect().right).toBeLessThanOrEqual(issue.getBoundingClientRect().left);
      await expect(note.getBoundingClientRect().bottom).toBeLessThanOrEqual(cancel.getBoundingClientRect().top);
    }
  },
};

function FromACell(args: Args) {
  const [open, setOpen] = useState(false);
  return (
    <DataTable caption="Keys">
      <TableHead>
        <TableColumn>Name</TableColumn>
        <TableColumn align="end">Actions</TableColumn>
      </TableHead>
      <TableBody>
        <TableRow>
          <TableCell>Ticket sync</TableCell>
          <TableCell align="end">
            <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
              Replace
            </Button>
            <Dialog {...args} open={open} onClose={() => setOpen(false)}>
              <p>You get a new key with the same name and permissions.</p>
            </Dialog>
          </TableCell>
        </TableRow>
      </TableBody>
    </DataTable>
  );
}

function InsideAForm({ onOuter }: { onOuter: () => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  return (
    <div data-density="compact">
      <Panel title="Workspace" heading={2}>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onOuter();
          }}
        >
          <Button variant="secondary" onClick={() => setOpen(true)}>
            Rename
          </Button>
          <Dialog
            open={open}
            onClose={() => setOpen(false)}
            title="Rename the workspace"
            placement="center"
            onSubmit={(event) => {
              event.preventDefault();
              setOpen(false);
            }}
          >
            <TextField id="workspace-name" label="Name" value={name} onChange={(e) => setName(e.target.value)} />
            <DialogFooter>
              <Button type="submit">Save name</Button>
            </DialogFooter>
          </Dialog>
        </form>
      </Panel>
    </div>
  );
}

const outerSubmit = fn();

/**
 * Opened from inside a form: the dialog stands outside it in the document,
 * its submit never reaches that form, and it keeps the density of the region
 * it was opened from.
 */
export const OpenedFromAForm: Story = {
  render: () => <InsideAForm onOuter={outerSubmit} />,
  play: async ({ canvasElement }) => {
    outerSubmit.mockClear();
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Rename" }));
    const dialog = await body.findByRole("dialog", { name: "Rename the workspace" });
    await expect(dialog.parentElement?.closest("form")).toBeNull();
    await expect(dialog).toHaveAttribute("data-density", "compact");
    await userEvent.type(within(dialog).getByRole("textbox", { name: "Name" }), "Field Research{Enter}");
    await waitFor(() => expect(body.queryByRole("dialog")).toBeNull());
    await expect(outerSubmit).not.toHaveBeenCalled();
  },
};

/** A body of text alone that is longer than the dialog takes a tab stop, so the keyboard scrolls it. */
export const LongTextOnly: Story = {
  args: { open: true, placement: "center", size: "sm", title: "What changed", lede: undefined, eyebrow: undefined },
  render: (args) => (
    <Dialog {...args}>
      {Array.from({ length: 24 }, (_, i) => (
        <p key={i}>Reading {i + 1}: the gauge at North weir was checked and its value recorded.</p>
      ))}
      <DialogFooter>
        <Button>Done</Button>
      </DialogFooter>
    </Dialog>
  ),
  play: async ({ canvasElement }) => {
    const dialog = within(canvasElement.ownerDocument.body).getByRole("dialog", { name: "What changed" });
    const text = await within(dialog).findByRole("group", { name: "What changed" });
    await expect(text.scrollHeight).toBeGreaterThan(text.clientHeight);
    await expect(text).toHaveAttribute("tabindex", "0");
    await waitFor(() => expect(getComputedStyle(dialog).opacity).toBe("1"));
  },
};

/** Opened from an end-aligned cell, the dialog still reads from the start. */
export const OpenedFromACell: Story = {
  args: { title: "Replace “Ticket sync”", lede: undefined, eyebrow: undefined },
  render: (args) => <FromACell {...args} />,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Replace" }));
    const dialog = await within(canvasElement.ownerDocument.body).findByRole("dialog", {
      name: "Replace “Ticket sync”",
    });
    await expect(getComputedStyle(within(dialog).getByText(/new key/)).textAlign).toBe("start");
  },
};
