import { useMemo, useState, type ComponentProps } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { Panel } from "../../layout/page/Panel";
import { EventTimeline, EventTimelineMeta, EventTimelineReadout } from "./EventTimeline";
import { useTimelineView, type TimelineNavigation } from "./navigation/useTimelineView";
import { eventsReadable } from "../scale";
import type { TimelineLane, TimelineScore, TimelineSpan, TimelineTarget } from "../types";
import {
  boundsOf,
  foldBars,
  foldLanes,
  activity,
  activityLanes,
  rhythm,
  sampleSeries,
  sparse,
  type SampleEvent,
} from "../timeline.sample";

const NOW = Date.UTC(2026, 9, 12, 10, 0, 0);
const HOUR = 3_600_000;

const WORDS = {
  en: {
    lines: "Each line is one event, in the colour of its kind.",
    bars: (s: number) =>
      `Each bar holds the events of ${s} s. Its height grows with the square root of the count, so a single event stays visible next to hundreds.`,
    events: (n: string) => `${n} events`,
    series: sampleSeries,
    score: "Severity score",
    ago: "24 h ago",
    markers: ["opened", "under review", "confirmed"],
  },
  de: {
    lines: "Jede Linie ist ein Ereignis, in der Farbe seiner Art.",
    bars: (s: number) =>
      `Jeder Balken fasst die Ereignisse von ${s} s zusammen. Seine Höhe wächst mit der Quadratwurzel der Anzahl, so bleibt ein einzelnes Ereignis neben Hunderten sichtbar.`,
    events: (n: string) => `${n} Ereignisse`,
    series: [
      { id: "reading", label: "Messwert" },
      { id: "change", label: "Änderung" },
      { id: "check", label: "Prüfung" },
      { id: "retry", label: "Wiederholung" },
      { id: "transfer", label: "Übertragung" },
      { id: "correction", label: "Korrektur" },
    ],
    score: "Schweregrad",
    ago: "vor 24 Std.",
    markers: ["eröffnet", "in Prüfung", "bestätigt"],
  },
};

const formatsOf = (locale: string) => ({
  words: locale === "de" ? WORDS.de : WORDS.en,
  clock: new Intl.DateTimeFormat(locale, {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }),
  instant: new Intl.DateTimeFormat(locale, {
    timeZone: "UTC",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    fractionalSecondDigits: 3,
    hourCycle: "h23",
  }),
  count: new Intl.NumberFormat(locale),
});

const ACTIVITY = activity(NOW);
const RHYTHM = rhythm(NOW);
const SPARSE = sparse(NOW);
/* Two half-days of health checks with five quiet days between them. */
const QUIET = [...rhythm(NOW - 6 * 24 * HOUR).map((e) => ({ ...e, id: `before-${e.id}` })), ...RHYTHM];

/** A score that climbs with the events, recorded once an hour. */
function scoreOf(events: SampleEvent[], bounds: TimelineSpan, words: (typeof WORDS)["en"]): TimelineScore {
  const points: TimelineScore["points"] = [];
  let i = 0;
  let weight = 0;
  for (let at = Math.ceil(bounds.start / HOUR) * HOUR; at <= bounds.end; at += HOUR) {
    while (i < events.length && events[i].at < at) {
      weight += 0.6;
      i += 1;
    }
    points.push({ at, value: Math.round(12 + 86 * (1 - Math.exp(-weight / 90))) });
  }
  const then = bounds.end - 24 * HOUR;
  const value = [...points].reverse().find((p) => p.at <= then)?.value ?? 0;
  return {
    label: words.score,
    points,
    max: 100,
    warn: 40,
    danger: 60,
    compare: { at: then, value, label: words.ago },
  };
}

type SampleProps = ComponentProps<typeof EventTimeline> & {
  sample: SampleEvent[];
  sampleLanes?: TimelineLane[];
  withScore?: boolean;
  withMarkers?: boolean;
};

/*
 * The caller's side, which a product writes the same way: the view hook, the
 * bars loaded for the view (here folded in the browser), and the events once
 * they can be told apart.
 */
