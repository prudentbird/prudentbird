/**
 * The gift someone was sending, kept across the Google sign-in round trip.
 * Browser storage can throw or be empty; the form just starts blank then.
 */
export type Draft = { giftId: string; note: string; anonymous: boolean };

const KEY = "santa:draft";

export function takeDraft(): Draft | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}

export function saveDraft(draft: Draft) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(draft));
  } catch {}
}
