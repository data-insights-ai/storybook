import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { FileCheckCorner, LinkHorizontal, Radio, Stamp } from "lucide-react";
import { expect, fn, userEvent, within } from "storybook/test";
import { Loading } from "../../feedback/Loading";
import { TextField } from "../../forms/text/TextField";
import { Page } from "../../layout/page/Page";
import { Panel } from "../../layout/page/Panel";
import { Stack } from "../../layout/arrange/Stack";
import { SealValue } from "../../status/SealValue";
import { StatusPill } from "../../status/StatusPill";
import { Step, StepFooter, StepIcon, Steps, type StepState } from "./Steps";

/**
 * The steps of one bounded process, in order. `progress` says where a reader
 * is in a flow, `list` is instructions they carry out, `cards` explains how
 * a process runs. Places to go are a `Sidebar` or a `TabNav`; pages of one
 * list are `Pagination`; items whose order means nothing get no number.
 */
const meta = {
  title: "Navigation/Steps",
  component: Steps,
  tags: ["layer:block", "autodocs"],
  args: {
    label: "Source registration",
    variant: "progress",
    layout: "spread",
    stateLabels: { done: "Done", current: "Current step", upcoming: "Not started" },
    children: null,
  },
  argTypes: {
    label: { control: "text" },
    variant: { control: "inline-radio", options: ["progress", "list", "cards"] },
    layout: { control: "inline-radio", options: ["spread", "inline"] },
    tone: { control: "inline-radio", options: ["tonal", "ruled"] },
    stateLabels: { control: false },
    children: { control: false },
  },
} satisfies Meta<typeof Steps>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A registration's progress stands on the page, over the step it heads. */
const onAPage: Decorator = (Story) => (
  <Page width="full">
    <Story />
  </Page>
);

const registration = ["Connect", "Verify", "Seal", "Publish"];

function progress(current: number, titles = registration) {
  return titles.map((title, i) => {
    const state: StepState = i < current ? "done" : i === current ? "current" : "upcoming";
    return <Step key={title} state={state} title={title} />;
  });
}

