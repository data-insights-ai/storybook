import { Area, Bar, CartesianGrid, ComposedChart, Line, ReferenceLine, XAxis, YAxis } from "recharts";
import { Chart, ChartLegend, ChartTooltip, ChartTooltipContent, seriesColor, type ChartConfig } from "../Chart";
import { textWidth, useFontLoads } from "../../../internal/textWidth";
import { MARKER_BAND, MARKER_ROW, markerRows, TrendMarkerLabels } from "./TrendMarkerLabel";
import "./TrendChart.css";

export type TrendTone = "series" | "compare" | "highlight" | "muted" | "warn" | "danger";

export type TrendSeries = {
  key: string;
  label: string;
  /** `line` for a level over time, `area` for an amount, `bar` for a count per period. */
  kind?: "line" | "area" | "bar";
  tone?: TrendTone;
  /** A projection or an estimate: the same colour as what was measured, dashed; a bar is a dashed outline. */
  dashed?: boolean;
  /** Bars with the same stack sit on top of each other. */
  stack?: string;
};

/** A day that matters on the time axis: a license that ends, a renewal. `at` is a period of the data; any other is not drawn. */
export type TrendMarker = { at: string; label: string; tone?: "neutral" | "warn" | "danger" };

const toneColor: Record<TrendTone, string> = {
  series: "var(--di-chart-series)",
  compare: "var(--di-chart-compare)",
  highlight: "var(--di-chart-highlight)",
  muted: "var(--di-chart-muted-strong)",
  warn: "var(--di-chart-warn)",
  danger: "var(--di-chart-danger)",
};

const markerColor = { neutral: "var(--di-text-muted)", warn: "var(--di-chart-warn)", danger: "var(--di-chart-danger)" };
// The rule takes the chart colour; its label is text and takes the status ink, which reads at 4.5:1.
const markerInk = {
  neutral: "var(--di-text-muted)",
  warn: "var(--di-status-warn-fg)",
  danger: "var(--di-status-danger-fg)",
};

const DASH = "4 3";

/** Counts keep whole ticks; a share below 1, or a domain set between two whole numbers, needs decimals. */
function needsDecimals(data: Record<string, unknown>[], series: TrendSeries[], domain: (number | "auto")[] = []) {
  if (domain.some((end) => typeof end === "number" && !Number.isInteger(end))) return true;
  const top = Math.max(0, ...data.flatMap((d) => series.map((s) => Math.abs(Number(d[s.key])) || 0)));
  return top > 0 && top < 1;
}

/**
 * Values over time, from one datum per period: `{ at: "2026-10-01", seats: 4 }`.
 * The product owns the numbers and their words; the chart owns the marks,
 * colours and axes, so the same kind of figure looks the same in every
 * product. A value that is `null` leaves a gap, which is not zero: a forecast
 * series is `null` until today and the measured one `null` after it.
 *
 * `markers` draw a labelled vertical rule on a day, for an expiry or a renewal.
 * Their labels sit in a band above the plot, centred on the rule and moved
 * inward at the edges, so a label never covers the data or is cut off; two
 * markers on nearby days stagger onto a second row instead of overlapping.
 * `label` names the chart for a screen reader; the page states the key figure
 * in words beside it.
 */
export function TrendChart({
  label,
  data,
  series,
  xKey = "at",
  formatX = String,
  formatValue = (v) => String(v),
  markers = [],
  height = "md",
  legend = series.length > 1,
  yDomain,
}: {
  label: string;
  data: Record<string, string | number | null>[];
  series: TrendSeries[];
  xKey?: string;
  /** The axis and tooltip label of a period, such as a short date. */
  formatX?: (value: string) => string;
  formatValue?: (value: number, key: string) => string;
  markers?: TrendMarker[];
  height?: "sm" | "md" | "lg";
  legend?: boolean;
  yDomain?: [number | "auto", number | "auto"];
}) {
  useFontLoads();
  const config: ChartConfig = Object.fromEntries(
    series.map((s) => [s.key, { label: s.label, color: toneColor[s.tone ?? "series"], dashed: s.dashed }]),
  );
  const tick = (v: unknown) => formatX(String(v));
  const last = data.at(-1)?.[xKey];
  const right = Math.max(8, Math.ceil(textWidth(last == null ? "" : tick(last)) / 2) + 4);
  const rows = markerRows(
    markers.flatMap((m) => {
      const index = data.findIndex((d) => d[xKey] === m.at);
      return index < 0 ? [] : [{ index, text: m.label }];
    }),
    data.length,
  );
  const band = rows ? MARKER_BAND + (rows - 1) * MARKER_ROW : 0;
  return (
    <Chart label={label} config={config} className={`di-trend di-trend-${height}`}>
      <ComposedChart data={data} margin={{ top: 16 + band, right, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey={xKey} tickLine={false} axisLine={false} tickFormatter={tick} minTickGap={24} />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={48}
          domain={yDomain ?? [0, "auto"]}
          tickFormatter={(v: number) => formatValue(v, "")}
          allowDecimals={needsDecimals(data, series, yDomain)}
        />
        <ChartTooltip content={<ChartTooltipContent formatValue={formatValue} formatLabel={tick} />} />
        {legend ? <ChartLegend /> : null}
        {series.map((s) => {
          const color = `var(${seriesColor(s.key)})`;
          const dash = s.dashed ? DASH : undefined;
          if (s.kind === "bar") {
            return (
              <Bar
                isAnimationActive={false}
                key={s.key}
                dataKey={s.key}
                stackId={s.stack}
                fill={color}
                {...(s.dashed ? { fillOpacity: 0.1, stroke: color, strokeDasharray: DASH } : {})}
                radius={s.stack ? 0 : [2, 2, 0, 0]}
                maxBarSize={18}
              />
            );
          }
          if (s.kind === "area") {
            return (
              <Area
                key={s.key}
                dataKey={s.key}
                stroke={color}
                strokeWidth={1.6}
                strokeDasharray={dash}
                fill={color}
                fillOpacity={s.dashed ? 0.04 : 0.1}
                dot={false}
                connectNulls={false}
                isAnimationActive={false}
              />
            );
          }
          return (
            <Line
              key={s.key}
              dataKey={s.key}
              stroke={color}
              strokeWidth={1.6}
              strokeDasharray={dash}
              strokeLinecap="round"
              dot={false}
              connectNulls={false}
              isAnimationActive={false}
            />
          );
        })}
        {markers.map((m) => (
          <ReferenceLine
            key={`${m.at}-${m.label}`}
            x={m.at}
            stroke={markerColor[m.tone ?? "neutral"]}
            strokeDasharray="3 3"
          />
        ))}
        {rows ? (
          <TrendMarkerLabels
            rows={rows}
            markers={markers.map((m) => ({ at: m.at, label: m.label, fill: markerInk[m.tone ?? "neutral"] }))}
          />
        ) : null}
      </ComposedChart>
    </Chart>
  );
}
