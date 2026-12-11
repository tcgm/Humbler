// Selecting keys, to reveal them or mark them as redeemed in bulk, wherever
// keys are listed (the Keys tab, a bundle page, a Choice month). Revealing claims a key to your
// account (it can't be gifted afterwards), so it always takes two clicks.
import { useState, type Dispatch, type SetStateAction } from "react";
import type { KeyEntry } from "@shared/types";
import { useStore } from "../store";
import { platformOf } from "../util";
import { ArmButton } from "./ui";

/** can be revealed now: unrevealed, and not before Humble's release date for it */
export const canReveal = (k: KeyEntry) => k.status === "unused" && !(k.availableFrom && Date.parse(k.availableFrom) > Date.now());

/** revealed, with no record yet that it was redeemed */
const canMark = (k: KeyEntry) => k.status === "revealed" && !k.platformRedeemed && !k.autoRedeemed;
/** you recorded it as redeemed (not Humble, which can't be undone here) */
const isMarked = (k: KeyEntry) => k.status === "revealed" && !!k.platformRedeemed && !k.platformRedeemed.auto;

export type Selection = [Set<string>, Dispatch<SetStateAction<Set<string>>>];

export function useKeySelection(): Selection {
  return useState<Set<string>>(() => new Set());
}

/** The checkbox on a key's row. */
export function KeyCheck({ k, sel: [sel, setSel], title }: { k: KeyEntry; sel: Selection; title?: string }) {
  return (
    <input
      type="checkbox"
      className="key-check"
      title={title ?? (canReveal(k) ? "Select for Reveal selected" : canMark(k) ? "Select for Mark as redeemed" : "Select")}
      checked={sel.has(k.id)}
      onChange={(e) =>
        setSel((s) => {
          const n = new Set(s);
          if (e.target.checked) n.add(k.id);
          else n.delete(k.id);
          return n;
        })
      }
    />
  );
}

/** "Mark as redeemed (N)" for the selected keys. When they're all marked already it takes the marks off (two clicks:
 *  their dates go with them). Marking leaves just the newly marked keys selected, so that undoes exactly what it did. */
function MarkSelected({ keys, sel: [sel, setSel] }: { keys: KeyEntry[]; sel: Selection }) {
  const { setRedeemed } = useStore();
  const picked = keys.filter((k) => sel.has(k.id));
  const todo = picked.filter(canMark);
  const marked = picked.filter(isMarked);
  if (!todo.length && marked.length)
    return (
      <ArmButton className="hb-btn ghost" title="Take the redeemed mark off the selected keys" armedText={`Unmark ${marked.length}? Click again`} onFire={() => setRedeemed(marked, false)}>
        {`Mark as not redeemed (${marked.length})`}
      </ArmButton>
    );
  return (
    <button
      className="hb-btn ghost"
      disabled={!todo.length}
      title={todo.length ? "Record that you've activated the selected keys yourself (the revealed ones not marked yet)" : "Select revealed keys you've activated yourself, to record it"}
      onClick={async () => {
        await setRedeemed(
          todo.map((k) => ({ id: k.id, platform: platformOf(k).name || null })),
          true,
        );
        setSel(new Set(todo.map((k) => k.id)));
      }}
    >
      {`Mark as redeemed${todo.length ? ` (${todo.length})` : ""}`}
    </button>
  );
}

/** "Select all · Select unrevealed · Clear", Mark as redeemed (N) and the two-click Reveal selected (N) button, for `keys` (the ones in view).
 *  The selection also feeds Export (see selectedOr). */
export function RevealSelected({ keys, sel: [sel, setSel], selectLinks = true }: { keys: KeyEntry[]; sel: Selection; selectLinks?: boolean }) {
  const { busy, revealKeys, revealing } = useStore();
  const revealable = keys.filter((k) => sel.has(k.id) && canReveal(k));
  const unrevealed = keys.filter(canReveal);
  const selectedHere = keys.filter((k) => sel.has(k.id)).length;
  const only = (ks: KeyEntry[]) => setSel(new Set(ks.map((k) => k.id)));
  return (
    <span className="reveal-selected">
      {selectLinks && keys.length > 0 && (
        <>
          {selectedHere < keys.length && (
            <a title="Select every key here (for Mark as redeemed, Export or Reveal selected)" onClick={() => only(keys)}>
              Select all ({keys.length})
            </a>
          )}
          {unrevealed.length > 0 && !(selectedHere === unrevealed.length && unrevealed.every((k) => sel.has(k.id))) && (
            <a title="Select only the keys here that can be revealed" onClick={() => only(unrevealed)}>
              Select unrevealed ({unrevealed.length})
            </a>
          )}
          {selectedHere > 0 && (
            <a title="Unselect everything" onClick={() => setSel(new Set())}>
              Clear ({selectedHere})
            </a>
          )}
        </>
      )}
      <MarkSelected keys={keys} sel={[sel, setSel]} />
      <ArmButton
        className="hb-btn"
        disabled={!revealable.length || busy}
        title={
          !unrevealed.length
            ? "Every key here is already revealed (or can't be revealed yet)"
            : !revealable.length
              ? "Tick the unrevealed keys to reveal (or Select unrevealed)"
              : "Reveals the selected keys one at a time. Revealed keys can't be gifted afterwards."
        }
        armedText={`Reveal ${revealable.length} key${revealable.length === 1 ? "" : "s"}? Click again`}
        onFire={async () => {
          const res = await revealKeys(revealable.map((k) => k.id));
          if (res?.results) setSel((s) => new Set([...s].filter((id) => !res.results!.some((r) => r.ok && r.id === id))));
        }}
      >
        {revealing.length ? (
          <>
            <span className="spinner" aria-hidden /> Revealing… ({revealing.length} left)
          </>
        ) : (
          `Reveal selected${revealable.length ? ` (${revealable.length})` : ""}`
        )}
      </ArmButton>
    </span>
  );
}

/** For Export: the selected keys when any are selected, else all of them. */
export function selectedOr(keys: KeyEntry[], sel: Set<string>, scope: string): { keys: KeyEntry[]; scope: string } {
  const picked = keys.filter((k) => sel.has(k.id));
  return picked.length ? { keys: picked, scope: `the ${picked.length} selected key${picked.length === 1 ? "" : "s"} in ${scope}` } : { keys, scope };
}
