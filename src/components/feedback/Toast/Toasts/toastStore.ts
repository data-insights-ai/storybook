import { useSyncExternalStore } from "react";

export type ToastMessage = {
  title: string;
  body?: string;
  auditId?: string;
  /** One follow-up, such as “View record”. Never an undo. */
  action?: { label: string; onClick: () => void };
  /** A file the action produced, offered for download. */
  download?: { label: string; href: string };
};

type Shown = ToastMessage & { id: number };

/** The longest a browser's timer counts; past it, it would end at once. */
const longest = 2 ** 31 - 1;
let visibleMs = 6000;
const listeners = new Set<() => void>();
let current: Shown | undefined;
let next = 1;
let timer: ReturnType<typeof setTimeout> | undefined;
let heldId: number | undefined;

function emit() {
  for (const listener of listeners) listener();
}

function schedule() {
  clearTimeout(timer);
  const leaves = current && heldId !== current.id && visibleMs <= longest;
  timer = leaves ? setTimeout(dismissToast, visibleMs) : undefined;
}

/**
 * Shows a receipt; a new one replaces the one shown. Callable outside React,
 * from a mutation's success.
 */
export function toast(message: ToastMessage) {
  current = { ...message, id: next++ };
  heldId = undefined;
  schedule();
  emit();
}

/** How long a receipt stays before it leaves on its own, in milliseconds (`Toasts duration`); with `Infinity` it stays until it is dismissed. */
export function setToastDuration(ms: number) {
  visibleMs = ms;
  schedule();
}

export function dismissToast() {
  current = undefined;
  heldId = undefined;
  schedule();
  emit();
}

/** Dismisses receipt `id`, not one that took its place meanwhile. */
export function dismissReceipt(id: number) {
  if (current?.id === id) dismissToast();
}

/** While the reader points at, focuses or has tapped receipt `id` it stays (WCAG 2.2.1); a word about an older receipt changes nothing. */
export function holdToast(id: number, hold: boolean) {
  if (current?.id !== id) return;
  heldId = hold ? id : undefined;
  schedule();
}

export const currentToast = (): Shown | undefined => current;

export function useCurrentToast(): Shown | undefined {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    currentToast,
    () => undefined,
  );
}
