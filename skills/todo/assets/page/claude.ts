/** The parts of the artifact runtime that this page uses. */

interface Snapshot {
  id: string;
  exists: boolean;
  data(): Record<string, unknown>;
  metadata?: { fromCache?: boolean };
}

interface Snapshots {
  docs: Snapshot[];
  metadata?: { fromCache?: boolean };
}

type Unsubscribe = () => void;

export interface Database {
  doc(path: string): {
    get(): Promise<Snapshot>;
    set(data: object): Promise<void>;
    delete(): Promise<void>;
    onSnapshot(next: (snapshot: Snapshot) => void, failed: (error: Error) => void): Unsubscribe;
  };
  collection(path: string): {
    onSnapshot(next: (snapshots: Snapshots) => void, failed: (error: Error) => void): Unsubscribe;
  };
}

export interface Connectors {
  callTool(server: string, tool: string, input: object): Promise<unknown>;
}

declare global {
  interface Window {
    claude?: { use(name: "db"): Promise<Database | null>; use(name: "mcp"): Promise<Connectors | null> };
  }
}

/** Finds a capability, or null when this viewer does not have it. */
export const findDatabase = async () => (await window.claude?.use("db")) ?? null;
export const findConnectors = async () => (await window.claude?.use("mcp")) ?? null;
