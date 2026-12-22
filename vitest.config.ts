import { existsSync } from "node:fs";
import { availableParallelism } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type TestProjectInlineConfiguration } from "vitest/config";
import type { BrowserCommand } from "vitest/node";
import { playwright } from "@vitest/browser-playwright";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";

const dirname = path.dirname(fileURLToPath(import.meta.url));

/* The real pointer off the page: a story never starts under the hover an earlier one left (vitest.pointer.setup.ts). */
const parkPointer: BrowserCommand<[]> = async ({ page }) => {
  await page.mouse.move(-1, -1);
};

/*
 * Every browser project has its own Chromium, and all of them run at once. Left to Vitest each would open a page per
 * core, eight times the cores in all: under that load a click waited seconds for a frame and stories ran into their
 * timeout. The cores are shared out instead, at least one page per project (one each on a four-core CI runner).
 * A machine short of memory sets TEST_PAGES in its gitignored .env.local: one project runs at a time, on that many pages.
 */
const localEnv = path.join(dirname, ".env.local");
if (existsSync(localEnv)) process.loadEnvFile(localEnv);
const pages = Number(process.env.TEST_PAGES);
const BROWSER_PROJECTS = 8;
const share = Math.max(1, Math.round(availableParallelism() / BROWSER_PROJECTS));
const paced = (order: number) =>
  pages > 0 ? { maxWorkers: pages, sequence: { groupOrder: order } } : { maxWorkers: share };

// A fresh object per project: Vitest names the instances after the project that owns them. `touch` gives the page a coarse pointer.
const chromium = (touch = false) => ({
  enabled: true,
  headless: true,
  provider: playwright(touch ? { contextOptions: { hasTouch: true } } : {}),
  instances: [{ browser: "chromium" as const }],
});

type Check = "focus" | "contrast" | "surfaces" | "targets";

const checkFiles: Record<Check, string[]> = {
  focus: ["./.storybook/tests/focus/vitest.setup.ts"],
  contrast: ["./.storybook/tests/contrast/vitest.setup.ts"],
  surfaces: ["./.storybook/tests/surfaces/spacing.setup.ts", "./.storybook/tests/surfaces/vitest.setup.ts"],
  targets: ["./.storybook/tests/targets/vitest.setup.ts"],
};

/**
 * A test matrix: each check runs in the passes where it can find something. The default pass (light, desk, comfortable)
 * runs every check and axe. Dark measures colour: the contrast check, and the focus walk for the ring's contrast. Axe's
 * rules other than contrast do not change with the theme. The phone pass runs every check at 390px, except on a story that pins its own viewport
 * (`pinned-viewport`), which would run there exactly as in the default pass. The reflow pass checks the
 * surfaces at 320px, the width a desktop page zoomed to 400% has (WCAG 1.4.10). Compact and spacious check the surfaces; the
 * touch pass gives the page a coarse pointer in the tightest density and checks every control is a 44px target.
 * A pass in dark clears the root theme before each story and checks it is dark after (vitest.dark.setup.ts).
 * `initialGlobals` pins the toolbar globals for the whole project; a story's own `globals` still win.
 * https://storybook.js.org/docs/writing-tests/integrations/vitest-addon
 */
function stories(
  name: string,
  order: number,
  pass: {
    theme: "light" | "dark";
    viewport?: "phone" | "reflow";
    density?: "compact" | "comfortable" | "spacious";
    touch?: boolean;
    checks: Check[];
    axe: boolean;
    /** Stories with one of these tags run in the default pass only. */
    skipTags?: string[];
  },
): TestProjectInlineConfiguration {
  return {
    extends: true,
    plugins: [
      storybookTest({
        configDir: path.join(dirname, ".storybook"),
        ...(pass.skipTags ? { tags: { exclude: pass.skipTags } } : {}),
        initialGlobals: {
          theme: pass.theme,
          density: pass.density ?? "comfortable",
          ...(pass.viewport ? { viewport: { value: pass.viewport, isRotated: false } } : {}),
          ...(pass.axe ? {} : { a11y: { manual: true } }),
        },
      }),
    ],
    test: {
      name,
      ...paced(order),
      // FOCUS_REPORT=1 prints the focus-ring findings per story instead of failing on them.
      provide: { focusReport: process.env.FOCUS_REPORT === "1" },
      setupFiles: [
        "./.storybook/tests/vitest.resize.setup.ts",
        ...(pass.checks.includes("focus") ? checkFiles.focus : []),
        "./.storybook/tests/vitest.pointer.setup.ts",
        ...pass.checks.filter((check) => check !== "focus").flatMap((check) => checkFiles[check]),
        ...(pass.theme === "dark" ? ["./.storybook/tests/vitest.dark.setup.ts"] : []),
      ],
      browser: { ...chromium(pass.touch), commands: { parkPointer } },
    },
  };
}

/**
 * Stories run as tests in Chromium; plain logic (`*.test.ts`) runs in Node. This is the shape Storybook 10 expects
 * so the testing panel in the sidebar can start Vitest itself.
 */
export default defineConfig({
  // The lazy chunks (the phone drawer, the rail tooltip, the bar's overflow popover) are transformed up front: on a
  // busy run their first transform mid-story outlasted the play's wait.
  server: {
    warmup: {
      clientFiles: [
        "./src/components/navigation/Sidebar/frame/SidebarDrawer.tsx",
        "./src/components/navigation/Sidebar/menu/SidebarRailTooltip.tsx",
        "./src/components/shell/AppShellBar/AppShellBarMore.tsx",
      ],
    },
  },
  test: {
    projects: [
      {
        test: {
          name: "unit",
          ...paced(0),
          include: ["src/**/*.test.ts"],
          environment: "node",
          // zones.test.ts reads the token sheets as text; unprocessed CSS would arrive empty.
          css: { include: [/tokens\/.+\.css/] },
        },
      },
      {
        test: {
          name: "layout",
          ...paced(1),
          include: ["src/**/*.browser.test.tsx", ".storybook/**/*.browser.test.ts"],
          // The pointer an earlier file left would hover a control here too (a chart's button eased its colours).
          setupFiles: ["./.storybook/tests/vitest.resize.setup.ts", "./.storybook/tests/vitest.pointer.setup.ts"],
          browser: { ...chromium(), commands: { parkPointer } },
        },
      },
      stories("storybook", 2, { theme: "light", checks: ["focus", "contrast", "surfaces"], axe: true }),
      stories("storybook-dark", 3, { theme: "dark", checks: ["focus", "contrast"], axe: false }),
      stories("storybook-phone", 4, {
        theme: "light",
        viewport: "phone",
        checks: ["focus", "contrast", "surfaces"],
        axe: true,
        skipTags: ["pinned-viewport"],
      }),
      stories("storybook-reflow", 8, {
        theme: "light",
        viewport: "reflow",
        checks: ["surfaces"],
        axe: false,
        skipTags: ["pinned-viewport"],
      }),
      stories("storybook-compact", 5, { theme: "light", density: "compact", checks: ["surfaces"], axe: false }),
      stories("storybook-spacious", 6, { theme: "light", density: "spacious", checks: ["surfaces"], axe: false }),
      stories("storybook-touch", 7, {
        theme: "light",
        density: "compact",
        touch: true,
        checks: ["targets"],
        axe: false,
      }),
    ],
  },
});
