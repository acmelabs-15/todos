/** The parts of the artifact runtime that this page uses. */

export type Snapshot = {
  id: string;
  exists: boolean;
  data: () => Record<string, unknown>;
};

export type Snapshots = {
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

/** Who has the page open now. Only what this page says about its own viewer is used. */
export type Room = {
  presence: (patch: Record<string, unknown>) => Promise<void>;
};

export type Capabilities = { db: Database; room: Room };

type Claude = {
  use: <Name extends keyof Capabilities>(name: Name) => Promise<Capabilities[Name] | null>;
};

declare global {
  var claude: Claude | undefined;
}

/** Finds the page's database, or null when this viewer does not have it. */
export const findDatabase = async () => (await window.claude?.use("db")) ?? null;

/** Finds the way to tell Claude what happens here, or null. */
export const findRoom = async () => (await window.claude?.use("room")) ?? null;
