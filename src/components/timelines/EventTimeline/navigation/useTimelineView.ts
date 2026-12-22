import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BAR_PX, bucketFor } from "../../scale";
import { clampSpan, covers, sameSpan, widthOf, type Span } from "../../scale";

// Long enough that a scroll or a pinch settles before the caller is asked to load again.
const SETTLE_MS = 350;
const HISTORY = 30;

export type TimelineNavigation = {
  /** Everything there is to see. */
  bounds: Span;
  /** What is in view right now, while the reader zooms and pans. */
  view: Span;
  /** The bucket width the bars of `view` should have, so each is about three pixels. */
  bucketMs: number;
  /** The bucket width for the overview, which always shows `bounds`. */
  overviewBucketMs: number;
  plotWidth: number;
  canGoBack: boolean;
  change: (next: Span, record: boolean) => void;
  back: () => void;
  measure: (plotWidth: number) => void;
};

/**
 * The view an `EventTimeline` shows, and the way back through it.
 *
 * `selected` is the view the caller stands for — a filter elsewhere on the
 * page, say — or `null` for all of `bounds`. When it changes, the view
 * follows. When only `bounds` changes, as while a record grows, the reader's
 * view stays where it is, or keeps showing everything. When the reader moves the view and it rests, `onSettle` reports
 * it, or `null` once it covers everything again. A view that only follows
 * `selected` is never reported back, so a selection wider than `bounds`
 * does not return as "everything".
 */
export function useTimelineView({
  bounds,
  selected,
  onSettle,
}: {
  bounds: Span;
  selected: Span | null;
  onSettle: (view: Span | null) => void;
}): TimelineNavigation {
  const target = useMemo(() => (selected ? clampSpan(selected, bounds) : bounds), [selected, bounds]);
  const [view, setView] = useState(target);
  const [past, setPast] = useState<Span[]>([]);
  const [synced, setSynced] = useState({ target, selected });
  const [sent, setSent] = useState(target);
  const [plotWidth, measure] = useState(0);

  const latest = useRef({ onSettle, bounds });
  useLayoutEffect(() => {
    latest.current = { onSettle, bounds };
  });

  const remember = (current: Span) => {
    const top = past.at(-1);
    if (!top || !sameSpan(top, current)) {
      setPast((p) => [...p, current].slice(-HISTORY));
    }
  };

  const picked = !(selected && synced.selected ? sameSpan(selected, synced.selected) : selected === synced.selected);
  if (picked || !sameSpan(target, synced.target)) {
    setSynced({ target, selected });
    if (picked) {
      setSent(target);
      if (!sameSpan(target, view)) {
        remember(view);
        setView(target);
      }
    } else {
      // The same object while nothing moves: a new one would start the wait to settle again.
      const follow = (span: Span) => {
        const kept = sameSpan(span, synced.target) ? target : clampSpan(span, bounds);
        return sameSpan(kept, span) ? span : kept;
      };
      setSent(follow(sent));
      setView(follow(view));
    }
  }

  // Whether, not what: a record that grows moves `sent` along and must not start the wait again.
  const unsettled = !sameSpan(view, sent);
  useEffect(() => {
    if (!unsettled) {
      return;
    }
    const timer = setTimeout(() => {
      const { onSettle: settle, bounds } = latest.current;
      const whole = covers(view, bounds);
      setSent(whole ? bounds : view);
      if (whole) {
        setView(bounds);
      }
      settle(whole ? null : view);
    }, SETTLE_MS);
    return () => clearTimeout(timer);
  }, [view, unsettled]);

  // The last step that shows anything else: a move that changed nothing is none.
  const last = past.findLastIndex((span) => !sameSpan(clampSpan(span, bounds), view));

  return {
    bounds,
    view,
    plotWidth,
    bucketMs: bucketFor(widthOf(view), plotWidth || BAR_PX),
    overviewBucketMs: bucketFor(widthOf(bounds), plotWidth || BAR_PX),
    canGoBack: last >= 0,
    change: (next, record) => {
      if (record) {
        remember(view);
      }
      setView(clampSpan(next, bounds));
    },
    back: () => {
      if (last < 0) return;
      setView(clampSpan(past[last], bounds));
      setPast(past.slice(0, last));
    },
    measure,
  };
}
