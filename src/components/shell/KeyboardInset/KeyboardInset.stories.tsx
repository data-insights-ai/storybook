import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState, type ReactNode } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { Button } from "../../actions/Button";
import { Toolbar, ToolbarEnd, ToolbarStatus } from "../../actions/Toolbar";
import { Dialog, DialogFooter } from "../../overlays/Dialog";
import { Page } from "../../layout/page/Page";
import { Panel } from "../../layout/page/Panel";
import { Stack } from "../../layout/arrange/Stack";
import { TextArea } from "../../forms/text/TextArea";
import { TextField } from "../../forms/text/TextField";
import { AppShellContent } from "../AppShellContent";
import { useKeyboardInset } from "./index";

/** The keyboard's height in these stories, about a phone's. */
const keyboard = 300;

/**
 * A visual viewport that a keyboard shortens on request, in place of the
 * browser's, which a test cannot open a keyboard in. A Home Screen app on iOS
 * shrinks the window's `innerHeight` with it.
 */
class SimulatedViewport extends EventTarget {
  width = window.innerWidth;
  height = window.innerHeight;
  offsetTop = 0;
  offsetLeft = 0;
  pageTop = 0;
  pageLeft = 0;
  scale = 1;
  onresize = null;
  onscroll = null;
  onscrollend = null;
}

let simulated: SimulatedViewport | undefined;
/** The window's height before the keyboard, which a story's checks measure against. */
let screenHeight = window.innerHeight;

/** The window's own properties the stories replace, put back after each. */
const replaced = ["visualViewport", "innerHeight", "matchMedia"] as const;

function simulate() {
  const saved = replaced.map((name) => [name, Object.getOwnPropertyDescriptor(window, name)] as const);
  simulated = new SimulatedViewport();
  screenHeight = window.innerHeight;
  Object.defineProperty(window, "visualViewport", { configurable: true, get: () => simulated });
  return () => {
    for (const [name, descriptor] of saved)
      if (descriptor) Object.defineProperty(window, name, descriptor);
      else delete (window as unknown as Record<string, unknown>)[name];
    simulated = undefined;
  };
}

/** The keyboard comes in: the visible part shortens by its height, and in a Home Screen app the window with it. */
function openKeyboard({ standalone = false } = {}) {
  if (!simulated) return;
  simulated.height = screenHeight - keyboard;
  if (standalone) {
    const matchMedia = window.matchMedia.bind(window);
    Object.defineProperty(window, "innerHeight", { configurable: true, value: screenHeight - keyboard });
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: (query: string) =>
        query === "(display-mode: standalone)" || query === "(pointer: coarse)"
          ? { ...matchMedia(query), matches: true }
          : matchMedia(query),
    });
  }
  simulated.dispatchEvent(new Event("resize"));
}

/** The keyboard drawn where the phone would draw it, over the page. */
function SimulatedKeyboard() {
  const { inset } = useKeyboardInset();
  if (inset === 0) return null;
  return (
    <div
      aria-hidden
      style={{
        position: "fixed",
        insetInline: 0,
        bottom: 0,
        height: inset,
        zIndex: 100,
        background: "var(--di-bg-strip)",
        borderTop: "1px solid var(--di-border)",
      }}
    />
  );
}

function OnAPhone({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <SimulatedKeyboard />
    </>
  );
}

const meta = {
  title: "Shell/KeyboardInset",
  tags: ["layer:block", "autodocs", "pinned-viewport"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: [
          "**Purpose:** `useKeyboardInset()` follows an on-screen keyboard and returns `{ open, inset, top, height }`; on the root it keeps `--di-keyboard-inset`, `--di-visible-top`, `--di-visible-height` and `data-keyboard` while one is in.",
          '**When to use:** once in a product\'s shell, for its own bottom bars (a composer), which pad their bottom by `--di-keyboard-inset`. `Dialog` and `Toolbar sticky="bottom"` use it themselves.',
          "**When the keyboard is in:** while a field that takes typing is focused (a textarea, a text-like input, contenteditable) and the visual viewport is shorter than the tallest it was at this width by more than 150px. Turning the phone measures anew from the visual viewport; only a turn while typing in a browser tab starts from the window's height, which a tab keeps whole under the keyboard, so a keyboard kept through the turn still counts, and a desktop window made shorter while typing does not. In a Home Screen app the window's height is no measure: iOS shrinks `innerHeight` with the keyboard, and iOS 26 can leave the visual viewport short and moved down after the keyboard went (WebKit bug 297779), which the focus rules out. A pinch-zoomed page has no keyboard.",
          "**Inset:** that tallest height less the visual viewport's top and height, never less than 0. `--di-visible-top` and `--di-visible-height` are exactly the visual viewport's `offsetTop` and `height`, keyboard or not.",
        ].join("\n\n"),
      },
    },
  },
  globals: { viewport: { value: "phone", isRotated: false } },
  beforeEach: simulate,
} satisfies Meta;