/** WCAG contrast of two computed rgb() colours. */
function contrast(a: string, b: string) {
  const lum = (colour: string) => {
    const [r, g, bl] = (colour.match(/[\d.]+/g) ?? []).map(Number).map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * The state reads without colour: a check where a step is done, a number
 * where it is not, a filled bullet and a heavier name for the current step,
 * and every bullet the same size whatever it holds.
 */
async function statesWithoutColour(canvasElement: HTMLElement) {
  const bullets = Array.from(canvasElement.querySelectorAll<HTMLElement>(".di-step-bullet"));
  for (const [i, bullet] of bullets.entries()) {
    const done = bullet.classList.contains("is-done");
    await expect(bullet.querySelector("svg") !== null).toBe(done);
    if (done) {
      const check = getComputedStyle(bullet.querySelector("svg")!).color;
      await expect(contrast(check, getComputedStyle(bullet).backgroundColor)).toBeGreaterThanOrEqual(3);
    }
    await expect(bullet.textContent).toBe(done ? "" : String(i + 1));
    const box = bullet.getBoundingClientRect();
    const first = bullets[0].getBoundingClientRect();
    await expect([box.width, box.height]).toEqual([first.width, first.width]);
  }
  const current = canvasElement.querySelector<HTMLElement>(".di-step-bullet.is-current");
  const upcoming = canvasElement.querySelector<HTMLElement>(".di-step-bullet.is-upcoming");
  if (current && upcoming) {
    await expect(getComputedStyle(current).backgroundColor).not.toBe(getComputedStyle(upcoming).backgroundColor);
    await expect(getComputedStyle(upcoming).borderColor).not.toBe(getComputedStyle(upcoming).backgroundColor);
    const weight = (selector: string) => Number(getComputedStyle(canvasElement.querySelector(selector)!).fontWeight);
    await expect(weight(".di-step-label.is-current")).toBeGreaterThan(weight(".di-step-label.is-upcoming"));
  }
}

/** Over the step it heads: where the reader is in a registration, with the current step's form under it. */
export const InAFlow: Story = {
  decorators: [onAPage],
  render: (args) => (
    <Stack gap={24}>
      <Steps {...args}>{progress(1)}</Steps>
      <Panel title="Verify">
        <TextField id="steps-fingerprint" label="Manifest fingerprint" mono placeholder="sha256:…" />
      </Panel>
    </Stack>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const list = canvas.getByRole("list", { name: "Source registration" });
    await expect(list.tagName).toBe("OL");
    await expect(within(list).getAllByRole("listitem")[1]).toHaveAttribute("aria-current", "step");
    await expect(canvas.getByText("Current step")).toBeInTheDocument();
    await statesWithoutColour(canvasElement);
  },
};

/**
 * A set-up guide: instructions the reader carries out in order, each step on
 * its own tonal ground with what it needs inside, never a box in it.
 */
export const SetUpGuide: Story = {
  args: { variant: "list", tone: "tonal", label: "Connect the event hub" },
  render: (args) => (
    <Panel title="Event hub" heading={2}>
      <Steps {...args}>
        <Step title="Create an app registration in the tenant that holds the logs." />
        <Step title="Grant it read access to the event hub namespace.">
          <TextField
            id="steps-namespace"
            label="Event hub namespace"
            mono
            placeholder="logs-prod.servicebus.windows.net"
          />
        </Step>
        <Step title="Paste its client secret here; it is stored encrypted and never shown again." />
      </Steps>
    </Panel>
  ),
  play: async ({ canvasElement }) => {
    const rows = canvasElement.querySelectorAll<HTMLElement>(".di-step-row");
    await expect(rows).toHaveLength(3);
    await expect(rows[2].querySelector(".di-ordinal")?.textContent).toBe("03");
    await expect(rows[0].querySelector(".di-ordinal")).toHaveAttribute("aria-hidden", "true");
  },
};

/** Rows inside a surface: a playbook's steps, ruled, with no box of their own. */
export const InAPanel: Story = {
  args: { variant: "list", tone: "ruled", label: "What the playbook asks for" },
  render: (args) => (
    <Panel title="What the playbook asks for">
      <Steps {...args}>
        <Step title="Isolate the file server" />
        <Step title="Reset the service account's credentials" state="current" />
        <Step title="Revoke its sessions and tokens" />
      </Steps>
    </Panel>
  ),
  play: async ({ canvasElement }) => {
    const rows = canvasElement.querySelectorAll(".di-step-row");
    await expect(rows).toHaveLength(3);
    await expect(getComputedStyle(rows[1]).borderTopStyle).toBe("solid");
    await expect(getComputedStyle(rows[0]).backgroundColor).toBe("rgba(0, 0, 0, 0)");
  },
};

/**
 * How a process runs, on an overview: each stage a card, the one that runs
 * now on navy, its closing line a slot that can hold a `Loading` or a sealed
 * value.
 */
export const Pipeline: Story = {
  args: { variant: "cards", label: "Pipeline" },
  render: (args) => (
    <section aria-labelledby="steps-pipeline">
      {/* Cards sit under a section title on a screen; the story supplies it so the heading order stays valid. */}
      <h2 id="steps-pipeline" className="di-sr">
        Pipeline
      </h2>
      <Steps {...args}>
        <Step state="done" title="Connect">
          A source is named, reached and checked for a manifest.
          <StepIcon>
            <LinkHorizontal aria-hidden />
          </StepIcon>
          <StepFooter>≈ 30 seconds</StepFooter>
        </Step>
        <Step state="done" title="Ingest">
          Entries land in the register, unsealed and not yet citable.
          <StepIcon>
            <Radio aria-hidden />
          </StepIcon>
          <StepFooter>
            <SealValue stateLabel="Sealed">a4f9c21e</SealValue>
          </StepFooter>
        </Step>
        <Step state="current" title="Seal">
          Every entry gets a hash and a timestamp.
          <StepIcon>
            <Stamp aria-hidden />
          </StepIcon>
          <StepFooter>
            <Loading shape="inline" label="Sealing" delay={0} />
          </StepFooter>
        </Step>
        <Step state="upcoming" title="Publish">
          The sealed extract can be cited and verified offline.
          <StepIcon>
            <FileCheckCorner aria-hidden />
          </StepIcon>
          <StepFooter>on request</StepFooter>
        </Step>
      </Steps>
    </section>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole("heading", { level: 3 })).toHaveLength(4);
    const cards = canvasElement.querySelectorAll<HTMLElement>(".di-step-card");
    await expect(cards[2]).toHaveAttribute("aria-current", "step");
    await expect(getComputedStyle(cards[2]).backgroundColor).not.toBe(getComputedStyle(cards[1]).backgroundColor);
  },
};

/**
 * A stage that falls behind takes `tone="warn"`: an amber edge and its
 * words in the footer, never the navy of the step that runs now.
 */
export const ALaggingStage: Story = {
  args: { variant: "cards", label: "Pipeline" },
  render: (args) => (
    <section aria-labelledby="steps-lagging">
      <h2 id="steps-lagging" className="di-sr">
        Pipeline
      </h2>
      <Steps {...args}>
        <Step title="Collect">Sensors forward their records.</Step>
        <Step title="Process" tone="warn">
          Records are parsed and enriched.
          <StepFooter>
            <StatusPill tone="warn">41 min behind</StatusPill>
          </StepFooter>
        </Step>
        <Step title="Store">Results land in the ledger.</Step>
      </Steps>
    </section>
  ),
  play: async ({ canvasElement }) => {
    const cards = Array.from(canvasElement.querySelectorAll<HTMLElement>(".di-step-card"));
    const lagging = cards[1];
    await expect(lagging).not.toHaveAttribute("aria-current");
    await expect(getComputedStyle(lagging).backgroundColor).toBe(getComputedStyle(cards[0]).backgroundColor);
    await expect(getComputedStyle(lagging).boxShadow).toContain("inset");
    await expect(getComputedStyle(lagging).boxShadow).not.toBe(getComputedStyle(cards[0]).boxShadow);
    await expect(within(lagging).getByText("41 min behind")).toBeVisible();
  },
};

export const FirstStep: Story = {
  decorators: [onAPage],
  render: (args) => <Steps {...args}>{progress(0)}</Steps>,
  play: async ({ canvasElement }) => statesWithoutColour(canvasElement),
};

export const LastStep: Story = {
  decorators: [onAPage],
  render: (args) => <Steps {...args}>{progress(3)}</Steps>,
  play: async ({ canvasElement }) => statesWithoutColour(canvasElement),
};

export const Complete: Story = {
  decorators: [onAPage],
  render: (args) => <Steps {...args}>{progress(4)}</Steps>,
  play: async ({ canvasElement }) => {
    await statesWithoutColour(canvasElement);
    // Every step done: the line under a narrow track names the last.
    await expect(canvasElement.querySelector(".di-steps-now")?.textContent).toBe("4/4Publish");
  },
};

/**
 * Where a process stopped: the failed step is a cross on the critical
 * status ground, not the current fill, its title says what failed, and it
 * is read as failed; the steps after it never began.
 */
export const Failed: Story = {
  decorators: [onAPage],
  args: {
    label: "Draft progress",
    stateLabels: { done: "Done", current: "Current step", upcoming: "Not started", failed: "Failed" },
  },
  render: (args) => (
    <Steps {...args}>
      <Step state="done" title="Queued" />
      <Step state="done" title="Writing" />
      <Step state="failed" title="Failed while checking sources" />
      <Step state="upcoming" title="Ready" />
    </Steps>
  ),
  play: async ({ canvasElement }) => {
    const failed = canvasElement.querySelector<HTMLElement>(".di-step-bullet.is-failed")!;
    await expect(failed.querySelector("svg")).not.toBeNull();
    await expect(failed.textContent).toBe("");
    await expect(canvasElement.querySelector("[aria-current]")).toBeNull();
    await expect(getComputedStyle(failed).backgroundColor).not.toBe(
      getComputedStyle(canvasElement.querySelector(".di-step-bullet.is-done")!).backgroundColor,
    );
    await expect(within(canvasElement).getByText("Failed", { selector: ".di-sr" })).toBeTruthy();
    await expect(canvasElement.querySelector(".di-steps-now")?.textContent).toBe("3/4Failed while checking sources");
  },
};

/** A completed step is a button that returns to it. */
export const Returnable: Story = {
  decorators: [onAPage],
  args: { onStep: fn() },
  render: (args) => <Steps {...args}>{progress(2)}</Steps>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const buttons = canvas.getAllByRole("button");
    await expect(buttons).toHaveLength(2);
    await userEvent.click(buttons[0]);
    await expect(args.onStep).toHaveBeenCalledWith(0);
  },
};

