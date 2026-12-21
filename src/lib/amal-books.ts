/*
 * Book names on the daily amalnama ("দ্বীনি বই পাঠ"): the member picks which books they read that day.
 * The names are stored with that day's page count (the response's `valueText`, one name per line), and every
 * name is also kept in the member's own book list (`Book`) so it can be picked again — never twice.
 * Pure helpers: used by the server action, the page and the client form.
 */

export const MAX_BOOKS_PER_DAY = 20;
export const MAX_BOOK_TITLE = 180;

/** Same book whatever the spelling of য়/ড়, spaces or letter case. */
export const bookKey = (title: string) => title.normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();

/** Cleans a list of names: trimmed, at least 2 letters, no duplicates, at most [MAX_BOOKS_PER_DAY]. */
export function cleanBookList(names: Iterable<string>): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of names) {
    const title = raw.normalize("NFC").replace(/\s+/g, " ").trim().slice(0, MAX_BOOK_TITLE);
    if (title.length < 2) continue;
    const key = bookKey(title);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(title);
    if (result.length >= MAX_BOOKS_PER_DAY) break;
  }
  return result;
}

/** Stored text (one name per line) → names. */
export const parseBookList = (text: string | null | undefined): string[] => (text ? cleanBookList(text.split("\n")) : []);

/** Names → stored text, or undefined when there are none. */
export const joinBookList = (names: string[]): string | undefined => (names.length ? cleanBookList(names).join("\n") : undefined);

/** The amal that takes book names: the page-count reading amal (দ্বীনি বই পাঠ). */
export const takesBooks = (item: { inputType: string }) => item.inputType === "PAGES";
