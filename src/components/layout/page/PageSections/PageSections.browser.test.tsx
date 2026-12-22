import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "../../../../styles/styles.css";
import { PageSections, PageSectionsMain, PageSectionsNav } from "./PageSections";

let root: Root | undefined;

afterEach(() => {
  root?.unmount();
  document.body.replaceChildren();
  document.documentElement.style.removeProperty("--di-sticky-top");
  scrollTo(0, 0);
});

test("the navigation stands under the app bar and scrolls on its own when it is taller than the window", async () => {
  await page.viewport(1280, 600);
  document.documentElement.style.setProperty("--di-sticky-top", "62px");
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  flushSync(() =>
    root!.render(
      <PageSections>
        <PageSectionsNav>
          <div style={{ height: 900 }}>Sections</div>
        </PageSectionsNav>
        <PageSectionsMain>
          <div style={{ height: 3000 }}>Section</div>
        </PageSectionsMain>
      </PageSections>,
    ),
  );
  scrollTo(0, 800);
  const nav = host.querySelector(".di-page-sections-nav")!;
  const box = nav.getBoundingClientRect();
  expect(box.top).toBeGreaterThanOrEqual(62);
  expect(box.bottom).toBeLessThanOrEqual(innerHeight);
  expect(nav.scrollHeight).toBeGreaterThan(nav.clientHeight);
});
