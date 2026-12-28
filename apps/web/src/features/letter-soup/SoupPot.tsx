"use client";

import { LETTER_SOUP } from "@fluency-arcade/core/config/letterSoup";
import { cellAfterKey } from "@fluency-arcade/core/features/letter-soup/soupGrid";
import {
  type CellLook,
  cellLook,
  flamesLit,
} from "@fluency-arcade/core/features/letter-soup/soupLook";
import type {
  Bowl,
  SoupState,
} from "@fluency-arcade/core/features/letter-soup/soupRun";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import {
  type CSSProperties,
  type KeyboardEvent,
  useEffect,
  useRef,
  useState,
} from "react";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { SoupBand } from "./SoupBand";

import s from "./letterSoup.module.css";

/** A letter's tile by how it looks; a wrong pick's two shakes are alike and take turns, so the next one replays. */
const LOOK = {
  held: s.held,
  found: s.found,
  left: s.left,
  plain: "",
} as const satisfies Record<Exclude<CellLook, "wrong">, string>;

/** The time bar: a strip of gas flames along the pot's top rim, going out one by one from the right. */
function Flames({ state }: { state: SoupState }) {
  const t = useTranslations();

  const max = LETTER_SOUP.flames;
  const lit = flamesLit(state);

  return (
    <div
      className={s.flames}
      role="meter"
      aria-label={t("letterSoup.timeAria", { n: lit, max })}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={lit}
    >
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={i < lit ? s.flame : s.flameOut} />
      ))}
    </div>
  );
}

/** Each letter's place in the word it was found in, so a found word's tiles turn teal one by one. */
function foundOrder(bowl: Bowl, found: readonly number[]) {
  const order = new Map<number, number>();

  for (const place of found) {
    bowl.pot.placed[place]?.cells.forEach((cell, i) => order.set(cell, i));
  }

  return order;
}

/**
 * A bowl's letters: one grid with a moving focus. The arrow keys move
 * between letters, Enter or Space presses the focused one, and focus starts
 * on the first letter as the bowl is dealt. Keyed by the pot, so each bowl
 * starts afresh.
 */
function Letters({
  state,
  bowl,
  pack,
  onPress,
}: {
  state: SoupState;
  bowl: Bowl;
  pack: PackShell;
  onPress: (cell: number) => void;
}) {
  const t = useTranslations();
  const ref = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);

  const { side, letters } = bowl.pot;
  const { target } = pack.meta;
  const order = foundOrder(bowl, state.found);
  const shake = state.wrongKey % 2 ? s.wrong : s.wrongAgain;

  useEffect(() => {
    ref.current
      ?.querySelector<HTMLElement>('[data-cell="0"]')
      ?.focus({ preventScroll: true });
  }, []);

  const onKeyDown = (e: KeyboardEvent) => {
    const next = cellAfterKey(side, at, e.key);

    if (next === null || e.altKey || e.ctrlKey || e.metaKey) {
      return;
    }

    e.preventDefault();
    setAt(next);
    ref.current
      ?.querySelector<HTMLElement>(`[data-cell="${next}"]`)
      ?.focus({ preventScroll: true });
  };

  return (
    <div
      ref={ref}
      className={s.letters}
      role="group"
      aria-label={t("letterSoup.potAria", { side })}
    >
      {/* Index keys: a pot's letters never move. */}
      {letters.map((letter, cell) => {
        const look = cellLook(state, cell);

        return (
          <Button
            key={cell}
            data-cell={cell}
            className={`${s.cell} ${look === "wrong" ? shake : LOOK[look]}`}
            style={{ "--i": order.get(cell) ?? 0 } as CSSProperties}
            tabIndex={cell === at ? 0 : -1}
            aria-pressed={look === "held"}
            aria-label={t("letterSoup.cellAria", {
              letter,
              row: Math.floor(cell / side) + 1,
              column: (cell % side) + 1,
              look,
            })}
            onFocus={() => setAt(cell)}
            onKeyDown={onKeyDown}
            onClick={() => onPress(cell)}
          >
            <span lang={target.code} dir={target.dir}>
              {letter}
            </span>
          </Button>
        );
      })}
    </div>
  );
}

/**
 * The pot, seen from above (#1290): the flames of its time bar along the
 * top rim, then the broth with a bowl's letters on noodle tiles. Before a
 * bowl is dealt its lid is on, with no letters; at GO the lid lifts.
 */
export function SoupPot({
  state,
  pack,
  side,
  onPress,
}: {
  state: SoupState;
  pack: PackShell;
  /** The pot's side before a bowl is dealt: the ready screen's difficulty. */
  side: number;
  onPress: (cell: number) => void;
}) {
  const { dealt, pots } = state;

  return (
    <div className={s.pot}>
      <Flames state={state} />
      <SoupBand state={state} pack={pack} rim />
      <div className={s.broth}>
        {dealt ? (
          <Letters
            key={pots}
            state={state}
            bowl={dealt}
            pack={pack}
            onPress={onPress}
          />
        ) : (
          <div className={s.letters} aria-hidden="true">
            {Array.from({ length: side * side }, (_, i) => (
              <span key={i} className={s.cell} />
            ))}
          </div>
        )}
        <span
          className={`${s.lid} ${dealt ? s.lidOff : ""}`}
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
