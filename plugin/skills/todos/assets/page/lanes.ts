/** How the Status view groups the to-dos: its lanes, and what stands in them. */
import { PRIORITIES } from "../../scripts/list";
import type { Priority } from "../../scripts/list";
import { STATUSES } from "../../scripts/todo-rules";
import type { Status, WorkedTodo } from "../../scripts/todo-rules";
import { DUE_LABELS, dueLabel } from "./dates";
import { PRIORITY_MARKS } from "./marks";

/** What the lanes of the Status view have in common. */
export type Grouping = "category" | "priority" | "due" | "none";

export type Lane = {
  /** Its name alone can stand for two things: Today is a priority and a due date. */
  key: string;
  /** Blank when nothing is grouped. */
  name: string;
  /** What a to-do gets that is dropped here from another lane. Without it, the lane takes only its own. */
  gives?: LaneFact;
  /** The lane's group's columns, one for each status, the same ones in every lane. */
  groupsColumns: { status: Status; todos: WorkedTodo[] }[];
};
export type LaneFact = { fact: "category"; value: string } | { fact: "priority"; value: Priority };

/** How the Status view says what its lanes are. */
export const groupingSays: Record<Grouping, string> = {
  category: "Grouped by category",
  priority: "Grouped by priority",
  due: "Grouped by due date",
  none: "Not grouped",
};

type LaneOf = Omit<Lane, "key" | "groupsColumns"> & { has: (todo: WorkedTodo) => boolean };

/** Every lane that a grouping can have, from top to bottom. */
const LANES: Record<Grouping, (categories: string[], today: string) => LaneOf[]> = {
  category: (categories) => [
    ...categories.map((name): LaneOf => ({
      name,
      gives: { fact: "category", value: name },
      has: ({ category }) => category === name,
    })),
    // Somebody can write one that the list doesn't have. Nobody can drag a to-do there.
    { name: "No category", has: ({ category }) => !categories.includes(category) },
  ],
  // Its own priority, and not the one it counts with, because a person gives it one by dragging it.
  priority: () =>
    PRIORITIES.map((value) => ({
      name: PRIORITY_MARKS[value].label,
      gives: { fact: "priority", value },
      has: ({ priority }) => priority === value,
    })),
  due: (_, today) =>
    DUE_LABELS.map((label) => ({
      // Here it also holds what was done in time.
      name: label === "Late" ? "Before today" : label,
      has: (todo) => dueLabel(todo, today) === label,
    })),
  none: () => [{ name: "", has: () => true }],
};

/** Puts to-dos on a board: a lane for each group that has any, and a column for each status. Where a card can go stands there also when it is empty: each group's column, and each of the few priorities. */
export const byLane = (
  todos: WorkedTodo[],
  grouping: Grouping,
  { categories, today }: { categories: string[]; today: string },
): Lane[] =>
  LANES[grouping](categories, today)
    .map(({ has, ...lane }) => {
      const own = todos.filter(has);
      return {
        ...lane,
        key: `${grouping} ${lane.name}`,
        groupsColumns: STATUSES.map((status) => ({
          status,
          todos: own.filter((todo) => todo.status === status),
        })),
      };
    })
    .filter(
      ({ groupsColumns }) =>
        grouping === "priority" || groupsColumns.some((groupsColumn) => groupsColumn.todos.length),
    );

const changedAt = ({ history: [newest] }: WorkedTodo) => Date.parse(newest?.at ?? "") || 0;

/** All of them, the one that changed last first. */
export const latestFirst = (todos: WorkedTodo[]) =>
  todos.toSorted((a, b) => changedAt(b) - changedAt(a));
