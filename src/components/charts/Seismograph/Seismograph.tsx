import type { KeyboardEvent, PointerEvent } from "react";
import { CartesianGrid, Line, LineChart, ReferenceDot, ReferenceLine, XAxis, YAxis } from "recharts";
import { cx } from "../../../internal/cx";
import { useMedia } from "../../../internal/useMedia";
import { useWidth } from "../../../internal/useWidth";
import { Chart, ChartTooltip, ChartTooltipContent, type ChartConfig } from "../Chart";
import {
  bucketMiddle,
  countTicks,
  labelledPeriods,
  peaks,
  periodAt,
  pulses,
  shareOf,
  stepSelection,
  type PulsePoint,
  type SeismographPoint,
} from "./seismographPulses";
import "./Seismograph.css";

export type { SeismographPoint } from "./seismographPulses";

/**
 * Counts per period read as a seismograph: each period one pulse up for what
 * lies above the line (`above`) and one down for what lies below it
 * (`below`), on one count scale, so a loud period stands out at a glance.
 * The highest periods are labelled with their count; `unknown` shows in the
 * tooltip only.
 *
 * With `onSelect` a period can be picked: by a click on the chart, or with
 * the scrubber under it, a slider in step with the time axis that a drag, arrows, Page Up/Down, Home and End
 * move and a screen reader reads as the period and its counts. The product
 * owns the words (`label`, the series labels, `formatX`, `formatValue`); the
 * chart owns marks, colours and scale. `scale="log"` is symmetric
 * (log-like away from zero, linear through it), so a period of zero still
 * sits on the line.
 */
