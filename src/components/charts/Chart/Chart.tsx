import {
  createContext,
  useContext,
  useEffect,
  useId,
  useState,
  type ComponentProps,
  type ComponentType,
  type CSSProperties,
  type RefObject,
} from "react";
import {
  Legend,
  ResponsiveContainer,
  Tooltip,
  type LegendPayload,
  type LegendProps,
  type TooltipContentProps,
  type TooltipProps,
} from "recharts";
import type { NameType, ValueType } from "recharts/types/component/DefaultTooltipContent";
import { cx } from "../../../internal/cx";
import { surfaceClass } from "../../../internal/surface";
import { useWidth } from "../../../internal/useWidth";
import { ChartKey } from "../ChartKey";
import "./Chart.css";

/**
 * One entry per series key. `color` becomes `--color-<key>` on this chart,
 * so a Recharts mark can use `var(--color-value)`. A character a custom
 * property's name cannot hold is written as its code point: the colour of
 * `p95 ms` is `var(--color-p95_20_ms)`. Pass a semantic chart token
 * (`var(--di-chart-series)` and the rest) so light and dark stay in sync.
 */
export type ChartConfig = Record<
  string,
  {
    label: string;
    color?: string;
    dashed?: boolean;
    icon?: ComponentType<{ className?: string }>;
  }
>;

const ChartContext = createContext<ChartConfig | null>(null);
const TooltipDismissedContext = createContext(false);
const ReadoutContext = createContext<HTMLElement | null>(null);

/* The width at which a tooltip would cover the bars it describes; it matches the container query in Chart.css. */
const READOUT_BELOW = 480;

function useChart() {
  const config = useContext(ChartContext);
  if (!config) throw new Error("Chart tooltip and legend must sit inside Chart.");
  return config;
}

function seriesKey(dataKey: unknown): string {
  return typeof dataKey === "string" || typeof dataKey === "number" ? String(dataKey) : "";
}

/** The custom property that carries a series' colour. */
export const seriesColor = (key: string) =>
  `--color-${key.replace(/[^\w\-\u0080-\uffff]/g, (letter) => `_${letter.charCodeAt(0).toString(16)}_`)}`;

function cssColor(value: string): string | null {
  return /[;{}<>]/.test(value) ? null : value;
}

/**
 * The frame for one Recharts chart. `config` names every series and its
 * colour, which the marks read back as `var(--color-<key>)` and which
 * `ChartTooltip` and `ChartLegend` read for their labels. `label` is the
 * chart's accessible name. Never draw a one-off SVG chart instead.
 */
export function Chart({
  label,
  config,
  className,
  children,
}: {
  /** Accessible name for the chart. */
  label: string;
  /** One entry per series key, read back by the marks as `--color-<key>`. */
  config: ChartConfig;
  className?: string;
  /** One Recharts chart, such as a `ComposedChart`, and its marks. */
  children: ComponentProps<typeof ResponsiveContainer>["children"];
}) {
  const chartId = `di-chart-${useId().replace(/:/g, "")}`;
  const [frame, width] = useWidth<HTMLDivElement>();
  const dismissed = useTipDismissal(frame);
  const [readout, setReadout] = useState<HTMLDivElement | null>(null);
  const narrow = width > 0 && width <= READOUT_BELOW;
  // The series colours are custom properties on the chart's element, set
  // through its style object rather than a style element, so a page with a
  // strict Content-Security-Policy (no inline style elements) shows them.
  const colors = Object.fromEntries(
    Object.entries(config).flatMap(([key, item]) => {
      const color = item.color && cssColor(item.color);
      return color ? [[seriesColor(key), color]] : [];
    }),
  ) as CSSProperties;

  return (
    <ChartContext.Provider value={config}>
      <TooltipDismissedContext.Provider value={dismissed}>
        <ReadoutContext.Provider value={narrow ? readout : null}>
          <div
            ref={frame}
            className={cx("di-chart", className)}
            data-chart={chartId}
            role="group"
            aria-label={label}
            style={colors}
          >
            <div className="di-chart-plot">
              <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 220 }}>
                {children}
              </ResponsiveContainer>
            </div>
            {narrow ? (
              <div ref={setReadout} className={cx("di-chart-readout", surfaceClass({ plane: "inset" }))} />
            ) : null}
          </div>
        </ReadoutContext.Provider>
      </TooltipDismissedContext.Provider>
    </ChartContext.Provider>
  );
}

/*
 * A pointer that leaves the chart takes the tooltip with it. A finger never
 * leaves: after a tap the tooltip would stay over the page until the next
 * tap on the chart. So a touch anywhere else puts it away, until a pointer
 * or the focus is back on the chart.
 */
function useTipDismissal(frame: RefObject<HTMLDivElement | null>) {
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      const inside = frame.current?.contains(event.target as Node) ?? false;
      setDismissed(!inside && event.pointerType !== "mouse");
    };
    const onReturn = () => setDismissed(false);
    const chart = frame.current;
    document.addEventListener("pointerdown", onPointerDown, true);
    chart?.addEventListener("pointerenter", onReturn);
    chart?.addEventListener("focusin", onReturn);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      chart?.removeEventListener("pointerenter", onReturn);
      chart?.removeEventListener("focusin", onReturn);
    };
  }, [frame]);
  return dismissed;
}

