import { addDays, isDate } from "./pricing.ts";
/** What the command bar can open. `more` is other words for the same thing, so "landlord" finds the certificate. */
export type Item = { name: string; to: string; kind: string; more?: string };
const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
const NAMES = "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";
const WORD = new RegExp(`\\b(${NAMES})\\.? (\\d{1,2})(?:st|nd|rd|th)?\\b`), BACK = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)? (${NAMES})\\b`);
/** Reads a day out of what was typed: "Mar 3", "3 march", "3/14" or "in 30 days". The first such day on or after today, or null. */
export function readDay(text: string, today: string): string | null {
  const t = text.toLowerCase(), ahead = t.match(/\bin (\d{1,3}) days?\b/);
  if (ahead) return addDays(today, Number(ahead[1]));
  const word = t.match(WORD), back = t.match(BACK), slash = t.match(/\b(\d{1,2})\/(\d{1,2})\b/);
  const [m, d] = word ? [MONTHS.indexOf(word[1].slice(0, 3)) + 1, Number(word[2])] : back ? [MONTHS.indexOf(back[2].slice(0, 3)) + 1, Number(back[1])] : slash ? [Number(slash[1]), Number(slash[2])] : [0, 0];
  if (!m || !d) return null;
  const year = Number(today.slice(0, 4)), days = [year, year + 1].map((y) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
  return days.find((x) => isDate(x) && x >= today) ?? null;
}
/** Every typed word has to start a word in the item. Matches on the name come before matches on the other words. */
export function match(items: Item[], text: string): Item[] {
  const words = text.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w && !["a", "an", "the", "my", "i", "to", "for", "of", "how", "do", "is", "what", "whats", "if", "on"].includes(w));
  if (!words.length) return items;
  const has = (s: string, w: string) => s.toLowerCase().split(/[^a-z0-9]+/).some((x) => x.startsWith(w));
  const score = (x: Item) => words.every((w) => has(`${x.name} ${x.more ?? ""} ${x.kind}`, w)) ? words.filter((w) => has(x.name, w)).length + 1 : 0;
  return items.map((x) => [score(x), x] as const).filter(([n]) => n).sort((a, b) => b[0] - a[0]).map(([, x]) => x);
}
