import { useMemo } from "react";
import type { NetworkGraphNode } from "../../layout/graph";
import { ZOOM_STEP, type Box } from "../../../view";
import { inSteps, type Drawn, type LabelSize, type Line } from "./boxes";
import { placeLabels, type Labels, type Scene } from "./placeLabels";

/** What is drawn at a zoom, measured from the layout's origin. */
export type Drawing<L extends Line> = { drawn: Drawn; lines: Map<string, L> };

/**
 * The labels of the fitted view. Their places are found for nodes of their
 * kind's usual size and for texts in coarse steps, and then taken over for
 * what is really drawn: when a weight or a count changes, a label stays where
 * it is unless it no longer fits there.
 */
export function placeAtHome(
  scene: Omit<Scene, "drawn" | "lines">,
  drawn: Pick<Scene, "drawn" | "lines">,
  usual: Pick<Scene, "drawn" | "lines">,
): Labels {
  const sizes = new Map([...scene.sizes].map(([id, size]) => [id, inSteps(size)]));
  return placeLabels({ ...scene, ...drawn }, placeLabels({ ...scene, ...usual, sizes }));
}

/**
 * The labels at the zoom `k`. They are arranged for the fitted view, `home`,
 * and from there once per step of the zoom, each step keeping the places of
 * the one before it, so a name does not jump about while the reader zooms.
 * Panning places nothing anew.
 */
export function useNodeLabels<L extends Line>(
  nodes: NetworkGraphNode[],
  sizes: Map<string, LabelSize>,
  drawingAt: (k: number, usual?: boolean) => Drawing<L>,
  home: { k: number; frame: Box },
  k: number,
): { scene: Omit<Scene, "lines"> & Drawing<L>; labels: Labels } {
  const { left, top, right, bottom } = home.frame;
  const arranged = useMemo(() => {
    const known = new Map<number, Labels>();
    const frame = { left, top, right, bottom };
    const at = (step: number): Labels => {
      let labels = known.get(step);
      if (!labels) {
        labels =
          step === 0
            ? placeAtHome({ nodes, sizes, frame }, drawingAt(home.k), drawingAt(home.k, true))
            : placeLabels({ nodes, sizes, ...drawingAt(home.k * ZOOM_STEP ** step) }, at(step - Math.sign(step)));
        known.set(step, labels);
      }
      return labels;
    };
    return at;
  }, [nodes, sizes, drawingAt, home.k, left, top, right, bottom]);
  return useMemo(() => {
    const steps = Math.log(k / home.k) / Math.log(ZOOM_STEP);
    const whole = Math.round(steps);
    const scene = { nodes, sizes, ...drawingAt(k), frame: k === home.k ? { left, top, right, bottom } : undefined };
    if (Math.abs(steps - whole) < 1e-6) return { scene, labels: arranged(whole) };
    return { scene, labels: placeLabels(scene, arranged(Math.trunc(steps)), true) };
  }, [arranged, nodes, sizes, drawingAt, home.k, left, top, right, bottom, k]);
}