function Sample({ sample, sampleLanes = [], withScore, withMarkers, ...args }: SampleProps) {
  const bounds = useMemo(() => boundsOf(sample), [sample]);
  const { words, clock, instant, count } = useMemo(() => formatsOf(args.locale), [args.locale]);
  const [selected, setSelected] = useState<TimelineSpan | null>(null);
  const [hovered, setHovered] = useState<TimelineTarget | null>(null);
  const [activeLane, setActiveLane] = useState<string>();
  const navigation = useTimelineView({ bounds, selected, onSettle: setSelected });
  const { view, bucketMs, overviewBucketMs } = navigation;

  const width = view.end - view.start;
  const loaded = { start: view.start - width, end: view.end + width };
  const bars = foldBars(sample, loaded, bucketMs);
  const readable = eventsReadable(bars);
  const events = readable ? sample.filter((e) => e.at >= loaded.start && e.at < loaded.end) : undefined;
  const lanes = readable ? sampleLanes : foldLanes(sampleLanes, sample, loaded, bucketMs);
  const inView = sample.filter((e) => e.at >= view.start && e.at < view.end).length;
  const start = sample[0]?.at ?? NOW;
  const overviewBars = useMemo(() => foldBars(sample, bounds, overviewBucketMs), [sample, bounds, overviewBucketMs]);
  const score = useMemo(
    () => (withScore ? scoreOf(sample, bounds, words) : undefined),
    [withScore, sample, bounds, words],
  );

  return (
    <EventTimeline
      {...args}
      navigation={navigation}
      scaleNote={readable ? words.lines : words.bars(bucketMs / 1000)}
      bars={bars}
      overviewBars={overviewBars}
      events={events}
      lanes={lanes}
      activeLane={activeLane}
      onLanePick={(id) => setActiveLane((was) => (was === id ? undefined : id))}
      score={score}
      markers={
        withMarkers
          ? [
              { at: start + HOUR, label: words.markers[0] },
              { at: start + 15.5 * HOUR, label: words.markers[1] },
              { at: start + 31 * HOUR, label: words.markers[2] },
            ]
          : []
      }
      onHoverChange={setHovered}
    >
      <EventTimelineMeta>
        <span className="di-mono">
          {clock.format(view.start)} → {clock.format(view.end)}
        </span>
        <span>{words.events(count.format(inView))}</span>
      </EventTimelineMeta>
      <EventTimelineReadout>
        {hovered?.kind === "event" ? (
          <>
            <div className="di-mono">{instant.format(hovered.event.at)}</div>
            <div>{(hovered.event as SampleEvent).text}</div>
          </>
        ) : hovered?.kind === "bar" ? (
          <>
            <div className="di-mono">{clock.format(hovered.bar.start)}</div>
            <div>
              {words.series
                .filter(({ id }) => hovered.bar.counts[id])
                .map(({ id, label }) => `${count.format(hovered.bar.counts[id])} ${label}`)
                .join(" · ")}
            </div>
          </>
        ) : null}
      </EventTimelineReadout>
    </EventTimeline>
  );
}

