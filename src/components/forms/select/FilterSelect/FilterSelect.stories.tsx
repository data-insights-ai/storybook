import type { Meta, StoryObj } from "@storybook/react-vite";
import { onPanel } from "../../../../../.storybook/onPanel";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { FilterSelect } from "./FilterSelect";

const roles = [
  { value: "owner", label: "Owner" },
  { value: "admin", label: "Administrator" },
  { value: "member", label: "Member" },
] as const;

const meta = {
  title: "Forms/Select/FilterSelect",
  component: FilterSelect,
  tags: ["layer:block", "autodocs"],
  decorators: [onPanel("Members")],
  args: {
    id: "role",
    label: "Role",
    all: "All roles",
    value: "",
    options: roles,
    onChange: () => undefined,
    place: "bar",
    kind: "filter",
  },
} satisfies Meta<typeof FilterSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

/** In the bar: a button that names the filter, and once set its choice ("Role: Administrator"), and opens a menu of checkmarked choices. */
export const Default: Story = {
  render: function Render(args) {
    const [value, setValue] = useState<string>(args.value);
    return <FilterSelect {...args} value={value} onChange={setValue} />;
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole("button", { name: "Role" });
    await expect(button).toHaveAttribute("aria-haspopup", "menu");
    await expect(button).toHaveTextContent(/^Role$/);
    await userEvent.click(button);
    const menu = within(await canvas.findByRole("menu", { name: "Role" }));
    await userEvent.click(menu.getByRole("menuitemradio", { name: "Administrator" }));
    await expect(canvas.getByRole("button", { name: "Role: Administrator" })).toHaveClass("is-set");
    await expect(canvas.getByRole("button", { name: "Role: Administrator" })).toHaveTextContent("Role: Administrator");
  },
};

/** Set to anything but everything: the selection look, inside its 2px edge. */
export const Set: Story = {
  args: { value: "admin" },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("button", { name: "Role: Administrator" })).toHaveClass("is-set");
  },
};

/** The sort order: its own icon, no "all" choice, never set. */
export const Sort: Story = {
  args: {
    id: "sort",
    label: "Sort by",
    all: undefined,
    kind: "sort",
    value: "newest",
    options: [
      { value: "newest", label: "Newest" },
      { value: "name", label: "Name" },
    ],
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("button", { name: "Sort by: Newest" })).not.toHaveClass("is-set");
  },
};

/** In the filter sheet: the same choices as a labelled list of radios, under their own id. */
export const InTheSheet: Story = {
  args: { place: "sheet", value: "admin" },
  play: async ({ canvasElement }) => {
    const group = within(within(canvasElement).getByRole("group", { name: "Role" }));
    await expect(group.getByRole("radio", { name: "Administrator" })).toBeChecked();
    await expect(canvasElement.querySelector('input[name="role-sheet"]')).not.toBeNull();
  },
};