type TipProps = Partial<TooltipContentProps<ValueType, NameType>>;

/**
 * Recharts' tooltip, drawn with `ChartTooltipContent` and the series names
 * from the chart's `config`. A tap outside the chart dismisses it on a touch
 * screen. On a chart as narrow as a phone it would cover the marks it
 * describes, so it is set as a readout under the plot instead, and the
 * cursor band shows which period it reads.
 */
export function ChartTooltip({
  content = <ChartTooltipContent />,
  animationDuration = 160,
  animationEasing = "ease-out",
  active,
  ...props
}: TooltipProps<ValueType, NameType>) {
  const dismissed = useContext(TooltipDismissedContext);
  const readout = useContext(ReadoutContext);
  return (
    <Tooltip
      portal={readout ?? undefined}
      animationDuration={animationDuration}
      animationEasing={animationEasing}
      content={content}
      active={dismissed ? false : active}
      {...props}
    />
  );
}

/** A line under the series in a tooltip: something the hovered point carries that is not a series. */
export type ChartTooltipDetail = { label: string; value: string };

/**
 * The series at the hovered point, from `config`. `details` adds lines
 * beneath them, read off the hovered datum — a total, a reading from
 * another chart, an event — set apart by a rule so they never pass for a
 * series. Pass it as `<ChartTooltip content={<ChartTooltipContent details={…} />} />`.
 */
export function ChartTooltipContent({
  active,
  payload,
  label,
  details,
  formatValue,
  formatLabel,
}: TipProps & {
  details?: (datum: Record<string, unknown>) => ChartTooltipDetail[];
  /** A series value as people read it: "1,250 credits", "12 GB". */
  formatValue?: (value: number, key: string) => string;
  /** The hovered point's label, such as a formatted date. */
  formatLabel?: (label: unknown) => string;
}) {
  const config = useChart();
  if (!active || !payload?.length) return null;
  const order = Object.keys(config);
  const rows = payload.flatMap((item) => {
    const key = seriesKey(item.dataKey);
    const entry = config[key];
    if (!entry || item.value == null || item.type === "none") return [];
    const value = Array.isArray(item.value)
      ? item.value.join("–")
      : formatValue && typeof item.value === "number"
        ? formatValue(item.value, key)
        : String(item.value);
    return [{ key, label: entry.label, value, color: item.color ?? `var(${seriesColor(key)})` }];
  });
  rows.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
  if (!rows.length) return null;
  const datum = payload[0]?.payload;
  const extra = details && datum && typeof datum === "object" ? details(datum as Record<string, unknown>) : [];
  return (
    <div className="di-chart-tip">
      {label != null && label !== "" ? (
        <p className="di-chart-tip-label">{formatLabel ? formatLabel(label) : label}</p>
      ) : null}
      <ul>
        {rows.map((row) => (
          <li key={row.key}>
            <i aria-hidden="true" style={{ background: row.color }} />
            <span>{row.label}</span>
            <b>{row.value}</b>
          </li>
        ))}
      </ul>
      {extra.length ? (
        <ul className="di-chart-tip-details">
          {extra.map((detail, i) => (
            <li key={`${detail.label}-${i}`}>
              <i aria-hidden="true" />
              <span>{detail.label}</span>
              <b>{detail.value}</b>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/**
 * Recharts' legend, drawn with `ChartLegendContent`. Pass `verticalAlign`
 * and the rest of Recharts' legend props to place it. Above or below, it is
 * a block of its own: the plot and its axis labels start after it.
 */
export function ChartLegend(props: Omit<LegendProps, "ref">) {
  return <Legend content={<ChartLegendContent />} {...props} />;
}

/**
 * The legend's rows: each series in the chart's `config` order, with its
 * colour swatch (dashed for a dashed series) or its own icon, and its label.
 * Give it to `ChartLegend` as `content` when the legend needs props of its
 * own.
 */
export function ChartLegendContent({
  payload,
  verticalAlign,
}: {
  payload?: ReadonlyArray<LegendPayload>;
  verticalAlign?: LegendProps["verticalAlign"];
}) {
  const config = useChart();
  if (!payload?.length) return null;
  const order = Object.keys(config);
  const rows = payload.flatMap((item) => {
    const key = seriesKey(item.dataKey);
    const entry = config[key];
    if (!entry || item.type === "none") return [];
    return [{ key, item, entry }];
  });
  rows.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
  if (!rows.length) return null;
  return (
    <ChartKey
      className={cx("di-chart-legend", verticalAlign === "top" ? "is-above" : "is-below")}
      entries={rows.map(({ key, item, entry }) => ({
        key,
        label: entry.label,
        swatch: entry.dashed ? "dash" : "box",
        color: item.color ?? `var(${seriesColor(key)})`,
        icon: entry.icon,
      }))}
    />
  );
}
