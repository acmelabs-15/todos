/** What the Deps view shows: the to-dos that are linked, and an arrow from each blocker to what waits for it. */
import type { Link } from "../../scripts/list";
import { openBlockersOf, todoOf } from "../../scripts/todo-rules";
import type { WorkedTodo } from "../../scripts/todo-rules";
import { externalId } from "./blockers";

/** Something outside the list, with the to-dos that it holds up. */
export type External = Link & { id: string; holdsUp: string[] };

export type Arrow = {
  id: string;
  source: string;
  target: string;
  /** Which steps it is about, when it is not about the whole to-do. */
  label?: string;
};

/** Such as "step 2" or "steps 2 and 4". */
function stepNames(todo: WorkedTodo, stepIds: Set<string>) {
  const numbers = todo.steps.flatMap(({ id }, index) => (stepIds.has(id) ? [index + 1] : []));
  const words = new Intl.ListFormat("en-US").format(numbers.map(String));
  return `${numbers.length === 1 ? "step" : "steps"} ${words}`;
}

/** Says which step waits, and for which. Nothing when the whole to-do waits for all of the other. */
function labelOf(todo: WorkedTodo, blocker: WorkedTodo) {
  const from = (ids: string[]) => ids.filter((id) => todoOf(id) === blocker.id);
  const own = from(todo.openBlockers);
  const waiting = own.length ? [] : todo.steps.filter((step) => from(step.openBlockers).length);
  const needs = own.length ? own : waiting.flatMap((step) => from(step.openBlockers));
  return [
    needs.includes(blocker.id) ? "" : `after ${stepNames(blocker, new Set(needs))}`,
    waiting.length && `for ${stepNames(todo, new Set(waiting.map(({ id }) => id)))}`,
  ]
    .filter(Boolean)
    .join(", ");
}

/**
 * Each to-do in sight gets all that it still waits for and all that waits for it,
 * also when a category or the search leaves those out. Otherwise one could be
 * blocked with nothing to show why.
 */
export function arrowsOf(todos: WorkedTodo[], inSight: WorkedTodo[]) {
  const isInSight = new Set(inSight.map(({ id }) => id));
  const byId = new Map(todos.map((todo) => [todo.id, todo]));
  const arrows: Arrow[] = [];
  const externals = new Map<string, External>();
  for (const todo of todos) {
    for (const id of openBlockersOf(todo)) {
      const blocker = byId.get(id);
      if (blocker && (isInSight.has(id) || isInSight.has(todo.id))) {
        const label = labelOf(todo, blocker);
        arrows.push({
          id: `${id}-${todo.id}`,
          source: id,
          target: todo.id,
          ...(label && { label }),
        });
      }
    }
    for (const { text, url } of isInSight.has(todo.id) && todo.status !== "Done"
      ? todo.externalBlockers
      : []) {
      // One order can hold up several to-dos. It is one thing to wait for.
      const id = externalId({ text, url });
      const external = externals.get(id) ?? { id, text, url, holdsUp: [] };
      if (!external.holdsUp.includes(todo.id)) {
        external.holdsUp.push(todo.id);
        arrows.push({ id: `${id}-${todo.id}`, source: id, target: todo.id });
      }
      externals.set(id, external);
    }
  }
  const ends = new Set(arrows.flatMap(({ source, target }) => [source, target]));
  return {
    arrows,
    linked: todos.filter(({ id }) => ends.has(id)),
    externals: [...externals.values()],
    apart: inSight.filter(({ id }) => !ends.has(id)),
  };
}

/** How many to-dos stand behind each other, and how many beside each other at most. */
export function shapeOf(arrows: Pick<Arrow, "source" | "target">[]) {
  const before = new Map<string, string[]>();
  for (const { source, target } of arrows) {
    before.set(target, [...(before.get(target) ?? []), source]);
    before.set(source, before.get(source) ?? []);
  }
  const places = new Map<string, number>();
  const placeOf = (id: string, path: string[] = []): number => {
    const known = places.get(id);
    if (known !== undefined || path.includes(id)) {
      return known ?? 0;
    }
    const place = Math.max(
      0,
      ...(before.get(id) ?? []).map((each) => placeOf(each, [...path, id]) + 1),
    );
    places.set(id, place);
    return place;
  };
  const beside: number[] = [];
  for (const id of before.keys()) {
    const place = placeOf(id);
    beside[place] = (beside[place] ?? 0) + 1;
  }
  return { long: beside.length, wide: Math.max(0, ...Array.from(beside, (count) => count ?? 0)) };
}

/** About what one to-do takes with the room around it, in pixels. */
const ACROSS = 250;
const DOWN = 125;
/** Under this size the words on the map are hard to read. */
export const READABLE = 0.7;

/**
 * Which way the arrows go and how high the map is. They go to the right, as one
 * reads, unless the to-dos would be a good deal bigger the other way. When it
 * doesn't fit either way, they go along the longer side, which shows the most.
 */
export function fitMap(shape: ReturnType<typeof shapeOf>, width: number, most: number) {
  const right = { across: shape.long * ACROSS, down: shape.wide * DOWN };
  const down = { across: shape.wide * ACROSS, down: shape.long * DOWN };
  const scaleOf = (size: typeof right) => Math.min(1, width / size.across, most / size.down);
  const fits = Math.max(scaleOf(right), scaleOf(down)) >= READABLE;
  const isDown = fits ? scaleOf(down) > scaleOf(right) * 1.25 : most > width;
  const size = isDown ? down : right;
  const scale = Math.max(READABLE, scaleOf(size));
  return {
    direction: isDown ? ("down" as const) : ("right" as const),
    height: Math.round(Math.min(most, size.down * scale + DOWN / 2)),
  };
}
