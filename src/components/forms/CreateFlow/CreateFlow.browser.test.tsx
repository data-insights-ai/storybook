import { afterEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import type { ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "../../../styles/styles.css";
import { CreateFlow } from "./CreateFlow";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

function show(node: ReactNode, width = "480px") {
  const host = document.createElement("div");
  host.style.width = width;
  document.body.append(host);
  root = createRoot(host);
  flushSync(() => root!.render(node));
  return host;
}

test("a done step is not left while the flow saves", async () => {
  let back = 0;
  const flow = (busy: boolean) => (
    <CreateFlow
      label="Steps"
      steps={["Type", "Details", "Review"]}
      step={2}
      stateLabels={{ done: "done", current: "current step", upcoming: "upcoming" }}
      backLabel="Back"
      nextLabel="Next"
      submitLabel="Create"
      busy={busy}
      onBack={() => (back += 1)}
      onNext={() => {}}
      onSubmit={() => {}}
    >
      <p>Everything is ready.</p>
    </CreateFlow>
  );
  const host = show(flow(true));
  (host.querySelector("ol button") as HTMLButtonElement | null)?.click();
  expect(back).toBe(0);
  flushSync(() => root!.render(flow(false)));
  await userEvent.click(host.querySelector("ol button")!);
  expect(back).toBe(2);
});
