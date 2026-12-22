import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { LoginScreen } from "./Login";

/* The sign-in page is the whole window: no product frame around it. */
const meta = {
  title: "Patterns/Login",
  tags: ["layer:screen"],
  component: LoginScreen,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof LoginScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SignIn: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByLabelText("Password")).toHaveValue("");
    await expect(canvas.getByRole("link", { name: "Forgot password?" })).toBeVisible();
  },
};
