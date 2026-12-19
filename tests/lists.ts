import type { List } from "../skills/todo/scripts/list";

/** An invented list. Every test copies it, then changes what it needs. */
export function picnicList(): List {
  return {
    title: "Summer plans",
    timeZone: "America/New_York",
    docUrl: "",
    pageUrl: "",
    syncTaskId: "",
    categories: ["Home", "Garden"],
    tags: ["#quick", "#waiting"],
    todos: [
      {
        id: "T-001", task: "Plan the picnic", category: "Home", tags: ["#quick"], priority: "P1",
        status: "In progress", due: "2030-06-01", nextStep: "T-001.2 Invite two friends",
        links: [{ text: "Park map", url: "https://example.com/map" }], notes: "", blockedBy: [],
        steps: [
          { id: "T-001.1", text: "Pick a park", done: true, blockedBy: [] },
          { id: "T-001.2", text: "Invite two friends", done: false, blockedBy: [] },
          { id: "T-001.3", text: "Pack the basket", done: false, blockedBy: ["T-001.2", "T-002"] },
        ],
      },
      {
        id: "T-002", task: "Buy a blanket", category: "Home", tags: [], priority: "P2",
        status: "To do", due: "", nextStep: "Order one online", links: [], notes: "", blockedBy: [], steps: [],
      },
      {
        id: "T-003", task: "Water the tomatoes", category: "Garden", tags: [], priority: "P0",
        status: "To do", due: "", nextStep: "Fill the can (blocked by T-002)", links: [], notes: "",
        blockedBy: ["T-002"], steps: [],
      },
    ],
    history: [
      { date: "2030-05-02", id: "T-001.1", change: "Step checked. Status: To do → In progress" },
      { date: "2030-05-01", id: "T-001, T-002, T-003", change: "Created" },
    ],
  };
}

export const byId = <T extends { id: string }>(items: T[], id: string) => items.find((item) => item.id === id)!;
