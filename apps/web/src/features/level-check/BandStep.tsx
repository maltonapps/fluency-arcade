"use client";

import type { Tile } from "@fluency-arcade/core/features/level-check/tiles";
import { wordLetters } from "@fluency-arcade/core/features/level-check/wordLetters";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import { type CSSProperties, Fragment, useId } from "react";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import l from "./level.module.css";

/** The tick on a tapped tile (board Lv59Kit), on a 6 × 5 pixel grid. */
export function Tick() {
  return (
    <svg
      className={l.tick}
      viewBox="0 0 6 5"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M5 0h1v1h-1zM4 1h1v1h-1zM3 2h1v1h-1zM0 2h1v1h-1zM1 3h1v1h-1zM2 3h1v2h-1z"
      />
    </svg>
  );
}

/** A tile's entry: it wraps between its words, and none is split, at a hyphen or in a script without spaces (#1447). */
function TileText({ text }: { text: string }) {
  return (
    <span>
      {text.split(" ").map((word, i) => (
        <Fragment key={i}>
          {i > 0 && " "}
          <span className={l.tileWord}>{word}</span>
        </Fragment>
      ))}
    </span>
  );
}

/**
 * A word band (board Lv59BDesk, second screen), a level band or a topic
 * band (#996) under its `name`: 15 tiles of its words and made-up words,
 * five columns on a desktop and three on a phone, each a toggle button
 * tapped as known; the count tapped beside NEXT.
 */
export function BandStep({
  pack,
  name,
  wordsLabel,
  tiles,
  tapped,
  onToggle,
  onNext,
}: {
  pack: LanguagePack;
  name: string;
  /** The tile group's accessible name. */
  wordsLabel: string;
  tiles: readonly Tile[];
  /** The ids of the tiles tapped as known. */
  tapped: readonly string[];
  onToggle: (id: string) => void;
  onNext: () => void;
}) {
  const t = useTranslations();

  const { target } = pack.meta;
  const headingId = useId();

  return (
    <section
      className={`${l.panel} ${l.gridPanel}`}
      aria-labelledby={headingId}
    >
      <span className={l.panelHead}>
        <h2 id={headingId} className={l.heading}>
          {t("levelCheck.bandHeading")}
        </h2>
        <span className={l.label}>{name}</span>
      </span>
      <p className={l.line}>{t("levelCheck.bandLine")}</p>
      <div role="group" aria-label={wordsLabel} className={l.bandGrid}>
        {tiles.map((tile, i) => {
          const on = tapped.includes(tile.id);

          return (
            <Button
              key={tile.id}
              className={`${l.bandTile} ${on ? l.bandTileOn : ""}`}
              aria-pressed={on}
              lang={target.code}
              dir={target.dir}
              style={{ "--letters": wordLetters(tile.text) } as CSSProperties}
              // eslint-disable-next-line jsx-a11y/no-autofocus -- focus moves to each new band's first tile, as it does to each new prompt (docs/standards/ui-and-accessibility.md section 6).
              autoFocus={i === 0}
              onClick={() => onToggle(tile.id)}
            >
              <TileText text={tile.text} />
              {on && <Tick />}
            </Button>
          );
        })}
      </div>
      <span className={l.panelFoot}>
        <span className={l.count}>
          {t("levelCheck.tapped", { n: tapped.length })}
        </span>
        <Button
          variant="primary"
          className={l.go}
          onClick={(e) => {
            // The next band's NEXT opens in this one's place: a double-click's second click must not end that band unseen.
            if (e.detail > 1) {
              return;
            }

            onNext();
          }}
        >
          {t("levelCheck.next")}
        </Button>
      </span>
    </section>
  );
}
