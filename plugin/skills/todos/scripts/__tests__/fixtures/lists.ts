import type { List, Step, Todo } from "../../list";

const step = (id: string, text: string, done = false, blockedBy: string[] = []): Step => ({
  id,
  text,
  done,
  blockedBy,
});

const todo = (id: string, title: string, parts: Partial<Todo>): Todo => ({
  id,
  title,
  category: "Home",
  priority: "P2",
  due: "",
  tags: [],
  blockedBy: [],
  externalBlockers: [],
  links: [],
  details: "",
  steps: [],
  done: false,
  started: false,
  suggestion: "",
  ...parts,
});

/** An invented list. It is new on every call, so a test can change what it needs. */
export const picnicList = (): List => ({
  title: "Summer plans",
  timeZone: "America/New_York",
  docUrl: "",
  pageUrl: "",
  syncTaskId: "",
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
    }),
    todo("T-002", "Buy a blanket", { steps: [step("T-002.1", "Order one online")] }),
    todo("T-003", "Water the tomatoes", {
      category: "Garden",
      priority: "P0",
      blockedBy: ["T-002"],
      steps: [step("T-003.1", "Fill the can")],
    }),
  ],
  history: [
    { date: "2030-05-02", id: "T-001.1", change: "Checked" },
    { date: "2030-05-01", id: "T-001, T-002, T-003", change: "Created" },
  ],
});

export const byId = <T extends { id: string }>(entries: T[], id: string) =>
  entries.find((entry) => entry.id === id)!;
