import { test } from "node:test";
import assert from "node:assert/strict";
import { clampNote, NOTE_MAX, noteProblem } from "../src/convex/lib/note.ts";

test("ordinary notes pass", () => {
  for (const note of [
    "Merry Christmas! Hope this makes you smile.",
    "Happy 2026, and an even better 2027.",
    "See you on 25/12/2026!",
    "Merry Christmas on 2026-12-25!",
    "25.12.2026 will be a good day",
    "Merry Christmas.Enjoy it... and rest, e.g. at 9 a.m.",
    "E ku odun o. God bless you... and your family.",
    "x".repeat(NOTE_MAX),
    "🎄",
    "❤️",
  ]) {
    assert.equal(noteProblem(note), null, note);
  }
});

test("blank notes are refused", () => {
  for (const note of ["", "  \n\t", "\u200b", "\u3164", "\u2800 \ufe0f"]) {
    assert.match(noteProblem(note) ?? "", /Write/, JSON.stringify(note));
  }
});

test("contact details are refused", () => {
  for (const note of [
    "Call me on 0803 123 4567",
    "+234-803-123-4567",
    "write to santa@example.com",
    "https://example.com/win",
    "go to example.ng now",
    "find me @santa_claus",
    "me:@santa_claus",
    "Visit example.dev",
    "example.online is mine",
    "2026-12-25 0803 123 4567",
    "0803.123.4567",
  ]) {
    assert.match(noteProblem(note) ?? "", /anonymous/, note);
  }
});

test("abuse and overlong notes are refused", () => {
  assert.match(noteProblem("fuck off") ?? "", /kind/);
  assert.match(noteProblem("x".repeat(NOTE_MAX + 1)) ?? "", /under/);
});

test("cutting a note never splits an emoji", () => {
  assert.equal(clampNote("x".repeat(NOTE_MAX - 1) + "🎄").length, NOTE_MAX - 1);
  assert.equal(clampNote("x".repeat(NOTE_MAX - 2) + "🎄").length, NOTE_MAX);
});
