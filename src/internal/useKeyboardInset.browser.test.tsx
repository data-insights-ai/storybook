import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { useEffect } from "react";
import { useKeyboardInset, type KeyboardInset } from "./useKeyboardInset";

/** The keyboard's height here, about a phone's. */
const keyboard = 300;

/** A visual viewport the test shortens and moves, in place of the browser's, which no test can open a keyboard in. */
class SimulatedViewport extends EventTarget {
  width = window.innerWidth;
  height = window.innerHeight;
  offsetTop = 0;
  offsetLeft = 0;
  pageTop = 0;
  pageLeft = 0;
  scale = 1;
  onresize = null;
  onscroll = null;
  onscrollend = null;
}

const screenHeight = window.innerHeight;
const saved = {
  viewport: Object.getOwnPropertyDescriptor(window, "visualViewport"),
  innerHeight: Object.getOwnPropertyDescriptor(window, "innerHeight"),
  matchMedia: Object.getOwnPropertyDescriptor(window, "matchMedia"),
};
const matchMedia = window.matchMedia.bind(window);
let viewport: SimulatedViewport;
let innerHeight: number;
/** The page runs as a Home Screen app: `display-mode: standalone` matches. */
let homeScreen: boolean;
/** Safari's own word for a Home Screen app, the only one without a manifest. */
let navigatorStandalone: boolean;
/** The device is worked with a finger. */
let touch: boolean;
let root: Root | undefined;
let seen: KeyboardInset;

function Probe() {
  const inset = useKeyboardInset();
  useEffect(() => {
    seen = inset;
  });
  return <textarea aria-label="Reply" />;
}

beforeEach(() => {
  viewport = new SimulatedViewport();
  innerHeight = screenHeight;
  homeScreen = false;
  touch = true;
  navigatorStandalone = false;
  Object.defineProperty(navigator, "standalone", { configurable: true, get: () => navigatorStandalone });
  Object.defineProperty(window, "visualViewport", { configurable: true, get: () => viewport });
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: (query: string) => {
      const simulated = new Map([
        ["(display-mode: standalone)", homeScreen],
        ["(pointer: coarse)", touch],
      ]).get(query);
      return simulated === undefined ? matchMedia(query) : { ...matchMedia(query), matches: simulated };
    },
  });
  Object.defineProperty(window, "innerHeight", { configurable: true, get: () => innerHeight });
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() => root!.render(<Probe />));
});

afterEach(() => {
  flushSync(() => root?.unmount());
  root = undefined;
  document.body.replaceChildren();
  delete (navigator as unknown as Record<string, unknown>).standalone;
  for (const [name, descriptor] of Object.entries(saved))
    if (descriptor) Object.defineProperty(window, name, descriptor);
    else delete (window as unknown as Record<string, unknown>)[name];
});

const field = () => document.querySelector("textarea")!;
const rootStyle = (name: string) => document.documentElement.style.getPropertyValue(name);

/** The visual viewport takes this height and top, as a keyboard or iOS's scrolling to a field leaves it. */
function resize(height: number, offsetTop = 0) {
  viewport.height = height;
  viewport.offsetTop = offsetTop;
  viewport.dispatchEvent(new Event("resize"));
}

/** The screen's width upright, which is its height once the phone is turned. */
const across = window.innerWidth;

/** The phone is turned: the visual viewport is as wide as the screen was tall, the window as tall as it was wide. */
function turn() {
  viewport.width = screenHeight;
  innerHeight = across;
}

/** Two frames, after which a focus has been measured. */
const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));

/** The keyboard comes in over a focused field; a Home Screen app shrinks the window with it. */
function openKeyboard(standalone: boolean, offsetTop = 0) {
  field().focus();
  if (standalone) innerHeight = screenHeight - keyboard;
  resize(screenHeight - keyboard, offsetTop);
}

test("an installed desktop app whose window is made shorter while typing has no keyboard", async () => {
  homeScreen = true;
  touch = false;
  openKeyboard(true);
  await expect.poll(() => seen.height).toBe(screenHeight - keyboard);
  expect(seen.open).toBe(false);
  expect(rootStyle("--di-keyboard-inset")).toBe("0px");
});