export default meta;
type Story = StoryObj;

function EditSheet() {
  const [open, setOpen] = useState(false);
  return (
    <OnAPhone>
      <Page>
        <Button onClick={() => setOpen(true)}>Edit source</Button>
      </Page>
      <Dialog open={open} onClose={() => setOpen(false)} title="Edit source" closeLabel="Close">
        <Stack variant="form">
          <TextField id="kb-name" label="Name" defaultValue="North hub" />
          <TextField id="kb-host" label="Host" defaultValue="registry.example.org" />
          <TextArea id="kb-note" label="Note" />
        </Stack>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={() => setOpen(false)}>Save source</Button>
        </DialogFooter>
      </Dialog>
    </OnAPhone>
  );
}

/**
 * A side dialog on a phone is the whole screen; with the keyboard in it is as tall as the part the reader sees,
 * its head on top and its footer above the keyboard, and the page under it does not move.
 */
export const SheetAboveTheKeyboard: Story = {
  name: "Sheet above the keyboard",
  render: () => <EditSheet />,
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Edit source" }));
    const dialog = await body.findByRole("dialog", { name: "Edit source" });
    await waitFor(() => expect(dialog.getBoundingClientRect().width).toBe(document.documentElement.clientWidth));
    await userEvent.click(within(dialog).getByLabelText("Note"));
    openKeyboard();
    const visible = window.innerHeight - keyboard;
    await waitFor(() => expect(Math.round(dialog.getBoundingClientRect().bottom)).toBe(visible));
    await expect(document.documentElement).toHaveAttribute("data-keyboard");
    const save = within(dialog).getByRole("button", { name: "Save source" });
    await expect(save.getBoundingClientRect().bottom).toBeLessThanOrEqual(visible);
    await expect(within(dialog).getByLabelText("Note").getBoundingClientRect().bottom).toBeLessThanOrEqual(visible);
  },
};

function SettingsForm() {
  return (
    <OnAPhone>
      <AppShellContent>
        <Page width="form">
          <Panel title="Retention">
            <Stack variant="form">
              <TextField id="kb-days" label="Days to keep" defaultValue="400" />
              <TextField id="kb-archive" label="Archive" defaultValue="cold-archive-01" />
              {["Reason", "Contact", "Region", "Owner", "Review"].map((label) => (
                <TextField key={label} id={`kb-${label}`} label={label} />
              ))}
            </Stack>
          </Panel>
          <Toolbar label="Unsaved changes" role="region" frame="bar" sticky="bottom">
            <ToolbarStatus>1 unsaved change</ToolbarStatus>
            <ToolbarEnd>
              <Button variant="secondary">Discard</Button>
              <Button>Save</Button>
            </ToolbarEnd>
          </Toolbar>
        </Page>
      </AppShellContent>
    </OnAPhone>
  );
}

/** The unsaved-changes bar stands on the keyboard, not under it, so Save stays in reach while a field is written. */
export const BarAboveTheKeyboard: Story = {
  name: "Bar above the keyboard",
  render: () => <SettingsForm />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByLabelText("Days to keep"));
    openKeyboard();
    const bar = canvas.getByRole("region", { name: "Unsaved changes" });
    const visible = window.innerHeight - keyboard;
    await waitFor(() => expect(Math.round(bar.getBoundingClientRect().bottom)).toBe(visible));
    await expect(canvas.getByRole("button", { name: "Save" }).getBoundingClientRect().bottom).toBeLessThanOrEqual(
      visible,
    );
  },
};

