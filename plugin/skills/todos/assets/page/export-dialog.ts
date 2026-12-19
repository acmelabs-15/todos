/** The dialog that exports the to-dos as a file, and what the button in the header says about it. */
import type { WorkedTodo } from "../../scripts/todo-rules";
import type { Downloads } from "./claude";
import { askDialog } from "./dialog";
import type { About } from "./documents";
import { $, h, keyed, part, setText } from "./dom";
import { exportFile, leftBehind } from "./export-file";
import type { Format } from "./export-file";
import { toast } from "./toast";

type Checkbox = HTMLElement & { checked: boolean; indeterminate: boolean };
type Given = { about: About; todos: WorkedTodo[] };

// Words

const countSays = (count: number, all: number) =>
  count === all ? `All ${all} selected` : `${count} of ${all} selected`;

export const savedSays = (count: number, filename: string) =>
  `Exported ${count === 1 ? "1 to-do" : `${count} to-dos`} to “${filename}”.`;

const together = new Intl.ListFormat("en-US", { type: "conjunction" });

/** What the dialog says under a to-do that goes along without some of its blockers. */
export const leftBehindSays = (titles: string[]) =>
  titles.length
    ? `Blocked by ${together.format(titles.map((title) => `“${title}”`))}, which won’t be in the file.`
    : "";

type Failure = { says: string; canRetry: boolean };
/** The failures that the page knows more about, by the code of claude.ai. */
const FAILURES: Partial<Record<string, Failure>> = {
  host_unavailable: {
    says: "This app can’t save files. Open the list in a browser to export it.",
    canRetry: false,
  },
  rate_limited: {
    says: "Too many files at once. Wait a moment, then try again.",
    canRetry: true,
  },
};
const FAILED: Failure = { says: "The to-dos could not be exported.", canRetry: true };

/** Why a file was not saved, and whether another try can help. */
export const failureOf = (code = "") => FAILURES[code] ?? FAILED;

/** The artifact that the page stands in, by the address that claude.ai gives it. */
export function addressOf(address: string) {
  const id = /[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}/u.exec(address)?.[0] ?? "";
  return { id, url: id && `https://claude.ai/artifact/${id}` };
}

// The to-dos to select

function drawChoices(list: Element, { about, todos }: Given, leftOut: Set<string>) {
  const isSelected = (id: string) => !leftOut.has(id);
  const titles = new Map(todos.map(({ id, title }) => [id, title]));
  const without = leftBehind(todos, isSelected);
  const groups = about.categories
    .map((name) => ({ name, all: todos.filter(({ category }) => category === name) }))
    .filter(({ all }) => all.length);
  keyed(
    list,
    groups,
    ({ name }) => name,
    ({ name }) =>
      h("li", {}, h("acme-checkbox", { class: "all" }, name), h("ul", { "aria-label": name })),
    (group, { all }) => {
      const count = all.filter(({ id }) => isSelected(id)).length;
      const box = part<Checkbox>(group, ".all");
      box.checked = count === all.length;
      box.indeterminate = count > 0 && count < all.length;
      keyed(
        part(group, "ul"),
        all,
        ({ id }) => id,
        () =>
          h(
            "li",
            {},
            h(
              "acme-checkbox",
              {},
              h("span", { class: "name" }),
              h("span", { slot: "description" }),
            ),
          ),
        (item, { id, title, status }) => {
          setText(part(item, ".name"), status === "Done" ? `${title} (done)` : title);
          const blockers = without.get(id) ?? [];
          setText(
            part(item, "[slot]"),
            leftBehindSays(blockers.map((blocker) => titles.get(blocker) ?? blocker)),
          );
          const one = part<Checkbox>(item, "acme-checkbox");
          one.checked = isSelected(id);
        },
      );
    },
  );
}

/** Selects one to-do, or every to-do of a category, or takes them out. */
function select(leftOut: Set<string>, { target }: Event) {
  const box = target as Checkbox;
  const item = box.closest("li") as HTMLElement;
  const items = box.matches(".all") ? [...item.querySelectorAll<HTMLElement>("li")] : [item];
  for (const { dataset } of items) {
    const { key = "" } = dataset;
    if (box.checked) {
      leftOut.delete(key);
    } else {
      leftOut.add(key);
    }
  }
}

// The dialog

function askExport(given: () => Given, save: (format: Format, selected: Given) => unknown) {
  const { find, on, end, open } = askDialog("export");
  const leftOut = new Set<string>();
  const selected = () => given().todos.filter(({ id }) => !leftOut.has(id));
  const go = find<HTMLElement & { disabled: boolean }>(".go");
  const format = find<HTMLElement & { value: Format }>(".format");

  const draw = () => {
    const { todos } = given();
    drawChoices(find(".choices"), given(), leftOut);
    setText(find(".selected-count"), countSays(selected().length, todos.length));
    go.disabled = !selected().length;
  };
  on(".choices", "acme-change", (event) => {
    select(leftOut, event);
    draw();
  });
  on(".go", "click", () => {
    const chosen = { ...given(), todos: selected() };
    end();
    save(format.value, chosen);
  });
  open(draw);
}

/** Shows the button, and does what it takes from there. */
export function followExport(downloads: Downloads, given: () => Given | undefined) {
  const button = $<HTMLElement & { loading: boolean }>("show-export");
  let close: (() => void) | undefined;

  async function save(file: { filename: string; data: string }, count: number) {
    close?.();
    button.loading = true;
    try {
      await downloads.save(file);
      close = toast({
        description: savedSays(count, file.filename),
        variant: "success",
        duration: 0,
      }) as typeof close;
    } catch (error) {
      const { code } = error as { code?: string };
      // The person knows that they said no.
      if (code !== "declined") {
        console.warn("The file could not be saved:", error);
        const { says, canRetry } = failureOf(code);
        const again = { action: { label: "Try again", run: () => save(file, count) } };
        close = toast(
          { description: says, variant: "error", duration: 0 },
          canRetry ? again : {},
        ) as typeof close;
      }
    } finally {
      button.loading = false;
    }
  }

  button.addEventListener("click", () => {
    if (given()) {
      // The list is there, and a list that arrived never goes away again.
      askExport(
        () => given() as Given,
        (format, chosen) =>
          save(
            exportFile(
              { ...chosen, address: addressOf(location.href), at: new Date().toISOString() },
              format,
            ),
            chosen.todos.length,
          ),
      );
    }
  });
  $("export-tip").hidden = false;
}
