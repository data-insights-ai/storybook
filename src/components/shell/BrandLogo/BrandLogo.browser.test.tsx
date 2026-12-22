import { afterEach, expect, test } from "vitest";
import { createRoot, type Root } from "react-dom/client";
import { flushSync } from "react-dom";
import "../../../styles/styles.css";
import { SidebarBrand, SidebarProvider } from "../../navigation/Sidebar";
import { SignIn } from "../SignIn";
import { BrandLogo } from "./BrandLogo";

let root: Root;

afterEach(() => {
  flushSync(() => root.unmount());
  document.body.replaceChildren();
});

const marks = {
  "the logo": <BrandLogo />,
  "the sidebar's": <SidebarBrand />,
  "the sign-in's": <SignIn title="Sign in" lede="Enter." children={null} />,
};

/* The region nearest to the logo decides, as it does for the tokens. */
test.each(Object.entries(marks))("%s follows the nearest themed region", (_, mark) => {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  const shown = (themes: ("light" | "dark")[]) => {
    const nested = themes.reduceRight((inner, theme) => <div data-theme={theme}>{inner}</div>, mark);
    flushSync(() => root.render(<SidebarProvider>{nested}</SidebarProvider>));
    const drawn = [...host.querySelectorAll("img")].filter((img) => getComputedStyle(img).display !== "none");
    expect(drawn).toHaveLength(1);
    return drawn[0].className.includes("night") ? "dark" : "light";
  };
  expect(shown([])).toBe("light");
  expect(shown(["dark"])).toBe("dark");
  expect(shown(["dark", "light"])).toBe("light");
  expect(shown(["light", "dark"])).toBe("dark");
  expect(shown(["dark", "light", "dark"])).toBe("dark");
});
