export function splitKeywords(csv: string): string[] {
  return [...new Set(csv.split(",").map((k) => k.trim().toLowerCase()).filter(Boolean))];
}

/** Occurrences of a keyword in text. Short keywords must be whole words ("ui" must not hit "building"), same rule as src/topics.ts. */
export function countKeyword(text: string, kw: string): number {
  const esc = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(kw.length >= 4 ? esc : `(?<![a-z0-9])${esc}(?![a-z0-9])`, "g");
  return text.toLowerCase().match(re)?.length ?? 0;
}

// Stable color per keyword, so a tag looks the same in posts, sidebar and while typing.
export function keywordStyle(kw: string) {
  let h = 0;
  for (const ch of kw) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return { color: `hsl(${h} 80% 70%)`, borderColor: `hsl(${h} 60% 35%)`, backgroundColor: `hsl(${h} 60% 14%)` };
}
