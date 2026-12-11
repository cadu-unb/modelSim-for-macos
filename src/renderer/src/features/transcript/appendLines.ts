/** Append rule of the Transcript buffer. Pure: no React, no ids, no scheduling. */

/**
 * Return the last `max` items of `prev` followed by `batch`, in order.
 * The result can hold up to `max + batch.length` items; `prev` is never mutated.
 */
export function appendLines<T>(prev: T[], batch: T[], max: number): T[] {
  const kept = prev.length > max ? prev.slice(prev.length - max) : prev
  return batch.length ? kept.concat(batch) : kept
}
