export const NOTE_MAX = 280;

const LINK =
  /https?:\/\/|www\.|\b[a-z0-9-]+\.(com|ng|net|org|io|co|me|link|app|ly|xyz)\b/i;
const DOMAIN = /[a-zA-Z0-9-]*[a-zA-Z][a-zA-Z0-9-]*\.[a-z]{2,}\b/;
const EMAIL = /\S+@\S+\.\S+/;
const HANDLE = /(^|\W)@\w{2,}/;
const DATE =
  /(?<!\d)(?:(?:19|20)\d\d([-./])(?:0?[1-9]|1[0-2])\1(?:0?[1-9]|[12]\d|3[01])|(?:0?[1-9]|[12]\d|3[01])([-./])(?:0?[1-9]|[12]\d|3[01])\2(?:19|20)\d\d)(?!\d)/g;
const PHONE = /(?:\d[\s().+-]*){7,}/;
const ABUSE =
  /\b(fuck\w*|motherfuck\w*|cunts?|nigg(?:er|a)s?|fagg?ots?|retards?|whores?|sluts?|bitch(?:es)?|rape[ds]?|rapist|kill yourself|kys)\b/i;
const INVISIBLE = /[\s\p{Default_Ignorable_Code_Point}\u2800]/gu;

export function isBlankNote(note: string): boolean {
  return note.replace(INVISIBLE, "") === "";
}

export function clampNote(note: string): string {
  return note.slice(0, NOTE_MAX).replace(/[\uD800-\uDBFF]$/, "");
}

export function noteProblem(note: string): string | null {
  if (isBlankNote(note)) return "Write the stranger a note first.";
  if (note.length > NOTE_MAX) {
    return `Keep the note under ${NOTE_MAX} characters.`;
  }
  if (
    EMAIL.test(note) ||
    LINK.test(note) ||
    DOMAIN.test(note) ||
    HANDLE.test(note) ||
    PHONE.test(note.replace(DATE, "date"))
  ) {
    return "Gifts are anonymous, so leave out links, handles and phone numbers.";
  }
  if (ABUSE.test(note)) return "Keep it kind. Try different words.";
  return null;
}