const meta = {
  title: "Timelines/EventTimeline",
  component: EventTimeline,
  tags: ["layer:block", "autodocs"],
  args: {
    navigation: {} as TimelineNavigation,
    title: "Sequence",
    label: "Event sequence",
    instructions: [
      { keys: ["Drag"], label: "zoom into a span", pointer: "fine" },
      { keys: ["Click"], label: "look closer", pointer: "fine" },
      { keys: ["⌘/Ctrl + scroll", "+", "−"], label: "zoom", pointer: "fine" },
      { keys: ["Shift + scroll", "←", "→"], label: "move", pointer: "fine" },
      { keys: ["0"], label: "show everything", pointer: "fine" },
      { keys: ["Tap"], label: "look closer", pointer: "coarse" },
      { keys: ["Pinch"], label: "zoom", pointer: "coarse" },
      { keys: ["Swipe"], label: "move", pointer: "coarse" },
    ],
    loadingLabel: "Loading",
    zoomInLabel: "Zoom in",
    zoomOutLabel: "Zoom out",
    backLabel: "Back to the previous view",
    wholeLabel: "Show everything",
    helpLabel: "Keys and gestures",
    series: sampleSeries,
    scaleNote: "",
    locale: "en",
    timeZone: "UTC",
    loading: false,
    onHoverChange: fn(),
    onEventPick: fn(),
  },
  decorators: [
    (Story) => (
      <Panel>
        <Story />
      </Panel>
    ),
  ],
  argTypes: {
    navigation: { control: false },
    bars: { control: false },
    overviewBars: { control: false },
    events: { control: false },
    lanes: { control: false },
    markers: { control: false },
    score: { control: false },
    series: { control: false },
    children: { control: false },
  },
} satisfies Meta<typeof EventTimeline>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every flag above the bars keeps its name: a label that would collide moves to a second row, none disappears. */
async function everyMarkerNamed(canvasElement: HTMLElement) {
  await waitFor(() => expect(canvasElement.querySelector(".di-timeline-marker-flag")).not.toBeNull());
  const flags = canvasElement.querySelectorAll(".di-timeline-marker-flag");
  const labels = [...canvasElement.querySelectorAll(".di-timeline-marker-label")];
  await expect(labels).toHaveLength(flags.length);
  const boxes = labels.map((label) => label.getBoundingClientRect());
  const overlapping = boxes.flatMap((a, i) =>
    boxes.slice(i + 1).filter((b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top),
  );
  await expect(overlapping).toHaveLength(0);
}

/**
 * Three days with a spray of hundreds of retries inside minutes. The score runs
 * above on the same clock; the plot is drawn as its lanes, read as a
 * staircase in the order the stages started.
 */
export const Default: Story = {
  render: (args) => <Sample {...args} sample={ACTIVITY} sampleLanes={activityLanes} withScore withMarkers />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const back = await canvas.findByRole("button", { name: "Back to the previous view" });
    await expect(back).toBeDisabled();
    await everyMarkerNamed(canvasElement);
    await expect(canvas.getByRole("button", { name: "Show everything" })).toBeDisabled();
    await userEvent.click(canvas.getByRole("button", { name: "Zoom in" }));
    await waitFor(() => expect(back).toBeEnabled());
    await userEvent.click(back);
    await waitFor(() => expect(back).toBeDisabled());
    const lane = canvas.getByRole("button", { name: /^Configuration/ });
    await expect(lane).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(lane);
    await expect(lane).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(lane);
    await expect(lane).toHaveAttribute("aria-pressed", "false");
    const help = canvas.getByRole("button", { name: "Keys and gestures" });
    const hint = canvasElement.querySelector(".di-timeline-help");
    await expect(hint).not.toBeVisible();
    await userEvent.click(help);
    await expect(help).toHaveAttribute("aria-expanded", "true");
    await expect(hint).toBeVisible();
    await userEvent.click(help);
    // A pointer click leaves no ring; the test's synthetic click would, so the story ends without focus.
    (document.activeElement as HTMLElement | null)?.blur();
  },
};

/**
 * A health check every minute for twelve hours: a solid block from afar, a rhythm
 * close up. Zooming in far enough turns the bars into the events themselves.
 */
export const Resolving: Story = {
  render: (args) => <Sample {...args} sample={RHYTHM} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const stage = await canvas.findByRole("group", { name: "Event sequence" });
    await waitFor(() => expect(canvasElement.querySelector(".di-timeline-wave")).not.toBeNull());
    stage.focus();
    for (let i = 0; i < 5; i++) {
      await userEvent.keyboard("+");
    }
    await waitFor(() => expect(canvasElement.querySelector(".di-timeline-events")).not.toBeNull());
  },
};

