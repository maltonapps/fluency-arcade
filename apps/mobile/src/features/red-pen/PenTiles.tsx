import type { Tapped } from "@fluency-arcade/core/features/red-pen/redPenRun";
import type { LangText, PenSentence } from "@fluency-arcade/core/game/types";
import { type ComponentRef, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { heldRange } from "@/lib/pixelSteps";
import { SLOP_44 } from "@/lib/tapSlop";
import { useArrowFocus } from "@/lib/useArrowFocus";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useScreenSize } from "@/lib/useScreenSize";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { useTileFocus } from "@/lib/useTileFocus";
import { useWide } from "@/lib/WideScreen";

import duster from "../../../assets/brand/red-pen/duster.png";
import type { BoardLayout } from "./boardLayout";
import { PenTile, type TileMarks } from "./PenTile";
import { Reveal } from "./Reveal";
import { formShift, TILE, tileRows } from "./tileRows";

/** The web's `wipeOn` and `dusterWipe`: three steps of 100 ms, from nothing to the whole sentence. */
const WIPE = { ms: 300, parts: [0, 0.5, 1] } as const;

/** Room round the sentence that the wipe doesn't cut: the ring, the right form and the cross reach out of the tiles. */
const OUT = 20;

/** The duster crossing the board ahead of the sentence, then gone. */
function Duster({ width, art }: { width: number; art: number }) {
  // A fourth share after the wipe's three hides it.
  const clock = useSpriteClock({
    ms: (WIPE.ms * 4) / 3,
    still: false,
    once: true,
  });
  const across = width - 14 * art;

  return (
    // The words under it take the press and the mouse.
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.Image
        source={duster}
        fadeDuration={0}
        style={[
          styles.duster,
          {
            width: 14 * art,
            height: 8 * art,
            marginTop: -4 * art,
            opacity: clock.interpolate(heldRange([1, 1, 1, 0])),
            transform: [
              {
                translateX: clock.interpolate(
                  heldRange([...WIPE.parts, 1].map((part) => part * across)),
                ),
              },
            ],
          },
        ]}
      />
    </View>
  );
}

/** A desktop's keys on the tiles: the arrows move between them, and the first takes the focus at each new sentence. */
function useTileKeys(
  pen: PenSentence,
  live: boolean,
  rows: readonly (readonly unknown[])[],
) {
  const tiles = useRef<ComponentRef<typeof View>>(null);
  const wide = useWide() !== null;

  useArrowFocus(tiles);
  useTileFocus(tiles, {
    live: live && wide,
    tiles: pen.tiles,
    columns: rows.map((row) => row.length).join(),
  });

  return tiles;
}

/**
 * The sentence's tiles in order (#1453), chalked on behind a duster, in rows
 * worked out before they are drawn (`tileRows`). Mounted afresh for each
 * sentence.
 */
export function PenTiles({
  pen,
  lang,
  shown,
  tapped,
  fixing,
  live,
  layout,
  onTap,
}: {
  pen: PenSentence;
  lang: LangText;
  /** Whether the wrong tile is shown: after the outcome, and during HARD's fix. */
  shown: boolean;
  tapped: Tapped | null;
  fixing: boolean;
  live: boolean;
  layout: BoardLayout;
  onTap: (index: number) => void;
}) {
  const t = useTranslations();
  const reduceMotion = useReduceMotion();
  const { fontScale } = useScreenSize();
  const { font, rows } = tileRows(pen.tiles, layout, fontScale);
  const { roomWidth, rowGap, art } = layout;
  const marksOf = (index: number): TileMarks => {
    const wrong = pen.wrong?.index === index ? pen.wrong.right : null;

    return {
      wrong: shown ? wrong : null,
      crossed: shown && tapped === index && wrong === null,
      fixing: fixing && wrong !== null,
    };
  };

  const tiles = useTileKeys(pen, live, rows);

  return (
    <>
      <Reveal {...WIPE} width={roomWidth + 2 * OUT} style={styles.wipe}>
        <View
          ref={tiles}
          role="group"
          aria-label={t("redPen.sentenceAria")}
          style={styles.tiles}
        >
          {/* Index keys: a sentence's rows and tiles keep their order. */}
          {rows.map((row, r) => (
            <View
              key={r}
              style={[styles.row, { paddingTop: rowGap - SLOP_44 }]}
            >
              {row.map(({ text, index }, place) => {
                const { wrong, ...rest } = marksOf(index);

                return (
                  <PenTile
                    key={index}
                    keyNumber={index + 1}
                    t={{ ...lang, text }}
                    font={font}
                    shift={
                      wrong === null ? 0 : formShift(wrong, row, place, layout)
                    }
                    marks={{ wrong, ...rest }}
                    live={live}
                    layout={layout}
                    onTap={() => onTap(index)}
                  />
                );
              })}
            </View>
          ))}
        </View>
      </Reveal>
      {!reduceMotion && <Duster width={roomWidth} art={art} />}
    </>
  );
}

const styles = StyleSheet.create({
  wipe: {
    position: "absolute",
    top: -OUT,
    right: -OUT,
    bottom: -OUT,
    left: -OUT,
  },
  tiles: { flex: 1, justifyContent: "center", margin: OUT },
  // The gap over a row is its own, with the tiles' touch room at its foot: a touch area never reaches past its parent.
  row: {
    flexDirection: "row",
    justifyContent: "center",
    gap: TILE.gap,
    paddingBottom: SLOP_44,
  },
  duster: { position: "absolute", top: "50%", left: 0 },
});
