import { useEffect, useState } from "react";

type Answer = { value: string; at: number; ok: boolean };

/**
 * Copies `value` and says how it went: `copied` for a moment after each
 * press, `failed` until the next one where the browser refuses the
 * clipboard or has none (a page without https). The text in `from` is then
 * selected, so the reader's own copy key takes it. `at` counts the presses:
 * the key a live region renders its word under, so a second one is read too.
 */
export function useCopy(value: string, from: { readonly current: HTMLElement | null }) {
  const [answer, setAnswer] = useState<Answer>();
  useEffect(() => {
    if (!answer?.ok) return;
    const timer = setTimeout(() => setAnswer(undefined), 1600);
    return () => clearTimeout(timer);
  }, [answer]);
  const copy = async () => {
    const said = (ok: boolean) => setAnswer((last) => ({ value, ok, at: (last?.at ?? 0) + 1 }));
    try {
      await navigator.clipboard.writeText(value);
      said(true);
    } catch {
      if (from.current) getSelection()?.selectAllChildren(from.current);
      said(false);
    }
  };
  // A word about an earlier value says nothing about this one.
  const now = answer?.value === value ? answer : undefined;
  return { copied: now?.ok === true, failed: now?.ok === false, at: answer?.at ?? 0, copy };
}
