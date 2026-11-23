import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { discoverTopics, pickBestCollection, extractTerms } from "../src/topics.ts";

// Isolated database so this file cannot interfere with other test files running in parallel.
process.env.DATABASE_PATH = path.join(mkdtempSync(path.join(tmpdir(), "saved-topics-")), "t.sqlite");
const dbm = await import("../server/utils/db.ts");

const post = (id: string, text: string, username = "someone") => ({
  permalink: `https://www.threads.net/@${username}/post/${id}`,
  username,
  text,
});

test("pickBestCollection: highest score wins, ties go to the older collection, no match is null", () => {
  const cols = [
    { id: "old", keywords: "docker", createdAt: 1 },
    { id: "new", keywords: "docker", createdAt: 2 },
    { id: "specific", keywords: "kubernetes", createdAt: 3 },
  ];
  assert.equal(pickBestCollection(post("1", "docker tips"), cols), "old");
  assert.equal(pickBestCollection(post("2", "docker on kubernetes"), cols), "specific");
  assert.equal(pickBestCollection(post("3", "nothing relevant"), cols), null);
});

test("extractTerms: drops stopwords, urls, mentions and folds aliases", () => {
  const terms = extractTerms(post("1", "yang ini @someone https://x.com/abc Goroutines in golang are great"));
  assert.ok(terms.has("golang"));
  assert.equal(terms.has("yang"), false);
  assert.equal(terms.has("someone"), false);
  assert.equal(terms.has("https"), false);
});

test("discoverTopics: needs a minimum cluster size and uses each post once", () => {
  const posts = [
    ...[1, 2, 3, 4, 5].map((i) => post(`k${i}`, `terraform module number ${i} for infra`)),
    ...[1, 2, 3].map((i) => post(`s${i}`, `skateboard trick ${i}`)),
  ];
  const topics = discoverTopics(posts);
  assert.equal(topics.length, 1);
  assert.equal(topics[0].seed, "terraform");
  assert.equal(topics[0].permalinks.length, 5);
  const all = topics.flatMap((t) => t.permalinks);
  assert.equal(new Set(all).size, all.length);
});

test("auto-organize: each post lands in exactly one collection and no post is deleted", () => {
  const before = dbm.getSavedPostsCount();
  // Two user collections that both match the same post.
  const a = dbm.createCollection({ name: "Alpha", keywords: "widget" });
  const b = dbm.createCollection({ name: "Beta", keywords: "widget,gadget" });
  dbm.upsertSavedPosts([post("m1", "widget and gadget review")]);
  const cols = dbm.getPostCollections("https://www.threads.net/@someone/post/m1");
  assert.equal(cols.length, 1);
  assert.equal(cols[0], b.id); // higher keyword score wins
  assert.ok(a.id);

  // Five posts about an unclaimed topic create exactly one auto collection.
  dbm.upsertSavedPosts([1, 2, 3, 4, 5].map((i) => post(`p${i}`, `ansible inventory snippet ${i}`)));
  const auto = dbm.listCollections().find((c) => c.keywords.split(",").includes("ansible"));
  assert.ok(auto, "auto collection created");
  assert.equal(auto!.postCount, 5);
  for (let i = 1; i <= 5; i++) {
    assert.equal(dbm.getPostCollections(`https://www.threads.net/@someone/post/p${i}`).length, 1);
  }

  // Deleting the auto collection keeps the posts and the topic is not rediscovered.
  assert.equal(dbm.deleteCollection(auto!.id), true);
  assert.equal(dbm.getSavedPostsCount(), before + 6);
  dbm.upsertSavedPosts([6, 7, 8, 9].map((i) => post(`q${i}`, `ansible inventory again ${i}`)));
  assert.equal(dbm.listCollections().some((c) => c.keywords.split(",").includes("ansible")), false);
});

test("auto-organize: editing keywords re-scans posts and moves auto-placed ones, not manual ones", () => {
  const url = (id: string) => `https://www.threads.net/@someone/post/${id}`;
  const home = dbm.createCollection({ name: "Homebase", keywords: "quillstack" });
  const target = dbm.createCollection({ name: "Target", keywords: "unrelatedword" });
  dbm.upsertSavedPosts([post("e1", "quillstack and flintwave"), post("e2", "quillstack and flintwave too")]);
  assert.deepEqual(dbm.getPostCollections(url("e1")), [home.id]);
  dbm.assignPostToCollection(url("e2"), home.id, "add"); // hand-placed

  dbm.updateCollection(target.id, { keywords: "unrelatedword,flintwave,quillstack,quillstack2" });
  assert.deepEqual(dbm.getPostCollections(url("e1")), [target.id]);
  assert.deepEqual(dbm.getPostCollections(url("e2")), [home.id]);
});

test("auto-organize: collection name works as keyword, re-sorts auto links, never moves manual ones", () => {
  const url = (id: string) => `https://www.threads.net/@someone/post/${id}`;
  const old = dbm.createCollection({ name: "Catchall", keywords: "pipeline" });
  dbm.upsertSavedPosts([post("r1", "pipeline for zephyrdeploy tips"), post("r2", "pipeline for zephyrdeploy tricks")]);
  assert.deepEqual(dbm.getPostCollections(url("r1")), [old.id]);

  // New collection with no tags: its name alone pulls matching auto-placed posts over.
  const named = dbm.createCollection({ name: "zephyrdeploy" });
  assert.deepEqual(dbm.getPostCollections(url("r1")), [named.id]);

  // A hand-placed post stays put even when another collection matches better.
  dbm.assignPostToCollection(url("r2"), old.id, "add");
  dbm.assignPostToCollection(url("r2"), named.id, "remove");
  dbm.upsertSavedPosts([post("r3", "unrelated")]);
  assert.deepEqual(dbm.getPostCollections(url("r2")), [old.id]);
});