export function Seismograph({
  label,
  points,
  aboveLabel,
  belowLabel,
  unknownLabel,
  emptyLabel,
  selectionLabel,
  note,
  selectedAt = "",
  onSelect,
  formatX = String,
  formatTick = formatX,
  formatValue = String,
  scale = "linear",
  height = "lg",
}: {
  /** Names the chart for a screen reader. */
  label: string;
  points: SeismographPoint[];
  aboveLabel: string;
  belowLabel: string;
  unknownLabel: string;
  /** Shown instead of the chart when there are no periods. */
  emptyLabel: string;
  /** Names the scrubber that picks a period. */
  selectionLabel: string;
  /** One line under the chart on how to read it. */
  note?: string;
  /** The `at` of the selected period; empty for none. */
  selectedAt?: string;
  onSelect?: (at: string) => void;
  /** A period's start as the tooltip and the scrubber name it, and the axis without a `formatTick`. */
  formatX?: (at: string) => string;
  /** A labelled period's start on the axis, where a shorter form will do: the day alone at midnight, else the hour. */
  formatTick?: (at: string) => string;
  formatValue?: (value: number) => string;
  scale?: "linear" | "sqrt" | "log";
  height?: "md" | "lg";
}) {
  const [frame, width] = useWidth<HTMLDivElement>();
  const reduced = useMedia("(prefers-reduced-motion: reduce)");

  const config: ChartConfig = {
    above: { label: aboveLabel, color: "var(--di-chart-series)" },
    below: { label: belowLabel, color: "var(--di-chart-compare)" },
    unknown: { label: unknownLabel, color: "var(--di-chart-muted-strong)" },
  };
  const traced = pulses(points);
  const maxAbove = Math.max(1, ...points.map((p) => p.above));
  const maxBelow = Math.max(1, ...points.map((p) => p.below));
  const labelledAt = new Set(labelledPeriods(points, width));
  const ticks = countTicks(maxAbove * 1.45, scale);
  const top = Math.max(maxAbove * 1.45, ticks.at(-1) ?? 0);
  const labelled = peaks(points, width < 600 ? 1 : 3);
  const selected = points.findIndex((p) => p.at === selectedAt);
  const describe = (p: SeismographPoint) =>
    `${formatX(p.at)}: ${aboveLabel} ${formatValue(p.above)}, ${belowLabel} ${formatValue(p.below)}, ${unknownLabel} ${formatValue(p.unknown ?? 0)}`;

  return (
    <div ref={frame} className={cx("di-seismograph", `di-seismograph-${height}`)}>
      {points.length === 0 ? (
        <p className="di-seismograph-empty">{emptyLabel}</p>
      ) : (
        <>
          <Chart label={label} config={config} className="di-seismograph-plot">
            <LineChart
              data={traced}
              margin={{ top: 40, right: 24, bottom: 24, left: 0 }}
              onClick={(state) => {
                const at = traced.find((p) => p.x === Number(state.activeLabel));
                if (at && onSelect) onSelect(points[at.index].at);
              }}
            >
              <CartesianGrid vertical={false} />
              <XAxis dataKey="x" type="number" domain={["dataMin", "dataMax"]} hide />
              <YAxis
                width={48}
                scale={scale === "log" ? "symlog" : scale}
                domain={[-maxBelow * 1.25, top]}
                ticks={ticks}
                tickFormatter={(v: number) => formatValue(Math.abs(v))}
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
              />
              <ReferenceLine y={0} stroke="var(--di-chart-baseline)" />
              <ChartTooltip
                animationDuration={reduced ? 0 : undefined}
                content={({ active, payload }) => {
                  const pulse = payload?.[0]?.payload as PulsePoint | undefined;
                  // Recharts takes new data a render late: a period under the pointer may be gone by now.
                  const p = pulse && points[pulse.index];
                  if (!p) return null;
                  return (
                    <ChartTooltipContent
                      active={active}
                      label={p.at}
                      formatLabel={(at) => formatX(String(at))}
                      formatValue={formatValue}
                      payload={[
                        { graphicalItemId: "above", dataKey: "above", value: p.above, color: "var(--color-above)" },
                        { graphicalItemId: "below", dataKey: "below", value: p.below, color: "var(--color-below)" },
                        {
                          graphicalItemId: "unknown",
                          dataKey: "unknown",
                          value: p.unknown ?? 0,
                          color: "var(--color-unknown)",
                        },
                      ]}
                    />
                  );
                }}
              />
              <Line
                type="monotone"
                dataKey="above"
                stroke="var(--color-above)"
                strokeWidth={1.8}
                dot={false}
                activeDot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="below"
                stroke="var(--color-below)"
                strokeWidth={1.4}
                dot={false}
                activeDot={false}
                isAnimationActive={false}
              />
              {points.map((p, index) =>
                labelledAt.has(index) ? (
                  <ReferenceDot
                    key={p.at}
                    x={Date.parse(p.at)}
                    // Under the lower trace, not on the zero line it dips through.
                    y={-maxBelow * 1.25}
                    r={2}
                    fill="var(--di-text-muted)"
                    stroke="none"
                    label={{
                      value: formatTick(p.at),
                      position: "bottom",
                      dy: 6,
                      // The first day starts at the plot's edge, clear of the count axis beside it.
                      ...(index === 0 ? { textAnchor: "start", dx: -2 } : {}),
                      className: "di-seismograph-tick",
                    }}
                  />
                ) : null,
              )}
              {labelled.map((index) => (
                <ReferenceDot
                  key={`peak-${points[index].at}`}
                  x={bucketMiddle(points, index)}
                  y={points[index].above}
                  r={2}
                  fill="var(--color-above)"
                  stroke="none"
                  label={{
                    value: formatValue(points[index].above),
                    position: "top",
                    dy: -6,
                    className: "di-seismograph-peak",
                  }}
                />
              ))}
              {selected >= 0 ? (
                <ReferenceLine
                  {...(labelled.includes(selected)
                    ? // A labelled peak keeps its figure clear: the selection stops at the dot beneath it.
                      {
                        segment: [
                          { x: bucketMiddle(points, selected), y: -maxBelow * 1.25 },
                          { x: bucketMiddle(points, selected), y: points[selected].above },
                        ],
                      }
                    : { x: bucketMiddle(points, selected) })}
                  stroke="var(--di-chart-highlight)"
                  strokeDasharray="3 3"
                />
              ) : null}
            </LineChart>
          </Chart>
          {onSelect ? (
            <Scrubber
              label={selectionLabel}
              points={points}
              selected={selected}
              valueText={selected >= 0 ? describe(points[selected]) : selectionLabel}
              onSelect={(index) => onSelect(points[index].at)}
            />
          ) : null}
          {note ? <p className="di-seismograph-note">{note}</p> : null}
        </>
      )}
    </div>
  );
}

function Scrubber({
  label,
  points,
  selected,
  valueText,
  onSelect,
}: {
  label: string;
  points: SeismographPoint[];
  selected: number;
  valueText: string;
  onSelect: (index: number) => void;
}) {
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const next = stepSelection(selected, points.length, event.key);
    if (next === null) return;
    event.preventDefault();
    onSelect(next);
  };
  const under = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return periodAt(points, (event.clientX - box.left) / box.width);
  };
  return (
    <div
      className="di-seismograph-scrubber di-hit"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={points.length - 1}
      aria-valuenow={Math.max(0, selected)}
      aria-valuetext={valueText}
      onKeyDown={onKeyDown}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        onSelect(under(event));
      }}
      onPointerMove={(event) => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const index = under(event);
        if (index !== selected) onSelect(index);
      }}
    >
      {selected >= 0 ? (
        <span className="di-seismograph-thumb" style={{ left: `${shareOf(points, selected) * 100}%` }} aria-hidden />
      ) : null}
    </div>
  );
}
