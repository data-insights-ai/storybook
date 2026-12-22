import { useLayoutEffect, useState, type RefObject } from "react";

/** The fieldsets around `el` that can switch it off; what stands in a fieldset's first legend stays usable, as in HTML. */
function fieldsetsOf(el: Element): HTMLFieldSetElement[] {
  const around: HTMLFieldSetElement[] = [];
  for (let at = el.closest("fieldset"); at; at = at.parentElement?.closest("fieldset") ?? null) {
    const legend = [...at.children].find((child) => child.tagName === "LEGEND");
    if (!legend?.contains(el)) around.push(at);
  }
  return around;
}

/** Whether a `<fieldset disabled>` around the element switches it off: the browser does that for native controls only. */
export function useFieldsetDisabled(ref: RefObject<HTMLElement | null>): boolean {
  const [disabled, setDisabled] = useState(false);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const around = fieldsetsOf(ref.current);
    const read = () => setDisabled(around.some((fieldset) => fieldset.disabled));
    read();
    const observer = new MutationObserver(read);
    for (const fieldset of around) observer.observe(fieldset, { attributeFilter: ["disabled"] });
    return () => observer.disconnect();
  }, [ref]);
  return disabled;
}
