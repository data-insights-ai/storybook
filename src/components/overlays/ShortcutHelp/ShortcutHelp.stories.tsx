import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { TextField } from "../../forms/text/TextField";
import { Button } from "../../actions/Button";
import { FilterBar, FilterBarEnd, FilterBarItem } from "../../actions/FilterBar";
import { Page } from "../../layout/page/Page";
import { PageHeader, PageHeaderTitle } from "../../layout/page/PageHeader";
import { Panel } from "../../layout/page/Panel";
import { SearchField } from "../../forms/text/SearchField";
import { DataTable, TableBody, TableCell, TableColumn, TableHead, TableRow } from "../../tables/DataTable";
import { TextLink } from "../../text/TextLink";
import { ShortcutHelp } from "./ShortcutHelp";

const meta = {
  title: "Overlays/ShortcutHelp",
  tags: ["layer:pattern", "autodocs"],
  component: ShortcutHelp,
  args: {
    title: "Keyboard shortcuts",
    closeLabel: "Close",
    labels: {
      search: "Search",
      create: "Create",
      edit: "Edit",
      help: "Show the shortcuts",
      close: "Close a dialog",
      rows: "Move between rows",
      open: "Open the row",
    },
    appKeys: [
      { keys: ["⌘K", "Ctrl+K"], what: "Search everything" },
      { keys: ["⌘B", "Ctrl+B"], what: "Toggle navigation" },
    ],
  },
} satisfies Meta<typeof ShortcutHelp>;

export default meta;
type Story = StoryObj<typeof meta>;

/** `/` focuses the search, `n` presses the marked button, `?` lists both. */
export const OnAPage: Story = {
  render: (args) => (
    <Page width="full">
      <PageHeader>
        <PageHeaderTitle>Sources</PageHeaderTitle>
      </PageHeader>
      <FilterBar label="Filter sources" filtersLabel="Filters" countUnit="set" closeLabel="Close" doneLabel="Done">
        <FilterBarItem name="search" keep grow>
          {() => <SearchField id="sc-search" label="Search sources" placeholder="Search sources" />}
        </FilterBarItem>
        <FilterBarEnd>
          <Button shortcut="n">New source</Button>
        </FilterBarEnd>
      </FilterBar>
      <Panel padded={false}>
        <DataTable caption="Sources">
          <TableHead>
            <TableColumn>Source</TableColumn>
          </TableHead>
          <TableBody>
            <TableRow>
              <TableCell>
                <TextLink href="#nvd">NVD</TextLink>
              </TableCell>
            </TableRow>
          </TableBody>
        </DataTable>
      </Panel>
      <ShortcutHelp {...args} />
    </Page>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.keyboard("/");
    await expect(canvas.getByLabelText("Search sources")).toHaveFocus();
    (document.activeElement as HTMLElement).blur();
    await userEvent.keyboard("?");
    const dialog = await within(document.body).findByRole("dialog");
    await expect(within(dialog).getByText("New source")).toBeInTheDocument();
    await expect(within(dialog).getByText("Search everything")).toBeInTheDocument();
    await expect(within(dialog).getByText("Search sources")).toBeInTheDocument();
    await expect(within(dialog).queryByText("Search")).toBeNull();
    await expect(within(dialog).getByText("Move between rows")).toBeInTheDocument();
    await expect(within(dialog).getByText("Open the row")).toBeInTheDocument();
    const edges = new Set(
      Array.from(dialog.querySelectorAll("dd")).map((dd) => Math.round(dd.getBoundingClientRect().left)),
    );
    await expect(edges.size).toBe(1);
    await userEvent.keyboard("{Escape}");
  },
};

/** The product's own key opens it too, Ctrl+/ from a text field as well: it holds `open`; "?" still asks through `onOpenChange`. */
export const OnAKeyOfTheProduct: Story = {
  name: "On a key of the product",
  render: function Render(args) {
    const [open, setOpen] = useState(false);
    useEffect(() => {
      const key = (event: KeyboardEvent) => {
        if (event.key !== "/" || !(event.ctrlKey || event.metaKey)) return;
        event.preventDefault();
        setOpen(true);
      };
      window.addEventListener("keydown", key);
      return () => window.removeEventListener("keydown", key);
    }, []);
    return (
      <Page width="form">
        <Panel title="Message">
          <TextField id="sc-message" label="Message" placeholder="Write a message" />
        </Panel>
        <ShortcutHelp {...args} open={open} onOpenChange={setOpen} />
      </Page>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByLabelText("Message"));
    await userEvent.keyboard("{Control>}/{/Control}");
    const dialog = await within(document.body).findByRole("dialog", { name: "Keyboard shortcuts" });
    await expect(within(dialog).getByText("Search everything")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(within(document.body).queryByRole("dialog")).toBeNull());
  },
};
