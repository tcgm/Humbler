// Is something in a bundle on sale already in your library, when its title
// isn't the one you have it under? Shared by the On Sale tab and the
// notifications. From surest to least sure:
//   exact:    Humble's own id: a library item's machine name is one of the
//             skus the store item is delivered as
//   tier:     the same, but the sku is the key for a whole tier (assets are
//             often sold as one key per tier, so your library only lists the key)
//   reworded: the same machine name but for the bundle it was sold in, or the
//             same words in another order (titles.ts), with nothing saying
//             otherwise: another volume, another engine, another maker
import { engineOf, machineStem, numbersIn, rewordedTitle } from "./titles";
import type { StoreItem } from "./types";

/** Something in your library, as much of it as matching needs. */
export interface LibraryTitle {
  title: string;
  machineName: string;
  bundle: string;
}

export type StoreMatchHow = "exact" | "tier" | "reworded";

export interface StoreMatchIndex<T extends LibraryTitle> {
  byId: Map<string, T[]>;
  byStem: Map<string, T[]>;
  byWords: Map<string, T[]>;
}

export function indexForStore<T extends LibraryTitle>(list: Iterable<T>): StoreMatchIndex<T> {
  const idx: StoreMatchIndex<T> = { byId: new Map(), byStem: new Map(), byWords: new Map() };
  const add = (m: Map<string, T[]>, k: string, v: T) => {
    if (!k) return;
    const have = m.get(k);
    if (have) have.push(v);
    else m.set(k, [v]);
  };
  for (const l of list) {
    add(idx.byId, l.machineName, l);
    add(idx.byStem, machineStem(l.machineName), l);
    add(idx.byWords, rewordedTitle(l.title), l);
  }
  return idx;
}

/** "bt30_<bundle>_softwarebundle", "<bundle>_softwarebundle_bt30". ("<game>_bt13_bundle_steam" is just that game's key.) */
const TIER_SKU = /^bt?\d+_|_bt\d+$/;

// Generic names ("Country Music Pack") are used by several makers. Humble's
// library doesn't say who made an item, except that Audio Hero's thousands of
// packs are labelled with one of these.
const AUDIO_HERO = /audio ?hero|game ?audio ?collection/i;

function sameThing(item: StoreItem, bundle: string, l: LibraryTitle): boolean {
  if (numbersIn(item.title) !== numbersIn(l.title)) return false;
  const a = engineOf(item.title, item.machineName, bundle);
  const b = engineOf(l.title, l.machineName, l.bundle);
  if (a && b && a !== b) return false;
  // an Audio Hero pack is only ever another Audio Hero pack
  return !AUDIO_HERO.test(`${l.title} ${l.machineName}`) || AUDIO_HERO.test(item.maker || item.machineName || "");
}

/** What in your library is this store item, under another title. */
export function matchStoreItem<T extends LibraryTitle>(item: StoreItem, bundle: string, idx: StoreMatchIndex<T>): { it: T; how: StoreMatchHow }[] {
  const out = new Map<T, StoreMatchHow>();
  for (const sku of item.skus || []) for (const l of idx.byId.get(sku) || []) if (!out.has(l)) out.set(l, TIER_SKU.test(sku) ? "tier" : "exact");
  const maybe = [...(idx.byStem.get(machineStem(item.machineName)) || []), ...(idx.byWords.get(rewordedTitle(item.title)) || [])];
  for (const l of maybe) if (!out.has(l) && sameThing(item, bundle, l)) out.set(l, "reworded");
  return [...out].map(([it, how]) => ({ it, how }));
}
