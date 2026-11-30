import test from "node:test";
import assert from "node:assert/strict";
import { splitPostText } from "../composables/postParts.ts";

test("splitPostText: strips the handle line and pulls trailing counts", () => {
  const r = splitPostText("newiuu\nHi guys\nsecond line\n2.6K\n336\n207\n392", "newiuu");
  assert.equal(r.body, "Hi guys\nsecond line");
  assert.deepEqual(r.counts, ["2.6K", "336", "207", "392"]);
});

test("splitPostText: strips a leading handle and date line", () => {
  assert.deepEqual(splitPostText("lensaozora\n10/29/26\nActual post", "lensaozora"), { body: "Actual post", counts: [] });
});

test("splitPostText: leaves clean text and a lone trailing number alone", () => {
  assert.deepEqual(splitPostText("Best of\n2024", "someone"), { body: "Best of\n2024", counts: [] });
});
