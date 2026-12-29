import type { LangText as LangTextValue } from "@fluency-arcade/core/game/types";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { KeyTag } from "@/components/ui/KeyTag";
import { langProps } from "@/lib/langProps";
import { tapSlop } from "@/lib/tapSlop";
import { useKey } from "@/lib/useKey";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

import cross from "../../../assets/brand/red-pen/cross.png";
import { type BoardLayout, PEN_COLORS } from "./boardLayout";
import { Ring } from "./Ring";
import { FORM, TILE } from "./tileRows";

/** What a tile shows once the sentence is judged, or while HARD's fix is picked. */
export interface TileMarks {
  /** What the wrong tile should read; null on any other tile. */
  wrong: string | null;
  /** A wrong tap's cross. */
  crossed: boolean;
  /** HARD's fix step: the wrong word is red on paper in its ring, its right form not told yet. */
  fixing: boolean;
}

/** The right form over a wrong tile, moved `shift` from its middle. */
function RightForm({
  form,
  dir,
  room,
  shift,
}: {
  form: string;
  dir: LangTextValue["dir"];
  room: number;
  shift: number;
}) {
  return (
    // As wide as a row, so the form never wraps to its tile's width.
    <View
      pointerEvents="none"
      style={[styles.formSlot, { width: room, marginLeft: shift - room / 2 }]}
    >
      <Text
        allowFontScaling={false}
        numberOfLines={1}
        style={[styles.form, { writingDirection: dir }]}
      >
        {form}
      </Text>
    </View>
  );
}

/**
 * One word of the sentence (#1453): a chalk tile, with the red ring and the
 * right form over it once shown wrong, or the cross of a wrong tap.
 */
export function PenTile({
  keyNumber,
  t: word,
  font,
  shift,
  marks: { wrong, crossed, fixing },
  live,
  layout: { art, tileHeight, roomWidth },
  onTap,
}: {
  /** Its place in the sentence: on a desktop the key that picks it, up to 9. */
  keyNumber: number;
  t: LangTextValue;
  /** Its type size in points, the phone's own text size counted. */
  font: number;
  /** How far its right form moves to stay on the board (`formShift`). */
  shift: number;
  marks: TileMarks;
  live: boolean;
  layout: BoardLayout;
  onTap: () => void;
}) {
  const t = useTranslations();
  const keyed = useWide() !== null && live && keyNumber <= 9;
  const form = fixing ? null : wrong;
  const label =
    form !== null
      ? `${word.text}, ${t("redPen.shouldBe")} ${form}`
      : crossed
        ? `${word.text}, ${t("redPen.youTapped")}`
        : word.text;

  useKey(String(keyNumber), onTap, keyed);

  return (
    <Pressable
      // Its look under the mouse and with the focus (`web.css`).
      {...{ dataSet: { penTile: true } }}
      accessibilityRole="button"
      accessibilityLabel={label}
      {...langProps(word.lang)}
      aria-disabled={!live}
      disabled={!live}
      hitSlop={Math.max(0, tapSlop(tileHeight))}
      onPress={onTap}
      style={({ pressed }) => [
        styles.tile,
        { height: tileHeight },
        fixing && styles.fixing,
        // Judged while still held, it is back up: its ring and cross sit on it.
        pressed && live && styles.pressed,
      ]}
    >
      <LangText
        t={word}
        allowFontScaling={false}
        style={[
          styles.text,
          { fontSize: font, lineHeight: font * TILE.line },
          fixing && styles.fixingText,
        ]}
      />
      {keyed && (
        <KeyTag name={String(keyNumber)} offset={14} style={styles.key} />
      )}
      {wrong !== null && <Ring />}
      {form !== null && (
        <RightForm form={form} dir={word.dir} room={roomWidth} shift={shift} />
      )}
      {crossed && (
        <Image
          source={cross}
          fadeDuration={0}
          style={[styles.cross, { width: 11 * art, height: 11 * art }]}
        />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignItems: "center",
    justifyContent: "center",
    minWidth: TILE.minWidth,
    paddingHorizontal: TILE.padX,
    backgroundColor: PEN_COLORS.tile,
    boxShadow: `0px 4px 0 ${PEN_COLORS.tileEdge}`,
  },
  // Pressed in, onto its edge.
  pressed: { boxShadow: "none", transform: [{ translateY: 4 }] },
  fixing: { backgroundColor: PEN_COLORS.note },
  text: { color: colors.board, textAlign: "center" },
  fixingText: { color: colors.wrongInk },
  formSlot: {
    position: "absolute",
    bottom: "100%",
    left: "50%",
    alignItems: "center",
    // Over the ring's top edge.
    marginBottom: -2,
  },
  form: {
    paddingHorizontal: FORM.padX,
    fontFamily: fonts.words,
    fontSize: FORM.font,
    lineHeight: 18,
    color: colors.player,
    backgroundColor: PEN_COLORS.slate,
  },
  // Over the middle of its top edge, in the gap between the rows.
  key: { left: "50%", transform: [{ translateX: "-50%" }] },
  cross: { position: "absolute", top: -9, right: -9 },
});
