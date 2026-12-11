import type { Meta, StoryObj } from "@storybook/react-vite";
import { Boxes, CheckCircle2, Server } from "lucide-react";
import { expect, within } from "storybook/test";
import { Icon } from "../../text/Icon";
import { IconTile } from "./IconTile";

const meta = {
  title: "Records/IconTile",
  component: IconTile,
  tags: ["layer:primitive", "autodocs"],
  args: {
    variant: "neutral",
    size: "md",
    children: null,
  },
  argTypes: {
    variant: { control: "radio", options: ["neutral", "inverse", "ok"] },
    size: { control: "radio", options: ["md", "lg"] },
    children: { control: false },
  },
} satisfies Meta<typeof IconTile>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Neutral: Story = {
  render: (args) => (
    <IconTile {...args}>
      <Icon size={16} label="Sources">
        <Boxes aria-hidden />
      </Icon>
    </IconTile>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("img", { name: "Sources" })).toBeVisible();
  },
};

/** Navy fill, for the one tile a view is actually about. */
export const Inverse: Story = {
  args: { variant: "inverse" },
  render: (args) => (
    <IconTile {...args}>
      <Icon size={16} label="Registry">
        <Server aria-hidden />
      </Icon>
    </IconTile>
  ),
};

export const Ok: Story = {
  args: { variant: "ok" },
  render: (args) => (
    <IconTile {...args}>
      <Icon size={16} label="Verified">
        <CheckCircle2 aria-hidden />
      </Icon>
    </IconTile>
  ),
};

export const AllTones: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div style={{ display: "flex", gap: 10 }}>
      <IconTile variant="neutral">
        <Icon size={16} label="Sources">
          <Boxes aria-hidden />
        </Icon>
      </IconTile>
      <IconTile variant="inverse">
        <Icon size={16} label="Registry">
          <Server aria-hidden />
        </Icon>
      </IconTile>
      <IconTile variant="ok">
        <Icon size={16} label="Verified">
          <CheckCircle2 aria-hidden />
        </Icon>
      </IconTile>
    </div>
  ),
};

/** `size="lg"`: the side of a thumbnail (`--di-tile-lg`), for a file without a preview in a column of images. */
export const Large: Story = {
  args: { size: "lg" },
  render: (args) => (
    <IconTile {...args}>
      <Icon size={24} label="Manifest">
        <Boxes aria-hidden />
      </Icon>
    </IconTile>
  ),
  play: async ({ canvasElement }) => {
    const tile = canvasElement.querySelector<HTMLElement>(".di-tile")!;
    const side = getComputedStyle(document.documentElement).getPropertyValue("--di-tile-lg");
    const probe = document.createElement("div");
    probe.style.width = side;
    document.body.append(probe);
    const want = probe.getBoundingClientRect().width;
    probe.remove();
    await expect(tile.getBoundingClientRect().width).toBeCloseTo(want, 0);
    await expect(tile.getBoundingClientRect().height).toBeCloseTo(want, 0);
  },
};
