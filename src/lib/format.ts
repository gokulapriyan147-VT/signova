/** All SIGNOVA timestamps are displayed in IST, whatever the device timezone. */
export function formatIST(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short",
  }).format(d) + " IST";
}

/**
 * Flashcards have no dedicated column in the schema, so teachers add them to
 * lesson content, one per line:  Flashcard: Front text | Back text
 */
export function parseFlashcards(content: string | null): { front: string; back: string }[] {
  if (!content) return [];
  const cards: { front: string; back: string }[] = [];
  for (const line of content.split("\n")) {
    const m = line.trim().match(/^flashcard:\s*(.+?)\s*\|\s*(.+)$/i);
    if (m) cards.push({ front: m[1].trim(), back: m[2].trim() });
  }
  return cards;
}

/** Lesson body with flashcard lines removed, for clean reading. */
export function lessonBody(content: string | null): string {
  if (!content) return "";
  return content.split("\n").filter((l) => !/^\s*flashcard:/i.test(l)).join("\n").trim();
}
