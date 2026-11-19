// Pure topic analysis for auto-organizing saved posts into collections.
// No database access here so the logic stays easy to test.

export interface TopicPost {
  permalink: string;
  text: string;
  username: string;
}

export interface KeywordCollection {
  id: string;
  keywords: string;
  createdAt: number;
}

export interface DiscoveredTopic {
  seed: string;
  name: string;
  keywords: string[];
  permalinks: string[];
}

export const MIN_CLUSTER_SIZE = 4;
export const MAX_NEW_COLLECTIONS_PER_RUN = 8;

export function parseKeywords(csv: string): string[] {
  return csv
    .split(",")
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean);
}

function keywordMatches(haystack: string, kw: string): boolean {
  if (kw.length >= 4) return haystack.includes(kw);
  // Short keywords ("go", "ui", "ai") must be whole words, otherwise "ui" hits "building" and "go" hits "google".
  const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`).test(haystack);
}

/** Keyword score = total length of distinct matched keywords (longer = more specific). */
export function scorePost(post: TopicPost, keywords: string[]): number {
  const haystack = `${post.text} ${post.username}`.toLowerCase();
  let score = 0;
  for (const kw of new Set(keywords)) {
    if (keywordMatches(haystack, kw)) score += kw.length;
  }
  return score;
}

/** Best collection for a post: highest score, ties go to the older collection. Null when nothing matches. */
export function pickBestCollection(post: TopicPost, collections: KeywordCollection[]): string | null {
  let best: { id: string; score: number; createdAt: number } | null = null;
  for (const col of collections) {
    const score = scorePost(post, parseKeywords(col.keywords));
    if (score <= 0) continue;
    if (!best || score > best.score || (score === best.score && col.createdAt < best.createdAt)) {
      best = { id: col.id, score, createdAt: col.createdAt };
    }
  }
  return best?.id ?? null;
}

// Variants that should count as one topic.
const ALIASES: Record<string, string> = {
  golang: "golang",
  goroutine: "golang",
  goroutines: "golang",
  gofmt: "golang",
  gopher: "golang",
  k8s: "kubernetes",
  kubernetes: "kubernetes",
  wfh: "remote",
  remote: "remote",
  llm: "llm",
  llms: "llm",
  js: "javascript",
  javascript: "javascript",
  ts: "typescript",
  typescript: "typescript",
  postgres: "postgres",
  postgresql: "postgres",
};

const DISPLAY: Record<string, string> = {
  golang: "Golang",
  llm: "LLM",
  ai: "AI",
  css: "CSS",
  sql: "SQL",
  api: "API",
  ui: "UI",
  ux: "UX",
  kubernetes: "Kubernetes",
  javascript: "JavaScript",
  typescript: "TypeScript",
};

const STOPWORDS = new Set(
  (
    // Platform noise
    "translate threads thread replying reply replies view views activity http https www com net like likes " +
    "post posts repost reposted quote quoted follow followers following more show share sharing saved " +
    // English
    "the and for that this with you your are was were have has had not but all can will just about from they them their " +
    "what when where which who how why would could should been being into than then too very also its our out one two " +
    "get got getting make made making use used using way new now only some any more most other such own same here there " +
    "dont doesnt didnt cant wont isnt arent wasnt its thats youre theyre ive im lets let still even much many " +
    "really every thing things people want need like know think see say says said going gonna still always never " +
    "because while after before over under again once between through during each few both own off down " +
    // Indonesian
    "yang dan di ke dari ini itu untuk dengan atau tapi tetapi juga bisa ada tidak gak ga nggak enggak engga ngga " +
    "udah sudah belum masih lagi aja saja deh dong sih kok lah nih tuh kan banget bgt sangat lebih paling " +
    "jadi jadinya karena kalau kalo kayak kaya seperti sama saya aku gue gua lu lo kamu kita kami mereka dia " +
    "buat bikin bikinin pake pakai dipake mau pengen ingin harus musti perlu bakal akan sedang lagi baru dulu nanti " +
    "banyak sedikit semua setiap beberapa para sebuah seorang suatu apa siapa kapan dimana mana gimana bagaimana kenapa " +
    "kemudian lalu terus habis sebelum setelah sampai hingga ketika saat waktu hari tahun bulan minggu " +
    "dalam pada oleh dapat dari akan dengan antara tanpa lewat melalui terhadap tentang agar supaya biar " +
    "orang punya milik hal cara bukan bukannya memang emang pasti mungkin sebenarnya sebenernya malah padahal " +
    "gitu gini begitu begini gitu aja doang kok yah ya yaa nya lah kah pun jangan ayo yuk coba udh udah " +
    "mulai selesai bisa bisakah bakalan kalian anda ujung akhir awal pertama kedua ketiga satu dua tiga " +
    "menurut ternyata katanya soalnya makanya tau tahu bilang kasih ngasih liat lihat dapet dapat kali gara " +
    "terbaik bagus baik jelek buruk besar kecil tinggi rendah panjang pendek sekali banget bener benar salah"
  ).split(/\s+/),
);

function normalizeToken(raw: string): string | null {
  let t = raw;
  if (t.length < 3 || t.length > 24) return null;
  const alias1 = ALIASES[t];
  if (alias1) return alias1;
  // Cheap English plural fold ("agents" -> "agent"), skipping short words and "-ss" endings.
  if (t.length > 4 && t.endsWith("s") && !t.endsWith("ss")) t = t.slice(0, -1);
  const alias2 = ALIASES[t];
  if (alias2) return alias2;
  if (STOPWORDS.has(t) || STOPWORDS.has(raw)) return null;
  if (/^\d+$/.test(t)) return null;
  return t;
}

/** Distinct, normalized topic terms for one post. */
export function extractTerms(post: TopicPost): Set<string> {
  const text = post.text
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/@[a-z0-9._]+/g, " ");
  const terms = new Set<string>();
  for (const raw of text.match(/[a-z][a-z0-9+#]*/g) ?? []) {
    const t = normalizeToken(raw);
    if (t) terms.add(t);
  }
  return terms;
}

function titleFor(term: string): string {
  return DISPLAY[term] ?? term.charAt(0).toUpperCase() + term.slice(1);
}

/**
 * Greedy topic discovery over posts that no collection claimed.
 * Repeatedly takes the term shared by the most remaining posts; each post lands in at most one cluster.
 * Clusters smaller than MIN_CLUSTER_SIZE are never created, so weak matches stay uncategorised.
 */
export function discoverTopics(
  posts: TopicPost[],
  options: { exclude?: Set<string>; minSize?: number; maxTopics?: number } = {},
): DiscoveredTopic[] {
  const minSize = options.minSize ?? MIN_CLUSTER_SIZE;
  const maxTopics = options.maxTopics ?? MAX_NEW_COLLECTIONS_PER_RUN;
  const banned = new Set(options.exclude ?? []);

  let remaining = posts.map((p) => ({ post: p, terms: extractTerms(p) }));
  const topics: DiscoveredTopic[] = [];

  while (topics.length < maxTopics && remaining.length >= minSize) {
    const df = new Map<string, number>();
    for (const r of remaining) for (const t of r.terms) df.set(t, (df.get(t) ?? 0) + 1);

    // A term shared by most leftovers is generic, not a topic.
    // The percentage only means something with enough leftovers.
    const maxDf = remaining.length >= 20 ? Math.max(minSize, Math.floor(remaining.length * 0.5)) : remaining.length;
    let seed: string | null = null;
    let seedDf = 0;
    for (const [term, count] of df) {
      if (banned.has(term) || count < minSize || count > maxDf) continue;
      if (
        count > seedDf ||
        (count === seedDf && seed !== null && (term.length > seed.length || (term.length === seed.length && term < seed)))
      ) {
        seed = term;
        seedDf = count;
      }
    }
    if (!seed) break;

    const members = remaining.filter((r) => r.terms.has(seed!));
    // Strongly co-occurring terms become extra keywords so later posts on the topic match too.
    const co = new Map<string, number>();
    for (const m of members) for (const t of m.terms) if (t !== seed) co.set(t, (co.get(t) ?? 0) + 1);
    const extras = [...co.entries()]
      .filter(([t, c]) => c >= Math.ceil(members.length * 0.6) && !banned.has(t))
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 4)
      .map(([t]) => t);

    topics.push({
      seed,
      name: titleFor(seed),
      keywords: [seed, ...extras],
      permalinks: members.map((m) => m.post.permalink),
    });
    banned.add(seed);
    const taken = new Set(members.map((m) => m.post.permalink));
    remaining = remaining.filter((r) => !taken.has(r.post.permalink));
  }

  return topics;
}