function Composer() {
  return (
    <OnAPhone>
      <Page>
        <Stack gap={16}>
          {Array.from({ length: 12 }, (_, at) => (
            <p key={at} style={{ margin: 0 }}>
              Entry {String(at + 1).padStart(2, "0")} was sealed at 09:{String(at + 10)}:04Z.
            </p>
          ))}
        </Stack>
      </Page>
      <form
        aria-label="Reply"
        style={{
          position: "fixed",
          insetInline: 0,
          bottom: "var(--di-keyboard-inset, 0px)",
        }}
      >
        <Toolbar label="Reply" frame="bar" fillFirst>
          <TextField id="kb-reply" label="Reply" placeholder="Write a reply" />
          <Button>Send</Button>
        </Toolbar>
      </form>
    </OnAPhone>
  );
}

/**
 * A bar of the product's own, such as a composer, pads its bottom by `--di-keyboard-inset`: it rides on the
 * keyboard, and the page behind it keeps its layout.
 */
export const ComposerOnTheKeyboard: Story = {
  name: "Composer on the keyboard",
  render: () => <Composer />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const page = canvasElement.querySelector<HTMLElement>(".di-page")!;
    const before = page.getBoundingClientRect().top;
    await userEvent.click(canvas.getByRole("textbox", { name: "Reply" }));
    openKeyboard();
    const form = canvas.getByRole("form", { name: "Reply" });
    const visible = window.innerHeight - keyboard;
    await waitFor(() => expect(Math.round(form.getBoundingClientRect().bottom)).toBe(visible));
    await expect(page.getBoundingClientRect().top).toBe(before);
  },
};

/**
 * In a Home Screen app on iOS the window's `innerHeight` shrinks with the keyboard too; the keyboard is still in
 * and the composer still rides on it, because the inset is measured from the tallest the visible part was.
 */
export const ComposerInAHomeScreenApp: Story = {
  name: "Composer in a Home Screen app",
  render: () => <Composer />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("textbox", { name: "Reply" }));
    openKeyboard({ standalone: true });
    const visible = screenHeight - keyboard;
    await waitFor(() => expect(document.documentElement).toHaveAttribute("data-keyboard"));
    await expect(document.documentElement.style.getPropertyValue("--di-keyboard-inset")).toBe(`${keyboard}px`);
    const form = canvas.getByRole("form", { name: "Reply" });
    await waitFor(() => expect(Math.round(form.getBoundingClientRect().bottom)).toBe(visible));
  },
};

function TallFormSheet() {
  const [open, setOpen] = useState(false);
  const fields = ["Name", "Host", "Port", "Region", "Owner", "Contact", "Review", "Reason"];
  return (
    <OnAPhone>
      <Page>
        <Button onClick={() => setOpen(true)}>Edit status</Button>
      </Page>
      <Dialog open={open} onClose={() => setOpen(false)} title="Edit status" closeLabel="Close">
        <form aria-label="Status" onSubmit={(event) => event.preventDefault()}>
          <Stack variant="form">
            {fields.map((label) => (
              <TextField key={label} id={`kb-tall-${label}`} label={label} />
            ))}
          </Stack>
        </form>
        <DialogFooter>
          <Button variant="secondary" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={() => setOpen(false)}>Save status</Button>
        </DialogFooter>
      </Dialog>
    </OnAPhone>
  );
}

/**
 * A form taller than the dialog's body once the keyboard is in: the field written into is scrolled into view
 * alone, above the dialog's footer, not the form's top with the field left under the footer. A form that fits its
 * frame is scrolled into view whole, with its buttons (Sheet above the keyboard).
 */
export const FieldInATallForm: Story = {
  name: "Field in a tall form",
  render: () => <TallFormSheet />,
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Edit status" }));
    const dialog = await body.findByRole("dialog", { name: "Edit status" });
    await waitFor(() => expect(dialog.getBoundingClientRect().width).toBe(document.documentElement.clientWidth));
    const field = within(dialog).getByLabelText("Contact");
    await userEvent.click(field);
    openKeyboard();
    const visible = window.innerHeight - keyboard;
    await waitFor(() => expect(Math.round(dialog.getBoundingClientRect().bottom)).toBe(visible));
    const footer = within(dialog).getByRole("button", { name: "Save status" }).getBoundingClientRect();
    await waitFor(() => expect(field.getBoundingClientRect().bottom).toBeLessThanOrEqual(footer.top));
    await expect(field.getBoundingClientRect().top).toBeGreaterThanOrEqual(dialog.getBoundingClientRect().top);
  },
};
