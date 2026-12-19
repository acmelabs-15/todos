import type { Entry, List, Step, Todo } from "../../list";
import { workOut } from "../../todo-rules";

const step = (id: string, text: string, done = false, blockedBy: string[] = []): Step => ({
  id,
  text,
  done,
  blockedBy,
  order: Number(id.split(".")[1]),
});

const ADDED = "2025-05-01T14:00:00Z";
/** An entry by the person on the page. */
export const entry = (at: string, changed: Entry["changed"], more: Partial<Entry> = {}): Entry => ({
  at,
  by: "person",
  changed,
  because: "",
  reverts: "",
  ...more,
});
export const added = (id: string, title: string, at = ADDED) =>
  entry(at, { [id]: { title: ["", title] } }, { by: "Claude" });

const todo = (id: string, title: string, parts: Partial<Todo>): Todo => ({
  id,
  title,
  category: "Home",
  priority: "P2",
  due: "",
  tags: [],
  blockedBy: [],
  links: [],
  details: "",
  steps: [],
  done: false,
  started: false,
  suggestion: "",
  review: [],
  history: [added(id, title)],
  ...parts,
});

/** An invented list. It is new on every call, so a test can change what it needs. */
export const picnicList = (): List => ({
  title: "Summer plans",
  timeZone: "America/New_York",
  categories: ["Home", "Garden"],
  tags: ["#quick", "#this-week"],
  todos: [
    todo("T-001", "Plan the picnic", {
      priority: "P1",
      due: "2030-06-01",
      tags: ["#quick", "#this-week"],
      links: [{ text: "Park map", url: "https://example.com/map" }],
      details: "Somewhere with shade.",
      steps: [
        step("T-001.1", "Pick a park", true),
        step("T-001.2", "Invite two friends"),
        step("T-001.3", "Pack the basket", false, ["T-001.2", "T-002"]),
      ],
      history: [
        entry("2025-05-02T09:30:00Z", { "T-001.1": { done: [false, true] } }),
        added("T-001", "Plan the picnic"),
      ],
    }),
    todo("T-002", "Buy a blanket", {
      steps: [step("T-002.1", "Order one online"), step("T-002.2", "Measure the old one", true)],
    }),
    todo("T-003", "Water the tomatoes", {
      category: "Garden",
      priority: "P0",
      blockedBy: ["T-002"],
      steps: [step("T-003.1", "Fill the can"), step("T-003.2", "Find the can", true)],
    }),
  ],
  history: [],
});

export const byId = <T extends { id: string }>(all: T[], id: string) =>
  all.find((each) => each.id === id)!;

export const ids = (todos: { id: string }[]) => todos.map((each) => each.id);

/** What a test changes in the picnic list before the page works it out. */
export type ListChange = (todos: List["todos"]) => void;

export function worked(change: ListChange = () => {}) {
  const { todos } = picnicList();
  change(todos);
  return workOut(todos);
}

export const finishBlanket: ListChange = (todos) => {
  todos[1]!.steps[0]!.done = true;
};
