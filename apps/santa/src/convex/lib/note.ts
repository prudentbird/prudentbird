export const NOTE_MAX = 280;

const LINK =
  /https?:\/\/|www\.|\b[a-z0-9-]+\.(com|ng|net|org|io|co|me|link|app|ly|xyz)\b/i;
const EMAIL = /\S+@\S+\.\S+/;
const HANDLE = /(^|\s)@\w{2,}/;
// Seven or more digits, however they're spaced out.
const PHONE = /(?:\d[\s().+-]*){7,}/;
const ABUSE =
  /\b(fuck\w*|motherfuck\w*|cunts?|nigg(?:er|a)s?|fagg?ots?|retards?|whores?|sluts?|bitch(?:es)?|rape[ds]?|rapist|kill yourself|kys)\b/i;

/**
 * Why a note can't be sent, or null when it's fine. Notes go to strangers, so
 * contact details and slurs are stopped here; anything subtler is what the
 * report button is for.
 */
export function noteProblem(note: string): string | null {
  if (note.length > NOTE_MAX) {
    return `Keep the note under ${NOTE_MAX} characters.`;
  }
  if (
    EMAIL.test(note) ||
    LINK.test(note) ||
    HANDLE.test(note) ||
    PHONE.test(note)
  ) {
    return "Gifts are anonymous, so leave out links, handles and phone numbers.";
  }
  if (ABUSE.test(note)) return "Keep it kind. Try different words.";
  return null;
}
