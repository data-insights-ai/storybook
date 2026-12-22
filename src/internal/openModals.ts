import { useSyncExternalStore } from "react";

/** The modal dialogs open now, the topmost last. All else on the page is inert under them. */
let open: readonly HTMLElement[] = [];
const listeners = new Set<() => void>();

function set(next: readonly HTMLElement[]) {
  open = next;
  for (const listener of listeners) listener();
}

/** Counts `dialog` as open until the returned function is called. */
export function holdModal(dialog: HTMLElement): () => void {
  set([...open, dialog]);
  return () => set(open.filter((other) => other !== dialog));
}

/** The topmost open modal dialog: what has to be seen and pressed over it stands in it. */
export function useTopModal(): HTMLElement | undefined {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => open.at(-1),
    () => undefined,
  );
}
