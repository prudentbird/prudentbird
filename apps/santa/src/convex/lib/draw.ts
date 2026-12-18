/**
 * Pairs every paid gift with a different person's entry.
 *
 * Each paid order is both a gift going out and a ticket to receive one. The
 * result maps a giver order to the entry order that receives its gift, so that
 * nobody receives their own gift and every entry receives at most one.
 */

export type Entry = { id: string; userId: string };

export type DrawResult = {
  /** giver order id → receiving entry order id */
  pairs: Map<string, string>;
  /** Entries no other person could give to; Santa covers these himself. */
  fromSanta: string[];
};

type Random = () => number;

function shuffle<T>(items: T[], random: Random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** One big loop, each gift going to the next entry around the circle. */
function tryCircle(entries: Entry[], random: Random): Entry[] | null {
  const order = shuffle(entries, random);
  for (let i = 0; i < order.length; i++) {
    const next = order[(i + 1) % order.length]!;
    if (order[i]!.userId === next.userId) return null;
  }
  return order;
}

export function draw(
  entries: Entry[],
  random: Random = Math.random,
): DrawResult {
  const pairs = new Map<string, string>();
  if (entries.length === 0) return { pairs, fromSanta: [] };

  // Best case: a random circle works within a few tries.
  for (let attempt = 0; attempt < 200; attempt++) {
    const circle = tryCircle(entries, random);
    if (!circle) continue;
    circle.forEach((giver, i) => {
      pairs.set(giver.id, circle[(i + 1) % circle.length]!.id);
    });
    return { pairs, fromSanta: [] };
  }

  // Fallback: line people up grouped by person and shift by the largest
  // group, which never lands on the same person while that group is at most
  // half of all entries.
  const groups = new Map<string, Entry[]>();
  for (const entry of shuffle(entries, random)) {
    const group = groups.get(entry.userId) ?? [];
    group.push(entry);
    groups.set(entry.userId, group);
  }
  const sorted = [...groups.values()].sort((a, b) => b.length - a.length);
  const largest = sorted[0]!;
  const others = sorted.slice(1).flat();

  if (largest.length * 2 <= entries.length) {
    const line = sorted.flat();
    const shift = largest.length;
    line.forEach((giver, i) => {
      pairs.set(giver.id, line[(i + shift) % line.length]!.id);
    });
    return { pairs, fromSanta: [] };
  }

  // One person holds most entries. Everyone else swaps with them, and their
  // remaining entries get a gift from Santa.
  others.forEach((other, i) => {
    pairs.set(other.id, largest[i]!.id);
    pairs.set(largest[i]!.id, other.id);
  });
  return { pairs, fromSanta: largest.slice(others.length).map((e) => e.id) };
}
