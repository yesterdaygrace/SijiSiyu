import test from "node:test";
import assert from "node:assert/strict";
import { assignIcons, ICONS } from "../composables/collectionIcons.ts";

test("collection icons: derived from name/keywords and unique per collection", () => {
  const cols = [
    { id: "dev", name: "Development", keywords: "code,api", icon: "code" },
    { id: "go", name: "go", keywords: "", icon: "folder" },
    { id: "devops", name: "devops", keywords: "", icon: "folder" },
    { id: "ai", name: "ai eng", keywords: "", icon: "bookmark" },
    { id: "vid", name: "video", keywords: "", icon: "folder" },
    { id: "x", name: "Zzz", keywords: "", icon: "folder" },
    { id: "y", name: "Qqq", keywords: "", icon: "folder" },
  ];
  const icons = assignIcons(cols);
  assert.equal(icons.dev, "code"); // explicit icon kept
  assert.equal(icons.devops, "cloud");
  assert.equal(icons.ai, "cpu");
  assert.equal(icons.vid, "video");
  const values = Object.values(icons);
  assert.equal(new Set(values).size, values.length, "no two collections share an icon");
  for (const v of values) assert.ok(ICONS[v], `${v} exists`);
});