/** The connector stops at the circle's edge: no line crosses a number, in any state or width. */
export const ConnectorsClearTheCircles: Story = {
  decorators: [onAPage],
  render: (args) => <Steps {...args}>{progress(2)}</Steps>,
  play: async ({ canvasElement }) => {
    const steps = Array.from(canvasElement.querySelectorAll<HTMLElement>(".di-step"));
    await expect(steps.length).toBeGreaterThan(1);
    for (const step of steps.slice(1)) {
      const line = getComputedStyle(step, "::before");
      if (line.position === "static") continue;
      const bullet = step.querySelector<HTMLElement>(".di-step-bullet")!.getBoundingClientRect();
      const previous = step
        .previousElementSibling!.querySelector<HTMLElement>(".di-step-bullet")!
        .getBoundingClientRect();
      const stepBox = step.getBoundingClientRect();
      await expect(stepBox.left + parseFloat(line.left)).toBeGreaterThanOrEqual(previous.right);
      await expect(stepBox.right - parseFloat(line.right)).toBeLessThanOrEqual(bullet.left);
    }
  },
};

/** Inline: one line from the left edge, each name beside its bullet, for a wide page. */
export const Inline: Story = {
  decorators: [onAPage],
  args: { layout: "inline" },
  render: (args) => <Steps {...args}>{progress(2)}</Steps>,
  play: async ({ canvasElement }) => {
    const list = canvasElement.querySelector<HTMLElement>(".di-steps")!.getBoundingClientRect();
    const bullets = Array.from(canvasElement.querySelectorAll<HTMLElement>(".di-step-bullet")).map((b) =>
      b.getBoundingClientRect(),
    );
    await expect(Math.round(bullets[0].left)).toBe(Math.round(list.left));
    for (const bullet of bullets) await expect(Math.round(bullet.top)).toBe(Math.round(bullets[0].top));
    await expect(bullets[bullets.length - 1].left - bullets[0].left).toBeLessThan(600);
    await statesWithoutColour(canvasElement);
  },
};

