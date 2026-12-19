type Parts = Record<string, unknown>;

const isParts = (value: unknown): value is Parts =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** What an `update` does in a page's database: it merges by name at every depth and replaces a list as a whole (RES-008). */
export const merge = (old: Parts, data: Parts): Parts => ({
  ...old,
  ...Object.fromEntries(
    Object.entries(data).map(([name, value]) => {
      const { [name]: before } = old;
      return [name, isParts(before) && isParts(value) ? merge(before, value) : value];
    }),
  ),
});
