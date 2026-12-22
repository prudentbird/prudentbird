import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { GIFTS } from "../src/convex/lib/gifts.ts";
import { LOOPS } from "../src/lib/sound-loops.ts";

const hasFile = (name: string) =>
  existsSync(new URL(`../public/sounds/${name}.mp3`, import.meta.url));

test("every gift has a sound that loops", () => {
  for (const { id } of GIFTS) {
    assert.ok(hasFile(id), `${id} has no file`);
    assert.ok(LOOPS[id], `${id} has no loop points`);
  }
});

test("sending a gift has a sound", () => {
  assert.ok(hasFile("sleigh"));
});