describe.each([
  { mode: "a Safari tab, whose window keeps its height", standalone: false },
  { mode: "a Home Screen app, whose window shrinks with the keyboard", standalone: true },
  { mode: "a Home Screen app without a manifest", standalone: true, manifest: false },
])("in $mode", ({ standalone, manifest = true }) => {
  beforeEach(() => {
    homeScreen = standalone && manifest;
    navigatorStandalone = standalone;
  });

  test("the keyboard is in over a focused field and its inset is its height", async () => {
    openKeyboard(standalone);
    await expect.poll(() => seen.open).toBe(true);
    expect(seen.inset).toBe(keyboard);
    expect(document.documentElement.hasAttribute("data-keyboard")).toBe(true);
    expect(rootStyle("--di-keyboard-inset")).toBe(`${keyboard}px`);
  });

  test("a visible part moved down to show the field leaves the keyboard's inset as it is, its top and height exact", async () => {
    openKeyboard(standalone, 120);
    await expect.poll(() => seen.open).toBe(true);
    expect(seen.inset).toBe(keyboard - 120);
    expect(rootStyle("--di-visible-top")).toBe("120px");
    expect(rootStyle("--di-visible-height")).toBe(`${screenHeight - keyboard}px`);
  });

  test("a visible part left short after the keyboard went and the field was left is no keyboard (iOS 26)", async () => {
    openKeyboard(standalone, 40);
    await expect.poll(() => seen.open).toBe(true);
    field().blur();
    await expect.poll(() => seen.open).toBe(false);
    expect(seen.inset).toBe(0);
    expect(document.documentElement.hasAttribute("data-keyboard")).toBe(false);
    expect(rootStyle("--di-keyboard-inset")).toBe("0px");
    expect(rootStyle("--di-visible-top")).toBe("40px");
    expect(rootStyle("--di-visible-height")).toBe(`${screenHeight - keyboard}px`);
  });

  test("a visible part left short after the keyboard went, then turned, is no keyboard at the next focus (iOS 26)", async () => {
    openKeyboard(standalone);
    await expect.poll(() => seen.open).toBe(true);
    field().blur();
    innerHeight = screenHeight;
    await expect.poll(() => seen.open).toBe(false);
    turn();
    resize(across - keyboard);
    await expect.poll(() => seen.height).toBe(across - keyboard);
    field().focus();
    await frames();
    expect(seen.open).toBe(false);
    expect(document.documentElement.hasAttribute("data-keyboard")).toBe(false);
    // A keyboard that does come in takes the visible part further down.
    resize(across - keyboard - 200);
    await expect.poll(() => seen.open).toBe(true);
  });
});

test("a Home Screen app that had the whole screen as it started counts the keyboard without the status bar", async () => {
  homeScreen = true;
  resize(screenHeight + 62);
  await expect.poll(() => seen.height).toBe(screenHeight + 62);
  resize(screenHeight);
  await expect.poll(() => seen.height).toBe(screenHeight);
  openKeyboard(false);
  await expect.poll(() => seen.open).toBe(true);
  expect(seen.inset).toBe(keyboard);
});

test("in a Safari tab a keyboard kept in through a turn still counts", async () => {
  openKeyboard(false);
  await expect.poll(() => seen.open).toBe(true);
  turn();
  resize(across - keyboard);
  await expect.poll(() => seen.height).toBe(across - keyboard);
  expect(seen.open).toBe(true);
  expect(seen.inset).toBe(keyboard);
});

test("a shorter visible part with no field focused is the browser's bars, not a keyboard", async () => {
  resize(screenHeight - keyboard);
  await expect.poll(() => seen.height).toBe(screenHeight - keyboard);
  expect(seen.open).toBe(false);
  expect(seen.inset).toBe(0);
});

test("a field that took the focus is no keyboard until the visible part shortens", async () => {
  field().focus();
  resize(screenHeight - 100);
  await expect.poll(() => seen.height).toBe(screenHeight - 100);
  expect(seen.open).toBe(false);
  resize(screenHeight - keyboard);
  await expect.poll(() => seen.open).toBe(true);
});

test("a pinch-zoomed page has no keyboard", async () => {
  field().focus();
  viewport.scale = 2;
  viewport.width = window.innerWidth / 2;
  resize(screenHeight / 2);
  await expect.poll(() => seen.height).toBe(screenHeight / 2);
  expect(seen.open).toBe(false);
});

test("turning the phone measures the visible part anew", async () => {
  turn();
  resize(across);
  await expect.poll(() => seen.height).toBe(across);
  field().focus();
  resize(across - 200);
  await expect.poll(() => seen.open).toBe(true);
  expect(seen.inset).toBe(200);
});

test("a desktop window made shorter while typing is no keyboard", async () => {
  field().focus();
  await frames();
  innerHeight = screenHeight - keyboard;
  resize(screenHeight - keyboard);
  expect(seen.open).toBe(false);
  expect(rootStyle("--di-keyboard-inset")).toBe("0px");
});
