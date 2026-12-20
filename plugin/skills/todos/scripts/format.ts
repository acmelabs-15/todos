/**
 * The format of a list's documents (DEC-066). The scripts and the page share it, so
 * it uses nothing of Bun.
 */

/** The format of the documents that this release writes and reads. */
export const FORMAT = 1;

/** The format that a stamp names. A list without a stamp, or whose format isn't a whole number from 1, has format 1. */
export function formatOf(stamp?: Record<string, unknown>) {
  const format = stamp?.format;
  return Number.isSafeInteger(format) && (format as number) >= 1 ? (format as number) : 1;
}
