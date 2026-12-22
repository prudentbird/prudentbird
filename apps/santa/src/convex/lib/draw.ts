export type Entry = { id: string; userId: string };

export type DrawResult = {
  pairs: Map<string, string>;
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

  for (let attempt = 0; attempt < 200; attempt++) {
    const circle = tryCircle(entries, random);
    if (!circle) continue;
    circle.forEach((giver, i) => {
      pairs.set(giver.id, circle[(i + 1) % circle.length]!.id);
    });
    return { pairs, fromSanta: [] };
  }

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

  others.forEach((other, i) => {
    pairs.set(other.id, largest[i]!.id);
    pairs.set(largest[i]!.id, other.id);
  });
  return { pairs, fromSanta: largest.slice(others.length).map((e) => e.id) };
}
