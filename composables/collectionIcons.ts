// Picks one icon per collection from its name and keywords. Pure, so it is easy to test.
// Inner SVG markup (lucide, 24x24 stroke icons).
export const ICONS: Record<string, string> = {
  bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
  folder: '<path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/>',
  code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
  layout: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/>',
  "book-open": '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  lightbulb: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
  terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>',
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
  cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
  cpu: '<rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9"/><path d="M15 2v2M15 20v2M2 15h2M2 9h2M20 15h2M20 9h2M9 2v2M9 20v2"/>',
  sparkles: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
  bot: '<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2M20 14h2M15 13v2M9 13v2"/>',
  house: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  video: '<path d="m16 13 5.2 3.5a.5.5 0 0 0 .8-.4V7.9a.5.5 0 0 0-.8-.4L16 11"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
  dollar: '<line x1="12" x2="12" y1="2" y2="22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  briefcase: '<rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
  trending: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  message: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  star: '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>',
};

// Order matters: first match wins. Narrow topics come before broad ones ("dev").
const RULES: Array<[RegExp, string]> = [
  [/\b(devops|docker|kubernetes|k8s|infra\w*|cloud|aws|deploy\w*)\b/, "cloud"],
  [/\b(ai|llms?|ml|gpt|neural)\b/, "cpu"],
  [/\bprompts?\b/, "terminal"],
  [/\b(agents?|bots?)\b/, "bot"],
  [/\b(claude|anthropic|chatgpt)\b/, "sparkles"],
  [/\b(remote|wfh|home|kerja)\b/, "house"],
  [/\b(videos?|films?|youtube|reels?|clips?)\b/, "video"],
  [/\b(affiliate|money|finance|income|sales|revenue)\b/, "dollar"],
  [/\b(design|ui|ux|css|figma)\b/, "layout"],
  [/\b(books?|read\w*|articles?|learn\w*|courses?|study)\b/, "book-open"],
  [/\b(jobs?|career|hiring|resume)\b/, "briefcase"],
  [/\b(security|privacy|hack\w*|auth)\b/, "shield"],
  [/\b(market\w*|growth|seo|startups?|business|saas)\b/, "trending"],
  [/\b(music|audio|podcasts?)\b/, "music"],
  [/\b(photos?|images?|pictures?)\b/, "image"],
  [/\b(health|gym|fitness|food)\b/, "heart"],
  [/\b(databases?|sql|db|postgres)\b/, "database"],
  [/\b(cli|shell|terminal|linux)\b/, "terminal"],
  [/\b(tools?|automation|workflow)\b/, "wrench"],
  [/\b(ideas?|projects?|products?)\b/, "lightbulb"],
  [/\b(code|coding|dev\w*|go|golang|rust|python|programming)\b/, "code"],
  [/\b(news|web|internet)\b/, "globe"],
  [/\b(threads?|quotes?|tweets?)\b/, "message"],
];
// Used when nothing in the name or keywords says anything, so collections still differ.
const POOL = ["star", "globe", "message", "wrench", "heart", "image", "music", "shield", "briefcase", "trending", "database", "sparkles"];

function matches(text: string): string[] {
  return RULES.filter(([re]) => re.test(text)).map(([, icon]) => icon);
}

export interface IconInput {
  id: string;
  name: string;
  icon?: string;
  keywords?: string;
}

/** Icon key per collection id; no two collections share one until the icon set runs out. */
export function assignIcons(cols: IconInput[]): Record<string, string> {
  const out: Record<string, string> = {};
  const used = new Set<string>();
  const rest: IconInput[] = [];
  for (const c of cols) {
    // An icon the user picked on purpose is kept; "bookmark"/"folder" are just the defaults.
    if (c.icon && ICONS[c.icon] && c.icon !== "bookmark" && c.icon !== "folder" && !used.has(c.icon)) {
      out[c.id] = c.icon;
      used.add(c.icon);
    } else rest.push(c);
  }
  for (const c of rest) {
    const candidates = [...matches(c.name.toLowerCase()), ...matches((c.keywords || "").toLowerCase()), ...POOL];
    out[c.id] = candidates.find((i) => !used.has(i)) ?? "folder";
    used.add(out[c.id]);
  }
  return out;
}
