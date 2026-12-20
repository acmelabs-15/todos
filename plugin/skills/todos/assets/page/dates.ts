/** How the page says dates, and when a to-do is due. All dates are YYYY-MM-DD. */
import type { WorkedTodo } from "../../scripts/todo-rules";

/** Making a date format takes long, and every card has a date and every entry a time. */
const formats = new Map<string, Intl.DateTimeFormat>();
export function formatOf(locale: string, options: Intl.DateTimeFormatOptions) {
  const key = `${locale} ${JSON.stringify(options)}`;
  const format = formats.get(key) ?? new Intl.DateTimeFormat(locale, options);
  formats.set(key, format);
  return format;
}

/** A date as the day and the date, such as "Mon, Dec 21". The year stands there only when it is another one. */
export function dateText(date: string, today: string) {
  const year = date.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" as const };
  return formatOf("en-US", {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
    ...year,
  }).format(new Date(`${date}T00:00:00Z`));
}

const daysUntil = (date: string, today: string) =>
  (Date.parse(date) - Date.parse(today)) / 86_400_000;

/** A date counts as close from this many days before it. */
export const CLOSE_DAYS = 3;

export type Due = {
  /** Such as "Mon, Dec 21", after a nearer word for a day that is close or late: "Today (Fri, Dec 18)". */
  text: string;
  /** The same without the date, for the narrow card of the Status view: "Today". A date that is not close is only the date. */
  short: string;
  /** Urgent is today or late. Close is up to `CLOSE_DAYS` before it. */
  level: "urgent" | "close" | "later";
};

/** When a to-do is due, seen from today. Both are YYYY-MM-DD in the list's time zone. Nothing without a date. */
export function dueOf(
  { due, status }: Pick<WorkedTodo, "due" | "status">,
  today: string,
): Due | undefined {
  if (!due) {
    return undefined;
  }
  const date = dateText(due, today);
  const days = daysUntil(due, today);
  // A done to-do is no longer late.
  if (status === "Done" || days > CLOSE_DAYS) {
    return { text: date, short: date, level: "later" };
  }
  if (days > 1) {
    return { text: `In ${days} days (${date})`, short: `In ${days} days`, level: "close" };
  }
  if (days === 1) {
    return { text: `Tomorrow (${date})`, short: "Tomorrow", level: "close" };
  }
  if (days === 0) {
    return { text: `Today (${date})`, short: "Today", level: "urgent" };
  }
  const late = days === -1 ? "1 day late" : `${-days} days late`;
  return { text: `${late} (${date})`, short: late, level: "urgent" };
}

export const DUE_LABELS = [
  "Late",
  "Today",
  "Tomorrow",
  "In the next 7 days",
  "Later",
  "No due date",
] as const;

/** When a to-do is due, as a label over the ones that are due about then. */
export function dueLabel({ due }: WorkedTodo, today: string): (typeof DUE_LABELS)[number] {
  if (!due) {
    return "No due date";
  }
  const days = daysUntil(due, today);
  if (days < 0) {
    return "Late";
  }
  if (days > 7) {
    return "Later";
  }
  return (["Today", "Tomorrow"] as const)[days] ?? "In the next 7 days";
}
