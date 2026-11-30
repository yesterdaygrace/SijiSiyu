// Splits scraped post text into body and Threads engagement counts. Pure, so it is easy to test.
const COUNT = /^\d+(\.\d+)?[KMB]?$/i;
// Dates as Threads prints them: 10/29/26, 2026-10-29, 2d.
const DATE = /^(\d{1,2}\/\d{1,2}\/\d{2,4}|\d{4}-\d{2}-\d{2}|\d+[hdwmy])$/i;

export function splitPostText(text: string, username: string) {
  const lines = text.split("\n");
  const handle = username.replace(/^@/, "").toLowerCase();
  // The card header already shows the handle and date, so drop them from the top of the text.
  while (lines.length && (lines[0].trim().replace(/^@/, "").toLowerCase() === handle || DATE.test(lines[0].trim()))) lines.shift();
  let n = 0;
  while (n < 4 && n < lines.length && COUNT.test(lines[lines.length - 1 - n].trim())) n++;
  // shortcut: needs 2+ trailing count lines so a post ending in a lone number (e.g. a year) stays intact.
  const counts = n >= 2 ? lines.splice(lines.length - n).map((l) => l.trim()) : [];
  return { body: lines.join("\n").trim(), counts };
}
