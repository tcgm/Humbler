// Title matching, shared by the main process (notifications) and the UI
// (wishlists, My Steam, On Sale). Humble's data rarely has Steam app ids, so
// games are matched by title at two strengths:
//   exact:  the same title once case, punctuation and ™/®/(tm) are ignored
//   likely: the same once edition words ("Deluxe Edition", "(Steam)",
//           "- Complete Edition", a leading "The"/"A") are dropped too, so
//           "LEGO® DC Super-Villains (DELUXE EDITION)" finds "LEGO DC Super-Villains"

/** Lowercase, no ™/®/©, punctuation to single spaces. */
export const normTitle = (s: unknown): string =>
  String(s ?? "")
    .toLowerCase()
    .replace(/[™®©]/g, "")
    .replace(/&amp;/g, "&")
    .replace(/[^a-z0-9&]+/g, " ")
    .trim();

const strip = (s: string) =>
  String(s || "")
    .replace(/\((?:tm|r|c)\)/gi, " ")
    .replace(/\s*[([]\s*steam(?:\s+key)?\s*[)\]]\s*$/i, "")
    .replace(/\s+[-–—:]\s*steam(?:\s+key)?\s*$/i, "");

/** exact-match form */
export const exactTitle = (s: string): string => normTitle(strip(s));

const EDITION_WORD =
  /\s(?:(?:digital\s)?(?:super\s)?deluxe|ultimate|complete|definitive|premium|gold|goty|game of the year|enhanced|special|collectors?|anniversary|standard|legendary|deluxe|awesome|first month|director s cut)(?:\s(?:edition|collection|version|pack))?$/;

/** likely-match form: edition words and leading articles dropped */
export function looseTitle(s: string): string {
  let t = exactTitle(s).replace(/(?:^|\s)(?:the\s)?(?:complete\s)?(?:edition|collection)$/, "").trim();
  for (let prev = ""; prev !== t; ) {
    prev = t;
    t = t.replace(EDITION_WORD, "").trim();
  }
  return t.replace(/^(?:the|a)\s/, "");
}

// ---- reworded titles (game-dev assets, audio packs, ebooks) -----------------
//
// Humble sells the same asset again and again, worded a little differently
// each time: "Cyber Warfare - SFX PACK" / "Cyber Warfare", "Modular Castle
// Kit" / "Castle Modular Kit", "... (FAB Professional License Key)". The
// third strength, "reworded", compares the words that matter in any order.
// Numbers always count, so "Vol 1" never matches "Vol 2".

/** Said about how an item is delivered or which series it's sold in, not what it is. Only dropped at the end, set off by a dash or in brackets. */
const PACKAGING =
  /\s*(?:[([]\s*(?:fab\b[^)\]]*|(?:for\s+)?(?:unreal(?:\s+engine)?(?:\s*\d)?|ue\s*[45]?|unity)(?:\s+(?:key|version|edition))?|(?:epic|steam|download|[a-z ]*license(?:\s+key)?))\s*[)\]]|\s[-–—]\s*(?:fab\b.*|(?:unreal(?:\s+engine)?|unity)(?:\s+(?:key|version|edition))?|audio hero(?:\s+download)?|game audio collection|sfx pack))\s*$/i;

const ROMAN: Record<string, string> = { i: "1", ii: "2", iii: "3", iv: "4", v: "5", vi: "6", vii: "7", viii: "8", ix: "9", x: "10" };
const FILLER = new Set(["the", "a", "an", "and", "of", "for", "with", "in", "to", "by", "&", "n", "vol"]);

/** reworded-match form: the words that matter, sorted ("" when too little is left to go by) */
export function rewordedTitle(s: string): string {
  let t = strip(s);
  for (let prev = ""; prev !== t; ) {
    prev = t;
    t = t.replace(PACKAGING, "");
  }
  t = normTitle(t)
    .replace(/&/g, " ")
    .replace(/\b(?:world war|ww) ?(?:2|ii)\b/g, "ww2")
    .replace(/\b(?:volume|vol|v)\s?0*(\d+)\b/g, "vol $1")
    .replace(/\b(?:volume|vol)\s([ivx]+)\b/g, (m, r: string) => (ROMAN[r] ? `vol ${ROMAN[r]}` : m))
    .replace(/\bsci fi\b/g, "scifi")
    .replace(/\blo fi\b/g, "lofi")
    .replace(/\bf (?=\w)/g, "female ")
    .replace(/\bm (?=\w)/g, "male ");
  const words = [...new Set(t.split(/\s+/).filter((w) => w && !FILLER.has(w)))].sort();
  // one short word ("Love", "Desert") says too little to call two things the same
  return words.length > 1 || (words[0]?.length ?? 0) >= 8 ? words.join(" ") : "";
}

/** The numbers in a title that tell two items apart (volumes, versions, years), sorted */
export const numbersIn = (s: string): string =>
  rewordedTitle(s)
    .split(" ")
    .filter((w) => /^\d+$/.test(w))
    .join(" ");

/**
 * The part of a Humble machine name that names the item, without the bundle
 * and delivery after it: "castle_modular_kit_endofyear…bundle_softwarebundle"
 * and "castlemodularkit_bundle_epic" are both "castlemodularkit". Machine
 * names often keep an item's old title when its shown one is reworded.
 * "" when it's too short to go by.
 */
export function machineStem(key: string | null | undefined): string {
  const parts = String(key ?? "").toLowerCase().split("_").filter(Boolean);
  let end = parts.findIndex((p, i) => i > 0 && (/bundle|.collection\d*$/.test(p) || MACHINE_TAIL.test(p)));
  if (end < 0) end = parts.length;
  // "<item>_<bundle's code>_softwarebundle": the code needn't have "bundle" in it
  if (end > 1 && /^(?:software|book)bundle$/.test(parts[end] ?? "")) end -= 1;
  const stem = parts.slice(0, end).join("").replace(/[^a-z0-9]+/g, "");
  return stem.length >= 10 ? stem : "";
}
const MACHINE_TAIL = /^(?:steam|epic|gog|row|fab|otherkey(?:type)?|download|choice|audiohero|sfxpack|gamedevmarket|unrealengine|unreal|unity|key)$/;

/** The engine an asset is for, when its wording says just one: the Unity and Unreal versions are separate licenses. */
export function engineOf(...texts: (string | null | undefined)[]): "unreal" | "unity" | null {
  for (const t of texts) {
    const unreal = /unreal|\bue ?[45]\b|\bfab\b|_fab\b/i.test(t || "");
    const unity = /\bunity|_unity|unity[a-z0-9]*bundle/i.test(t || "");
    if (unreal !== unity) return unreal ? "unreal" : "unity";
    if (unreal && unity) return null;
  }
  return null;
}
