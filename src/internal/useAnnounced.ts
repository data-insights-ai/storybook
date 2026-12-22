import { useEffect, useState } from "react";

/**
 * For a `status` that arrives with its text. Screen readers announce what changes in a live region they already know,
 * so the text is kept from them (`aria-hidden`) until the region stands: `false` at first, `true` a moment later.
 */
export function useAnnounced(): boolean {
  const [stands, setStands] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setStands(true), 100);
    return () => clearTimeout(timer);
  }, []);
  return stands;
}
