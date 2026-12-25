import { useEffect, useInsertionEffect, useRef, useState } from "react";

/** Asks for the next page; the promise settles once the list has been read, with the page or without it. */
export type LoadPage = () => void | Promise<unknown>;

/* On the page, the next page is asked for while the end of the loaded rows is this far below the viewport. */
const ahead = "0px 0px 800px 0px";

/* A settled promise's rows are drawn just after it. */
const drawn = 100;
/* Without a promise, a page not being loaded for this long is not on its way: nobody loads it, or it was cancelled. */
const unheard = 1000;

/* Calls `over` once the page asked for should be there: the list has been read, or nobody has said it is being read. */
export function whenOver(reply: void | Promise<unknown>, over: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let dropped = false;
  const wait = (ms: number) => {
    if (!dropped) timer = setTimeout(over, ms);
  };
  if (reply instanceof Promise) {
    const settled = () => wait(drawn);
    reply.then(settled, settled);
  } else wait(unheard);
  return () => {
    dropped = true;
    clearTimeout(timer);
  };
}

/*
 * Asks for the next page near the end of the list. A page is over when its promise has settled, or, without one, when
 * nothing has been loading for a while. One that is over without a row more is asked for once again: a live update
 * may have cancelled it, before or after it was shown as loading. Then it is left to the reader.
 */
export function useNearEnd({
  hasMore,
  loadingMore,
  keys,
  onLoadMore,
  framed,
  nearInFrame,
  memoryKey,
}: {
  hasMore: boolean;
  loadingMore: boolean;
  keys: string[];
  onLoadMore: LoadPage;
  framed: boolean;
  /** A framed register's view is near its end; on the page the footer is watched instead. */
  nearInFrame: boolean;
  memoryKey: string | undefined;
}) {
  const [target, setTarget] = useState<Element | null>(null);
  const [onPage, setNear] = useState(false);
  const near = framed ? nearInFrame : onPage;
  const load = useRef(onLoadMore);
  useInsertionEffect(() => {
    load.current = onLoadMore;
  });
  useEffect(() => {
    if (!target || framed) return;
    const observer = new IntersectionObserver((seen) => setNear(seen.at(-1)?.isIntersecting ?? false), {
      rootMargin: ahead,
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [target, framed]);
  const loaded = keys.length;
  /* The page asked for, with the register as it was then; and the register as it was when a page did not arrive: a stall holds while nothing changed. */
  const asked = useRef<Asked | null>(null);
  const [stall, setStall] = useState<Stall | null>(null);
  const stalled =
    stall !== null && stall.loaded === loaded && stall.hasMore === hasMore && stall.memoryKey === memoryKey;
  /* The page asked for last, and whether it is over: only then is it judged, with the rows there are. */
  const [watched, setWatched] = useState<{ page: Asked; over: boolean } | null>(null);
  const ask = (last: boolean) => {
    const page: Asked = { loaded, first: keys[0], memoryKey, last, reading: false };
    asked.current = page;
    setWatched({ page, over: false });
    const reply = load.current();
    if (!(reply instanceof Promise)) return;
    page.reading = true;
    whenOver(reply, () => {
      page.reading = false;
      setWatched((now) => (now?.page === page ? { page, over: true } : now));
    });
  };
  // An observer reports changes only; a short page can leave the end in reach, so each page checks again.
  useEffect(() => {
    if (loadingMore) return;
    const page = asked.current;
    // Another query, or rows that do not hold the old first one, is another list: the page was not for it.
    const same = page?.memoryKey === memoryKey && (page?.first === undefined || keys.includes(page.first));
    if (page && same && hasMore) {
      if (page.reading) return;
      if (loaded <= page.loaded) {
        if (watched?.page !== page) return;
        if (!watched.over) return whenOver(undefined, () => setWatched({ page, over: true }));
        if (!page.last) {
          // eslint-disable-next-line react-hooks/set-state-in-effect -- asking again also watches the page asked for
          if (near) ask(true);
          return;
        }
        asked.current = null;
        setStall({ loaded, hasMore, memoryKey });
        return;
      }
    }
    asked.current = null;
    if (near && hasMore && !stalled) ask(false);
    // The keys are a new array with every render of the caller; what they change here is their number and the list.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a page is judged when it is over or the list changes, not at each render
  }, [near, hasMore, loadingMore, loaded, stalled, memoryKey, watched]);
  const retry = () => {
    // The stall holds until a page arrives, so the button stays where the reader pressed it.
    if (!asked.current?.reading) ask(true);
  };
  return { target: setTarget, stalled, retry };
}

/* `last`: not asked for again by itself. `reading`: its promise has not settled. */
type Asked = {
  loaded: number;
  first: string | undefined;
  memoryKey: string | undefined;
  last: boolean;
  reading: boolean;
};
type Stall = { loaded: number; hasMore: boolean; memoryKey: string | undefined };