/**
 * Narrow: the bullets stay on one row inside the list, and the current title
 * is set once under the track, a gap of the scale below it, from the first
 * bullet's edge, with the row's full width to wrap in.
 */
async function titleUnderTheTrack(list: HTMLElement) {
  const box = list.getBoundingClientRect();
  const bullets = Array.from(list.querySelectorAll<HTMLElement>(".di-step-bullet")).map((b) =>
    b.getBoundingClientRect(),
  );
  for (const bullet of bullets) {
    await expect(Math.round(bullet.top)).toBe(Math.round(bullets[0].top));
    await expect(bullet.right).toBeLessThanOrEqual(box.right + 0.5);
  }
  await expect(Math.round(bullets[0].left)).toBe(Math.round(box.left));
  const now = list.querySelector<HTMLElement>(".di-steps-now")!;
  const title = now.getBoundingClientRect();
  await expect(getComputedStyle(now).display).not.toBe("none");
  await expect(now.querySelector(".di-steps-now-title")!.textContent).toBe(
    list.querySelector("[aria-current] .di-step-label")!.textContent,
  );
  const steps = Array.from(list.querySelectorAll(".di-step"));
  const at = steps.findIndex((step) => step.hasAttribute("aria-current")) + 1;
  await expect(now.querySelector(".di-steps-now-position")!.textContent).toMatch(
    new RegExp(`\\b${at}\\D+${steps.length}\\b`),
  );
  const position = now.querySelector<HTMLElement>(".di-steps-now-position")!.getBoundingClientRect();
  await expect(Math.round(position.top)).toBe(Math.round(title.top));
  await expect(Math.round(title.left)).toBe(Math.round(box.left));
  const gap = parseFloat(getComputedStyle(list).rowGap);
  await expect(gap).toBeGreaterThan(0);
  await expect(Math.abs(title.top - bullets[0].bottom - gap)).toBeLessThanOrEqual(0.5);
  for (const label of list.querySelectorAll<HTMLElement>(".di-step-label")) {
    await expect(label.getBoundingClientRect().width).toBeLessThanOrEqual(1);
  }
}

const german = ["Datenquelle verbinden", "Berechtigungen überprüfen", "Einträge versiegeln", "Veröffentlichen"];

/**
 * Long German titles: spread titles wrap under their bullet, never into the
 * next step; inline titles stay on one line until the page is too narrow,
 * then only the current one keeps its name. Narrower still (a phone, or a
 * side column), the bullets keep one line and the current title moves under
 * the track.
 */
