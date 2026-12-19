/** The parts of the artifact runtime that this page uses. */

type Snapshot = {
  id: string;
  exists: boolean;
  data: () => Record<string, unknown>;
  metadata?: { fromCache?: boolean };
};

type Snapshots = {
  docs: Snapshot[];
  metadata?: { fromCache?: boolean };
};

type Unsubscribe = () => void;

export type Database = {
  doc: (path: string) => {
    get: () => Promise<Snapshot>;
    set: (data: object) => Promise<void>;
    delete: () => Promise<void>;
    onSnapshot: (next: (snapshot: Snapshot) => void, failed: (error: Error) => void) => Unsubscribe;
  };
  collection: (path: string) => {
    onSnapshot: (
      next: (snapshots: Snapshots) => void,
      failed: (error: Error) => void,
    ) => Unsubscribe;
  };
};

export type Connectors = {
  callTool: (server: string, tool: string, input: object) => Promise<unknown>;
};

type Capabilities = { db: Database; mcp: Connectors };

type Claude = {
  use: <Name extends keyof Capabilities>(name: Name) => Promise<Capabilities[Name] | null>;
};

declare global {
  var claude: Claude | undefined;
}

/** Finds a capability, or null when this viewer does not have it. */
export const findDatabase = async () => (await window.claude?.use("db")) ?? null;
export const findConnectors = async () => (await window.claude?.use("mcp")) ?? null;
