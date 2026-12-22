import { test } from "node:test";
import assert from "node:assert/strict";
import { draw, type Entry } from "../src/convex/lib/draw.ts";
import {
  drawAt,
  opensAt,
  phaseAt,
  seasonFor,
} from "../src/convex/lib/season.ts";

function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 2 ** 32;
    return seed / 2 ** 32;
  };
}

function entries(spec: Record<string, number>): Entry[] {
  return Object.entries(spec).flatMap(([userId, count]) =>
    Array.from({ length: count }, (_, i) => ({ id: `${userId}-${i}`, userId })),
  );
}

function check(list: Entry[], seed: number) {
  const user = new Map(list.map((e) => [e.id, e.userId]));
  const { pairs, fromSanta } = draw(list, seeded(seed));
  const received = new Set<string>();
  for (const [giver, receiver] of pairs) {
    assert.notEqual(user.get(giver), user.get(receiver), "gave to self");
    assert.ok(!received.has(receiver), "entry received twice");
    received.add(receiver);
  }
  for (const id of fromSanta) {
    assert.ok(!received.has(id), "santa entry also received");
    received.add(id);
  }
  assert.equal(received.size, list.length, "every entry receives");
  return { pairs, fromSanta };
}

test("empty and single person", () => {
  assert.equal(draw([]).pairs.size, 0);
  const solo = check(entries({ a: 3 }), 1);
  assert.equal(solo.fromSanta.length, 3);
});

test("two people swap", () => {
  const { pairs } = check(entries({ a: 1, b: 1 }), 2);
  assert.equal(pairs.size, 2);
});

test("many people, some with several gifts", () => {
  for (let seed = 0; seed < 200; seed++) {
    const { fromSanta } = check(
      entries({ a: 3, b: 1, c: 2, d: 1, e: 4, f: 1 }),
      seed,
    );
    assert.equal(fromSanta.length, 0);
  }
});

test("exactly half from one person still pairs everyone", () => {
  for (let seed = 0; seed < 100; seed++) {
    const { fromSanta } = check(entries({ a: 4, b: 2, c: 2 }), seed);
    assert.equal(fromSanta.length, 0);
  }
});

test("one person with most gifts gets Santa for the rest", () => {
  const { fromSanta } = check(entries({ a: 5, b: 1, c: 1 }), 3);
  assert.equal(fromSanta.length, 3);
});

test("season timing is West Africa Time", () => {
  assert.equal(
    new Date(drawAt(2026)).toISOString(),
    "2026-12-24T23:00:00.000Z",
  );
  assert.equal(
    new Date(opensAt(2026)).toISOString(),
    "2026-10-31T23:00:00.000Z",
  );
  assert.equal(seasonFor(Date.UTC(2026, 11, 18)), 2026);
  assert.equal(seasonFor(Date.UTC(2027, 0, 5)), 2026);
  assert.equal(seasonFor(Date.UTC(2026, 10, 2)), 2026);
});

test("a season opens, draws, then closes at the end of January", () => {
  const at = (iso: string, drawn = false) =>
    phaseAt(2026, Date.parse(iso), drawn);
  assert.equal(at("2026-10-31T22:59:00Z"), "closed");
  assert.equal(at("2026-12-24T22:59:00Z"), "open");
  assert.equal(at("2026-12-24T22:59:00Z", true), "drawn");
  assert.equal(at("2026-12-24T23:00:00Z"), "drawing");
  assert.equal(at("2026-12-24T23:00:00Z", true), "drawn");
  assert.equal(at("2027-01-31T22:59:00Z", true), "drawn");
  assert.equal(at("2027-01-31T23:00:00Z", true), "closed");
  assert.equal(at("2027-06-01T00:00:00Z", true), "closed");
});
