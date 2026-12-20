import type { FlowStepState } from "./layout/steps";

/** The words of a `FlowEditor`. */
export type FlowEditorLabels = {
  zoomIn: string;
  zoomOut: string;
  /** Names the button that fits the whole flow into view. */
  fit: string;
  /** Names the palette of kinds. */
  palette: string;
  /** A palette button, which adds its kind at the end of the main list. */
  addToEnd: (kind: string) => string;
  /** A drop point after a step. */
  addAfter: (title: string) => string;
  /** A drop point at the start of a list. */
  addFirst: (list: string) => string;
  /** Names the menu of kinds a drop point opens. */
  kindMenu: string;
  /** The main list, among the places a step can move to. */
  mainFlow: string;
  /** A branch, among the places a step can move to: the step that holds it, then its label. */
  branchOf: (step: string, branch: string) => string;
  /** Names a step's menu. */
  actions: (title: string) => string;
  moveUp: string;
  moveDown: string;
  moveToBranch: string;
  /** The back row of the branch submenu on a phone. */
  back: string;
  states: Record<FlowStepState, string>;
  /** Read before a step's problem. */
  problem: string;
  /** Announced once a step the editor moved stands at its new place: its title, its position from 1, its list. */
  moved: (title: string, position: number, list: string) => string;
  /** Announced once a step the editor added stands in the flow. */
  added: (title: string, position: number, list: string) => string;
};

/** The words of a `FlowEditor` in English, German and Spanish. */
export const flowEditorLabels = {
  en: {
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    fit: "Show all",
    palette: "Add a step",
    addToEnd: (kind) => `Add ${kind} at the end`,
    addAfter: (title) => `Add step after ${title}`,
    addFirst: (list) => `Add step at the start of ${list}`,
    kindMenu: "Kind of step",
    mainFlow: "Main flow",
    branchOf: (step, branch) => `${step}: ${branch}`,
    actions: (title) => `Actions for ${title}`,
    moveUp: "Move up",
    moveDown: "Move down",
    moveToBranch: "Move to branch",
    back: "Back",
    states: { waiting: "Waiting", running: "Running", done: "Done", failed: "Failed", skipped: "Skipped" },
    problem: "Problem",
    moved: (title, position, list) => `Moved ${title} to position ${position} of ${list}`,
    added: (title, position, list) => `Added ${title} at position ${position} of ${list}`,
  },
  de: {
    zoomIn: "Vergrößern",
    zoomOut: "Verkleinern",
    fit: "Alles zeigen",
    palette: "Schritt hinzufügen",
    addToEnd: (kind) => `${kind} am Ende hinzufügen`,
    addAfter: (title) => `Schritt nach ${title} hinzufügen`,
    addFirst: (list) => `Schritt am Anfang von ${list} hinzufügen`,
    kindMenu: "Art des Schritts",
    mainFlow: "Hauptablauf",
    branchOf: (step, branch) => `${step}: ${branch}`,
    actions: (title) => `Aktionen für ${title}`,
    moveUp: "Nach oben",
    moveDown: "Nach unten",
    moveToBranch: "In Zweig verschieben",
    back: "Zurück",
    states: {
      waiting: "Wartet",
      running: "Läuft",
      done: "Erledigt",
      failed: "Fehlgeschlagen",
      skipped: "Übersprungen",
    },
    problem: "Problem",
    moved: (title, position, list) => `${title} an Position ${position} von ${list} verschoben`,
    added: (title, position, list) => `${title} an Position ${position} von ${list} hinzugefügt`,
  },
  es: {
    zoomIn: "Acercar",
    zoomOut: "Alejar",
    fit: "Mostrar todo",
    palette: "Añadir un paso",
    addToEnd: (kind) => `Añadir ${kind} al final`,
    addAfter: (title) => `Añadir paso después de ${title}`,
    addFirst: (list) => `Añadir paso al inicio de ${list}`,
    kindMenu: "Tipo de paso",
    mainFlow: "Flujo principal",
    branchOf: (step, branch) => `${step}: ${branch}`,
    actions: (title) => `Acciones de ${title}`,
    moveUp: "Subir",
    moveDown: "Bajar",
    moveToBranch: "Mover a la rama",
    back: "Atrás",
    states: { waiting: "En espera", running: "En curso", done: "Completado", failed: "Fallido", skipped: "Omitido" },
    problem: "Problema",
    moved: (title, position, list) => `Paso ${title} movido a la posición ${position} de ${list}`,
    added: (title, position, list) => `Paso ${title} añadido en la posición ${position} de ${list}`,
  },
} satisfies Record<string, FlowEditorLabels>;
