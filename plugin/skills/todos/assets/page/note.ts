/**
 * A note for Claude about what the person does here (DEC-036). Where the page is
 * open beside a chat, claude.ai hands it over with the person's next message.
 */
import type { HistoryRow } from "../../scripts/list";
import type { Room } from "./claude";

/** The note may hold 4 KiB. The History of the list has the rest. */
const MOST_CHANGES = 15;
const LONGEST_CHANGE = 120;

const short = (text: string) =>
  text.length > LONGEST_CHANGE ? `${text.slice(0, LONGEST_CHANGE)}…` : text;

const ABOUT =
  "What the person did on this to-do page since it opened, newest first. `open` is the to-do they look at now. Read `todos/<ID>` before you change one.";

export function createNote() {
  let room: Room | undefined;
  let open = "";
  let changes: HistoryRow[] = [];

  /** Nobody waits for it, and the page does the same without it. */
  async function tell() {
    try {
      await room?.presence({ about: ABOUT, open: open || null, changes });
    } catch (error) {
      console.warn("Claude was not told what changed:", error);
    }
  }

  return {
    connect(found: Room) {
      room = found;
      void tell();
    },
    saved(rows: HistoryRow[]) {
      const told = rows.map((row) => ({ ...row, change: short(row.change) }));
      changes = [...told, ...changes].slice(0, MOST_CHANGES);
      void tell();
    },
    look(id: string) {
      if (id !== open) {
        open = id;
        void tell();
      }
    },
  };
}
