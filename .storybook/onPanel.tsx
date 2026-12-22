import type { Decorator } from "@storybook/react-vite";
import { Panel } from "../src/components/layout/page/Panel";

/**
 * Shows a story's component on the surface it lives on in a product: a
 * panel, titled as a product would title it. For content components whose
 * stories would otherwise stand on the bare canvas (`src/checks/surfaces.ts`).
 * A lone control keeps its own width there (`preview.css`), as it does in a
 * product's row or form; what fills its container still fills the panel.
 */
export function onPanel(title = ""): Decorator {
  return (Story) => (
    <Panel className="story-on-panel" title={title === "" ? undefined : title} heading={2}>
      <Story />
    </Panel>
  );
}
