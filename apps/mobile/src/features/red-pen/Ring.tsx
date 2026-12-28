import { useState } from "react";
import { Image, PixelRatio, StyleSheet, View } from "react-native";

import { wholePixels } from "@/lib/pixelGrid";

import ring from "../../../assets/brand/red-pen/ring.png";
import { Reveal } from "./Reveal";

/** The ring's sprite in art pixels: corners of 6, and sides 3 long that stretch. */
const SPRITE = 15;
const CORNER = 6;
const SIDE = SPRITE - 2 * CORNER;

/** The web's `ringIn`: a third more of it every 80 ms. */
const RING_IN = { ms: 240, parts: [0.33, 0.66, 1] } as const;

const LINES = ["start", "middle", "end"] as const;

type Line = (typeof LINES)[number];

/** Where a piece's third of the sprite sits in it, along one axis: a corner's in points, a side's as parts of its own stretched length. */
function along(line: Line, px: number) {
  return line === "middle"
    ? {
        size: `${String((SPRITE / SIDE) * 100)}%`,
        at: `${String((-CORNER / SIDE) * 100)}%`,
      }
    : {
        size: SPRITE * px,
        at: line === "start" ? 0 : -(SPRITE - CORNER) * px,
      };
}

/** One of the nine pieces: its part of the sprite, stretched along the sides it is the middle of. */
function Piece({ row, column, px }: { row: Line; column: Line; px: number }) {
  const x = along(column, px);
  const y = along(row, px);

  return (
    <View
      style={[
        styles.piece,
        column === "middle" ? styles.fill : { width: CORNER * px },
      ]}
    >
      {/* The middle piece is the hole the word shows through. */}
      {(row !== "middle" || column !== "middle") && (
        <Image
          source={ring}
          fadeDuration={0}
          resizeMode="stretch"
          style={[
            styles.sprite,
            { left: x.at, width: x.size, top: y.at, height: y.size },
          ]}
        />
      )}
    </View>
  );
}

/**
 * The red ring round the wrong tile (#1453), drawn on in three steps:
 * React Native has no `border-image`, so the sprite is cut in nine, its
 * corners whole and its sides stretched to the tile's size.
 */
export function Ring() {
  // Its own width once laid out, which the steps are parts of.
  const [width, setWidth] = useState(0);
  const px = wholePixels(2, PixelRatio.get());

  return (
    <View
      pointerEvents="none"
      style={styles.ring}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      {width > 0 && (
        <Reveal {...RING_IN} width={width} style={styles.fill}>
          {LINES.map((row) => (
            <View
              key={row}
              style={[
                styles.row,
                row === "middle" ? styles.fill : { height: CORNER * px },
              ]}
            >
              {LINES.map((column) => (
                <Piece key={column} row={row} column={column} px={px} />
              ))}
            </View>
          ))}
        </Reveal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { position: "absolute", top: -8, right: -8, bottom: -10, left: -8 },
  fill: { flex: 1 },
  row: { flexDirection: "row" },
  piece: { overflow: "hidden" },
  sprite: { position: "absolute" },
});
