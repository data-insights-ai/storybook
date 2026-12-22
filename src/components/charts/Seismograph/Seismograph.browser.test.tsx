import { afterEach, expect, test, vi } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "../../../styles/styles.css";
import { Seismograph, type SeismographPoint } from "./Seismograph";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

const day = (n: number, above = 10): SeismographPoint => ({
  at: new Date(Date.UTC(2026, 9, n)).toISOString(),
  above,
  below: 2,
});
const days = (count: number) => Array.from({ length: count }, (_, i) => day(i + 1, 10 + (i % 7)));

function mount(width: number) {
  const host = document.createElement("div");
  host.style.width = `${width}px`;
  document.body.append(host);
  root = createRoot(host);
  const draw = (points: SeismographPoint[], onSelect?: (at: string) => void, selectedAt?: string) =>
    flushSync(() =>
      root!.render(
        <Seismograph
          label="Records"
          points={points}
          aboveLabel="Priority"
          belowLabel="Other"
          unknownLabel="Unknown"
          emptyLabel="None"
          selectionLabel="Inspect a day"
          onSelect={onSelect}
          selectedAt={selectedAt}
          height="lg"
        />,
      ),
    );
  return { host, draw };
}

const press = (type: string, x: number, y: number, init: PointerEventInit = {}) =>
  new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1, buttons: 1, ...init });

test("the tooltip survives periods that shrink under the pointer", async () => {
  const { host, draw } = mount(800);
  draw(days(30));
  await expect.poll(() => host.querySelector(".recharts-line-curve")).not.toBeNull();
  const plot = host.querySelector(".recharts-wrapper")!;
  const box = plot.getBoundingClientRect();
  const at = { bubbles: true, clientX: box.right - 60, clientY: box.top + box.height / 2 };
  plot.dispatchEvent(new MouseEvent("mouseover", at));
  plot.dispatchEvent(new MouseEvent("mousemove", at));
  await expect.poll(() => host.querySelector(".di-chart-tip")).not.toBeNull();
  expect(() => draw(days(5))).not.toThrow();
  expect(host.querySelector(".di-seismograph")).not.toBeNull();
});

test("a chart that starts empty is measured once its periods arrive", async () => {
  const { host, draw } = mount(320);
  draw([]);
  draw(days(30));
  await expect.poll(() => host.querySelectorAll(".di-seismograph-tick").length).toBeGreaterThan(0);
  await expect.poll(() => host.querySelectorAll(".di-seismograph-tick").length).toBeLessThanOrEqual(2);
});

test("the scrubber lies under the periods, which stand by time", async () => {
  const picked = vi.fn();
  const { host, draw } = mount(800);
  const points = [day(1), { ...day(2), until: day(3).at }, { ...day(10), until: day(11).at }];
  draw(points, picked, points[1]!.at);
  await expect.poll(() => host.querySelector(".recharts-reference-line line")).not.toBeNull();
  const line = host.querySelector(".recharts-reference-line line[stroke='var(--di-chart-highlight)']")!;
  const thumb = host.querySelector(".di-seismograph-thumb")!.getBoundingClientRect();
  const x = line.getBoundingClientRect().left;
  await expect.poll(() => Math.abs(thumb.left + thumb.width / 2 - x)).toBeLessThan(1.5);
  const track = host.querySelector("[role=slider]")!.getBoundingClientRect();
  host.querySelector("[role=slider]")!.dispatchEvent(press("pointerdown", x, track.top + 4));
  expect(picked).toHaveBeenLastCalledWith(points[1]!.at);
});

test("the scrubber takes the main button only and follows a drag", () => {
  const picked = vi.fn();
  const { host, draw } = mount(800);
  draw(days(10), picked);
  const slider = host.querySelector<HTMLElement>("[role=slider]")!;
  slider.setPointerCapture = () => {};
  slider.hasPointerCapture = () => true;
  const { left, right, top } = slider.getBoundingClientRect();
  slider.dispatchEvent(press("pointerdown", left + 5, top + 4, { button: 2, buttons: 2 }));
  expect(picked).not.toHaveBeenCalled();
  slider.dispatchEvent(press("pointerdown", left + 5, top + 4));
  expect(picked).toHaveBeenLastCalledWith(day(1).at);
  slider.dispatchEvent(press("pointermove", right - 5, top + 4));
  expect(picked).toHaveBeenLastCalledWith(day(10).at);
});

test("on a phone the large chart is lower, with no container around it", () => {
  const { host, draw } = mount(320);
  draw(days(5));
  expect(host.querySelector(".di-chart-plot")!.getBoundingClientRect().height).toBe(280);
});
