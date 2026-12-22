import { afterEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { useState, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "../../../../styles/styles.css";
import { FileField } from "./FileField";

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

type Props = Partial<Parameters<typeof FileField>[0]>;
const changes: (File | undefined)[] = [];
const pem = new File(["a"], "collector.pem");
const crt = new File(["b"], "relay.crt");

function field(props: Props) {
  return (
    <FileField
      id="certificate"
      label="Certificate"
      file={undefined}
      onFileChange={(file) => changes.push(file)}
      accept=".pem,.crt"
      dropLabel="Drop a certificate here"
      chooseLabel="Choose file"
      emptyLabel="No file chosen"
      clearLabel="Remove file"
      wrongTypeLabel="Choose a .pem or .crt file."
      tooLargeLabel="This file is too large."
      {...props}
    />
  );
}

function drag(type: string, target: Element, file?: File, relatedTarget?: Element) {
  const dataTransfer = new DataTransfer();
  if (file) dataTransfer.items.add(file);
  const event = new DragEvent(type, { dataTransfer, relatedTarget, bubbles: true, cancelable: true });
  flushSync(() => target.dispatchEvent(event));
  return event;
}

afterEach(() => {
  changes.length = 0;
});

test("a file dropped on the chosen file's row replaces it", () => {
  const row = show(field({ file: pem })).querySelector(".di-file-row")!;
  expect(drag("dragover", row, crt).defaultPrevented).toBe(true);
  expect(drag("drop", row, crt).defaultPrevented).toBe(true);
  expect(changes).toEqual([crt]);
});

test("a drop without a file changes nothing", () => {
  drag("drop", show(field({})).querySelector(".di-file-drop")!);
  expect(changes).toEqual([]);
});

test("every file fits */*", () => {
  drag("drop", show(field({ accept: "*/*" })).querySelector(".di-file-drop")!, crt);
  expect(changes).toEqual([crt]);
});

test("a refusal is an alert, and leaves with the file or hint it was about", () => {
  const host = show(field({}));
  drag("drop", host.querySelector(".di-file-drop")!, new File(["x"], "notes.txt"));
  expect(host.querySelector("[role=alert]")?.textContent).toBe("Choose a .pem or .crt file.");
  flushSync(() => root!.render(field({ file: pem })));
  expect(host.querySelector("[role=alert]")).toBeNull();
  expect(host.querySelector("[data-invalid]")).toBeNull();
});

test("the drag look stays while the file moves over what is in the area", async () => {
  const area = show(field({})).querySelector(".di-file-drop")!;
  const dragging = () => area.classList.contains("is-dragging");
  drag("dragover", area, crt);
  await expect.poll(dragging).toBe(true);
  drag("dragleave", area, crt, area.querySelector("button")!);
  await new Promise((done) => setTimeout(done, 50));
  expect(dragging()).toBe(true);
  drag("dragleave", area, crt, document.body);
  await expect.poll(dragging).toBe(false);
});

test("a file set later takes no focus from another control", async () => {
  function Page() {
    const [file, setFile] = useState<File>();
    return (
      <>
        {field({ file })}
        <button onClick={() => setTimeout(() => flushSync(() => setFile(pem)), 0)}>Load</button>
      </>
    );
  }
  const host = show(<Page />);
  host.querySelector<HTMLButtonElement>(".di-file-drop button")!.focus();
  // The caller hears of this file and does not take it.
  drag("drop", host.querySelector(".di-file-drop")!, crt);
  const load = [...host.querySelectorAll("button")].at(-1)!;
  await userEvent.click(load);
  await expect.poll(() => host.querySelector(".di-file-row")).not.toBeNull();
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  expect(document.activeElement).toBe(load);
});
