import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { Button } from "../../../actions/Button";
import { DetailSection, DetailSectionActions, DetailSectionForm } from "./DetailSection";
import { Page } from "../Page";
import { Panel } from "../Panel";
import { PageHeader, PageHeaderTitle } from "../PageHeader";
import { Fact, FactList } from "../../../records/FactList";
import { Select } from "../../../forms/select/Select";
import { TextField } from "../../../forms/text/TextField";

const meta = {
  title: "Layout/Page/DetailSection",
  component: DetailSection,
  tags: ["layer:block", "autodocs"],
  args: {
    title: "General",
    lede: "The name members and partners see.",
    editLabel: "Edit",
    editing: false,
    children: null,
  },
  argTypes: { children: { control: false } },
} satisfies Meta<typeof DetailSection>;

export default meta;
type Story = StoryObj<typeof meta>;

function Editable(args: { title: string; lede?: string; editLabel?: string }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("Northwind Survey");
  const [draft, setDraft] = useState(name);
  return (
    <DetailSection {...args} editing={editing} onEdit={() => (setDraft(name), setEditing(true))}>
      <FactList layout="columns">
        <Fact label="Name">{name}</Fact>
        <Fact label="Kind">Customer</Fact>
      </FactList>
      <DetailSectionForm
        saveLabel="Save"
        cancelLabel="Cancel"
        onCancel={() => setEditing(false)}
        onSubmit={() => (setName(draft), setEditing(false))}
      >
        <TextField id="org-name" label="Name" value={draft} onChange={(e) => setDraft(e.target.value)} />
        <Select id="org-kind" label="Kind" mono={false} defaultValue="customer">
          <option value="customer">Customer</option>
          <option value="partner">Partner</option>
        </Select>
      </DetailSectionForm>
    </DetailSection>
  );
}

/** Reads by default; Edit switches this section into its form, Save or Cancel switches back. */
export const ReadThenEdit: Story = {
  render: (args) => <Editable {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Edit" }));
    const field = canvas.getByLabelText("Name");
    await waitFor(() => expect(field).toHaveFocus());
    await userEvent.clear(field);
    await userEvent.type(field, "Northwind Research");
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(canvas.getByText("Northwind Research")).toBeVisible();
    await waitFor(() => expect(canvas.getByRole("button", { name: "Edit" })).toHaveFocus());
  },
};

/** On a phone the lede runs the whole width under the title and Edit, not a few words a line beside the button. */
export const Narrow: Story = {
  args: { title: "Operations", lede: "The time zone that reports, schedules and business hours run in." },
  render: (args) => (
    <div style={{ maxWidth: 358 }}>
      <Editable {...args} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const title = canvas.getByRole("heading", { name: "Operations" }).getBoundingClientRect();
    const edit = canvas.getByRole("button", { name: "Edit" }).getBoundingClientRect();
    const lede = canvas.getByText(/^The time zone/).getBoundingClientRect();
    await expect(edit.left).toBeGreaterThan(title.left);
    await expect(Math.abs(edit.top + edit.height / 2 - (title.top + title.height / 2))).toBeLessThan(2);
    await expect(lede.top).toBeGreaterThanOrEqual(edit.bottom);
    await expect(lede.right).toBeGreaterThan(edit.left);
  },
};

/** On a phone a section's one action other than Edit, such as one that opens a side `Dialog`, takes the lede under it too. */
export const NarrowWithAction: Story = {
  args: {
    title: "Notification e-mail",
    lede: "Subject and text of the notification e-mails for each kind of event and language.",
    editLabel: "",
  },
  render: (args) => (
    <div style={{ maxWidth: 358 }}>
      <DetailSection {...args}>
        <DetailSectionActions>
          <Button variant="secondary" size="sm">
            Edit texts
          </Button>
        </DetailSectionActions>
        <p>Every kind of event uses the built-in text.</p>
      </DetailSection>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const action = canvas.getByRole("button", { name: "Edit texts" }).getBoundingClientRect();
    const lede = canvas.getByText(/^Subject and text/).getBoundingClientRect();
    await expect(lede.top).toBeGreaterThanOrEqual(action.bottom);
    await expect(lede.right).toBeGreaterThan(action.left);
  },
};

/** A section that only reads, with its own action beside the title. */
export const WithActions: Story = {
  args: { title: "Domains", lede: "Addresses at these domains sign in through this connection.", editLabel: "" },
  render: (args) => (
    <DetailSection {...args}>
      <DetailSectionActions>
        <Button variant="secondary" size="sm">
          Add domain
        </Button>
      </DetailSectionActions>
      <FactList layout="columns">
        <Fact label="Verified">northwind.example</Fact>
      </FactList>
    </DetailSection>
  ),
};

/** In a side `Dialog` or under a section's own h2, the title is one level lower. */
export const UnderAHeading: Story = {
  args: { title: "Limits", lede: "", editLabel: "", heading: 3 },
  render: (args) => (
    <Page>
      <PageHeader level={2}>
        <PageHeaderTitle>Provider key</PageHeaderTitle>
      </PageHeader>
      <DetailSection {...args}>
        <FactList layout="stacked">
          <Fact label="Monthly limit">no limit</Fact>
        </FactList>
      </DetailSection>
    </Page>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "Limits", level: 3 })).toBeVisible();
    await expect(canvas.getByRole("region", { name: "Limits" })).toBeVisible();
  },
};

/** In a panel the section is a part of the panel: no tone of its own, its title on the panel's edge. */
export const InAPanel: Story = {
  args: { title: "App", lede: "", editLabel: "Change", heading: 3 },
  render: (args) => (
    <Panel title="Connection" heading={2}>
      <DetailSection {...args}>
        <FactList layout="stacked">
          <Fact label="Client ID">1234-example.apps.example.com</Fact>
          <Fact label="Topic">projects/example/topics/events</Fact>
        </FactList>
      </DetailSection>
    </Panel>
  ),
  play: async ({ canvasElement }) => {
    // A product may load primitives.css after this component's CSS; the
    // surface-in-a-surface rule then comes last, and the section must still win.
    const later = document.createElement("style");
    later.textContent =
      "@layer components { .di-surface .di-surface:not(.di-surface-hero) { --di-surface-bg: rgb(255, 0, 0); --di-surface-shadow: 0 0 1px red; } }";
    document.head.append(later);
    const section = within(canvasElement).getByRole("region", { name: "App" });
    // Read before the rule goes: a computed style is live.
    const { backgroundColor, boxShadow } = getComputedStyle(section);
    later.remove();
    // A tone without an inset puts the facts on the tone's edge.
    await expect(backgroundColor).toBe("rgba(0, 0, 0, 0)");
    await expect(boxShadow).toBe("none");
  },
};
