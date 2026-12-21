/*
 * মিসওয়াক-type amals: a member may either tick it (done, no count) or write how many times.
 * Stored as valueBoolean = true for a tick, otherwise valueNumber. The khata shows a tick for a tick or for
 * [TICK_AT] or more (৫ ওয়াক্তের অজু), and the number for a smaller count.
 */

/** A count amal whose target is 1 (মিসওয়াক): done once is full marks, the count is extra information. */
export const tickOrCount = (item: { inputType: string; targetValue: number | null }) => item.inputType === "COUNT" && item.targetValue === 1;

/** This count or more is shown as a tick in the khata instead of the number. */
export const TICK_AT = 5;

/** The form field value meaning "ticked" (sent instead of a number). */
export const TICK_VALUE = "tick";

/** Khata cell for a done tick-or-count answer: a tick, or the number to show. */
export const tickOrCountShows = (valueNumber: number | null | undefined): "tick" | number =>
  valueNumber == null || valueNumber >= TICK_AT ? "tick" : valueNumber;