/** Few enough to draw one by one from the start. Picking one hands it to the caller. */
export const FewEvents: Story = {
  render: (args) => <Sample {...args} sample={SPARSE} />,
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const stage = await canvas.findByRole("group", { name: "Event sequence" });
    await waitFor(() => expect(canvasElement.querySelector(".di-timeline-stem")).not.toBeNull());
    const d = canvasElement.querySelector(".di-timeline-stem")?.getAttribute("d") ?? "";
    const x = Number(/M([\d.]+)/.exec(d)?.[1]);
    const box = stage.getBoundingClientRect();
    const coords = { clientX: box.left + x, clientY: box.top + 60 };
    await userEvent.pointer([
      { keys: "[MouseLeft>]", target: stage, coords },
      { keys: "[/MouseLeft]", target: stage, coords },
    ]);
    await expect(args.onEventPick).toHaveBeenCalledOnce();
  },
};

/**
 * Two busy half-days five days apart. The quiet days between them take a
 * break's width instead of most of the plot, here and in the overview: the
 * axis and the midline are cut by two slashes, and the ticks either side
 * keep one rate, so both half-days read at the same scale.
 * `axis="continuous"` keeps every hour as wide as every other.
 */
export const QuietStretches: Story = {
  render: (args) => <Sample {...args} sample={QUIET} />,
  play: async ({ canvasElement }) => {
    await within(canvasElement).findByRole("group", { name: "Event sequence" });
    await waitFor(() => expect(canvasElement.querySelector(".di-timeline-stage .di-timeline-break")).not.toBeNull());
    const svg = canvasElement.querySelector(".di-timeline-stage svg")!.getBoundingClientRect();
    const band = canvasElement.querySelector(".di-timeline-stage .di-timeline-break-band")!.getBoundingClientRect();
    // A break has one width, whatever the plot's: a tenth of it from a phone up, a little more at 320px.
    await expect(band.width).toBeLessThan(svg.width / (window.innerWidth < 360 ? 8 : 10));
    await expect(canvasElement.querySelector(".di-timeline-overview .di-timeline-break")).not.toBeNull();
  },
};

/** Long German words in the head, the lanes, the legend and the help: everything wraps between words, nothing over the plot. */
export const German: Story = {
  args: {
    title: "Ablauf",
    label: "Ereignisablauf",
    instructions: [
      { keys: ["Ziehen"], label: "Zeitraum vergrößern", pointer: "fine" },
      { keys: ["Klicken"], label: "genauer ansehen", pointer: "fine" },
      { keys: ["⌘/Strg + Mausrad", "+", "−"], label: "zoomen", pointer: "fine" },
      { keys: ["Umschalt + Mausrad", "←", "→"], label: "verschieben", pointer: "fine" },
      { keys: ["0"], label: "alles zeigen", pointer: "fine" },
      { keys: ["Tippen"], label: "genauer ansehen", pointer: "coarse" },
      { keys: ["Zwei Finger"], label: "zoomen", pointer: "coarse" },
      { keys: ["Wischen"], label: "verschieben", pointer: "coarse" },
    ],
    loadingLabel: "Wird geladen",
    zoomInLabel: "Vergrößern",
    zoomOutLabel: "Verkleinern",
    backLabel: "Zurück zur vorigen Ansicht",
    wholeLabel: "Alles zeigen",
    helpLabel: "Tasten und Gesten",
    series: WORDS.de.series,
    locale: "de",
  },
  render: (args) => (
    <Sample
      {...args}
      sample={ACTIVITY}
      sampleLanes={[
        { id: "config", label: "Konfigurationsänderungen" },
        { id: "intake", label: "Datenannahme" },
        { id: "checks", label: "Plausibilitätsprüfungen" },
        { id: "sync", label: "Replikation" },
        { id: "export", label: "Export an Empfängersysteme" },
      ]}
      withScore
      withMarkers
    />
  ),
  play: async ({ canvasElement }) => {
    await within(canvasElement).findByRole("group", { name: "Ereignisablauf" });
    await everyMarkerNamed(canvasElement);
  },
};

/** Waiting for the first bars: the frame and its controls stand, the plot says it is loading. */
export const Loading: Story = {
  args: { loading: true },
  render: (args) => <Sample {...args} sample={SPARSE} />,
};