export const LongGermanLabels: Story = {
  decorators: [onAPage],
  args: {
    label: "Registrierung der Datenquelle",
    stepOf: (n, total) => `Schritt ${n} von ${total}`,
    stateLabels: { done: "Erledigt", current: "Aktueller Schritt", upcoming: "Nicht begonnen" },
  },
  render: (args) => (
    <Stack gap={32}>
      <h2 className="di-sr">Registrierung</h2>
      <Steps {...args}>{progress(1, german)}</Steps>
      <Steps {...args} layout="inline">
        {progress(1, german)}
      </Steps>
      <div style={{ maxWidth: "18rem" }}>
        <Steps {...args} layout="inline" label="Registrierung in der Seitenspalte">
          {progress(1, german)}
        </Steps>
      </div>
      <Steps variant="cards" label="Ablauf">
        {german.map((title, i) => (
          <Step key={title} title={title} state={i === 1 ? "current" : undefined}>
            Jeder Eintrag erhält einen Hashwert und einen Zeitstempel.
          </Step>
        ))}
      </Steps>
    </Stack>
  ),
  play: async ({ canvasElement }) => {
    const spread = canvasElement.querySelector<HTMLElement>(".di-steps[data-layout='spread']")!;
    const labels = Array.from(spread.querySelectorAll<HTMLElement>(".di-step-label"))
      .map((l) => l.getBoundingClientRect())
      .filter((box) => box.width > 1);
    for (const [i, label] of labels.slice(1).entries()) {
      await expect(labels[i].right).toBeLessThanOrEqual(label.left + 1);
    }
    for (const label of labels) await expect(label.right).toBeLessThanOrEqual(spread.getBoundingClientRect().right + 1);
    await statesWithoutColour(spread);
    const inline = Array.from(canvasElement.querySelectorAll<HTMLElement>(".di-steps[data-layout='inline']"));
    if (window.innerWidth <= 600) await titleUnderTheTrack(spread);
    else await expect(getComputedStyle(spread.querySelector(".di-steps-now")!).display).toBe("none");
    for (const list of inline) {
      if (list.getBoundingClientRect().width <= 600) await titleUnderTheTrack(list);
    }
  },
};

/**
 * On a phone the bullets keep one line, their size and their marks; the
 * current step is set under them as its position and name, so the name is
 * not read as the first bullet's.
 */
export const Phone: Story = {
  decorators: [onAPage],
  args: { stepOf: (n, total) => `Step ${n} of ${total}` },
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "phone", isRotated: false } },
  render: (args) => <Steps {...args}>{progress(2)}</Steps>,
  play: async ({ canvasElement }) => {
    await expect(window.innerWidth).toBe(390);
    await statesWithoutColour(canvasElement);
    await titleUnderTheTrack(canvasElement.querySelector<HTMLElement>(".di-steps")!);
    await expect(canvasElement.querySelector(".di-steps-now-position")!.textContent).toBe("Step 3 of 4");
    await expect(canvasElement.querySelector(".di-steps-now-title")!.textContent).toBe("Seal");
  },
};

/** Inline on a phone: the same bullets, one line, and the current name under them. */
export const InlinePhone: Story = {
  decorators: [onAPage],
  args: { layout: "inline" },
  tags: ["pinned-viewport"],
  globals: { viewport: { value: "phone", isRotated: false } },
  render: (args) => <Steps {...args}>{progress(2)}</Steps>,
  play: async ({ canvasElement }) => {
    await expect(window.innerWidth).toBe(390);
    await statesWithoutColour(canvasElement);
    await titleUnderTheTrack(canvasElement.querySelector<HTMLElement>(".di-steps")!);
  },
};

/**
 * Cards in a column too narrow for two (a phone, a narrow panel): one card
 * to a line, each as tall as what it says, so four steps are not four half
 * empty tiles.
 */
export const CardsInOneColumn: Story = {
  args: { variant: "cards", label: "Pipeline" },
  render: (args) => (
    <section aria-labelledby="steps-one-column" style={{ maxWidth: 280 }}>
      <h2 id="steps-one-column" className="di-sr">
        Pipeline
      </h2>
      <Steps {...args}>
        <Step state="done" title="Connect">
          A source is named and reached.
          <StepIcon>
            <LinkHorizontal aria-hidden />
          </StepIcon>
        </Step>
        <Step state="current" title="Seal">
          Every entry gets a hash and a timestamp.
          <StepIcon>
            <Stamp aria-hidden />
          </StepIcon>
          <StepFooter>
            <StatusPill tone="ok">running</StatusPill>
          </StepFooter>
        </Step>
        <Step state="upcoming" title="Publish">
          The sealed extract can be cited.
          <StepIcon>
            <FileCheckCorner aria-hidden />
          </StepIcon>
        </Step>
      </Steps>
    </section>
  ),
  play: async ({ canvasElement }) => {
    const cards = [...canvasElement.querySelectorAll<HTMLElement>(".di-step-card")];
    // One card to a line.
    for (const card of cards) {
      await expect(
        Math.abs(card.getBoundingClientRect().left - cards[0].getBoundingClientRect().left),
      ).toBeLessThanOrEqual(1);
    }
    // Each card ends where its content ends: no stage height held open under the last line.
    for (const card of cards) {
      const last = card.lastElementChild!.getBoundingClientRect();
      const padding = parseFloat(getComputedStyle(card).paddingBottom);
      await expect(card.getBoundingClientRect().bottom - last.bottom - padding).toBeLessThanOrEqual(1);
    }
  },
};
