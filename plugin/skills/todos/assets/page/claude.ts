/** The parts of the artifact runtime that this page uses. */

export type Snapshot = {
  id: string;
  exists: boolean;
  data: () => Record<string, unknown>;
};

type Snapshots = {
  docs: Snapshot[];
  metadata?: { fromCache?: boolean };
};

type Unsubscribe = () => void;

export type Database = {
  doc: (path: string) => {
    /** Merges into what is there, by name at every depth. A list is replaced as a whole. */
    update: (data: object) => Promise<void>;
    onSnapshot: (next: (snapshot: Snapshot) => void, failed: (error: Error) => void) => Unsubscribe;
  };
  collection: (path: string) => {
    onSnapshot: (
      next: (snapshots: Snapshots) => void,
      failed: (error: Error) => void,
    ) => Unsubscribe;
  };
};

type Claude = { use: (name: "db") => Promise<Database | null> };

declare global {
  var claude: Claude | undefined;
}

/** Finds the page's database, or null when this viewer does not have it. */
export const findDatabase = async () => (await window.claude?.use("db")) ?? null;
