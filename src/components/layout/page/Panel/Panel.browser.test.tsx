import { afterEach, expect, test } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "../../../../styles/styles.css";
import { Panel, PanelStatus } from "./Panel";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
});

function mount() {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  return host;
}

test("a slot that comes and goes before the body leaves the body as it is", () => {
  const host = mount();
  const show = (status: boolean) =>
    flushSync(() =>
      root!.render(
        <Panel title="Retention">
          {status ? <PanelStatus>unsaved</PanelStatus> : null}
          <input aria-label="Days" />
        </Panel>,
      ),
    );
  show(false);
  const field = host.querySelector("input")!;
  field.value = "90";
  show(true);
  expect(host.querySelector("input")).toBe(field);
  expect(host.querySelector(".di-panel-status")?.textContent).toBe("unsaved");
});

test("a body that is left out takes no row", () => {
  const host = mount();
  flushSync(() => root!.render(<Panel title="Retention">{false}</Panel>));
  expect(host.querySelector(".di-panel-content")).toBeNull();
});
