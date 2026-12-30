import { test } from "node:test";
import assert from "node:assert/strict";
import { emailKey } from "../src/convex/lib/email.ts";

test("the same Google account always gets the same key", () => {
  for (const email of [
    "adalovelace@gmail.com",
    "Ada.Lovelace@gmail.com",
    " ada.love.lace@googlemail.com ",
  ]) {
    assert.equal(emailKey(email), "adalovelace@gmail.com", email);
  }
});

test("dots still matter outside Gmail", () => {
  assert.equal(
    emailKey("Ada.Lovelace@example.com"),
    "ada.lovelace@example.com",
  );
});
