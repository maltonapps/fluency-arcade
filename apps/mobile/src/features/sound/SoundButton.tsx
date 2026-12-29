import { Platform, Pressable, StyleSheet } from "react-native";
import { useTranslations } from "use-intl";

import { KEEPS_FOCUS } from "@/lib/keepsFocus";
import { BORDER, colors } from "@/theme/theme";

import { Speaker } from "./Speaker";
import { useSoundToggle } from "./useSoundToggle";

/**
 * The sound button: turns sound effects and UI sounds on or off on this
 * device. Its name never changes; its checked state says whether sound is
 * on. Speech in Listening plays either way. `frameless` draws it as round
 * 54 option A's glyph (a game bar's): a lilac speaker with no 4px box,
 * yellow while pressed. `onBoard` (a game's HUD row, round 74): the
 * glyph in muted ink on the light board, dark while pressed. Muting
 * mid-round leaves the cursor in the answer box.
 */
export function SoundButton({
  frameless = false,
  onBoard = false,
  inFrame = false,
  px,
}: {
  frameless?: boolean;
  onBoard?: boolean;
  /** A cell of a desktop bar's corner, whose frame is its edge. */
  inFrame?: boolean;
  /** One pixel of the glyph, where it grows with a desktop's bar. */
  px?: number;
}) {
  const t = useTranslations();
  const { on, toggle } = useSoundToggle();
  const glyph = onBoard
    ? { color: colors.muted, pressed: colors.ink, wave: colors.muted }
    : { color: colors.line, pressed: colors.accent, wave: colors.accent };

  return (
    <Pressable
      // A browser has no toggle button role: a switch is its on and off control.
      accessibilityRole={Platform.OS === "web" ? "switch" : "togglebutton"}
      accessibilityLabel={t("sound.buttonAria")}
      aria-checked={on}
      onPress={toggle}
      {...KEEPS_FOCUS}
      style={({ pressed, hovered }) => [
        styles.button,
        inFrame ? styles.cell : !frameless && styles.framed,
        hovered && !frameless && styles.hovered,
        pressed && !frameless && styles.pressed,
      ]}
    >
      {({ pressed, hovered }) => (
        <Speaker
          on={on}
          color={
            frameless
              ? pressed || hovered
                ? glyph.pressed
                : glyph.color
              : colors.board
          }
          waveColor={glyph.wave}
          px={px}
        />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    justifyContent: "center",
    minWidth: 44,
    minHeight: 44,
  },
  framed: { borderWidth: BORDER, borderColor: colors.line },
  cell: { width: 36, minWidth: 36, minHeight: 36 },
  // The website's, under a mouse (`.cornerSound`).
  hovered: { backgroundColor: colors.tileHover },
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
});
