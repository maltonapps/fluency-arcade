import type { RaceState } from "@fluency-arcade/core/game/minigames/typing-race/race";
import { typedInput } from "@fluency-arcade/core/game/minigames/typing-race/raceInput";
import { isWrongScript } from "@fluency-arcade/core/lib/script";
import type { LanguageInfo, PackShell } from "@fluency-arcade/core/packs/types";
import { type ComponentRef, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text } from "react-native";
import { useTranslations } from "use-intl";

import { TypingInput } from "@/components/ui/TypingInput";
import { Countdown } from "@/features/duel/Countdown";
import { langProps } from "@/lib/langProps";
import { useAnnounce } from "@/lib/useAnnounce";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

import { freshText } from "./raceField";
import { RacePage, useTextSize } from "./RacePage";
import { RaceWords } from "./RaceWords";

/**
 * The hidden input's handlers. Its text is never rewritten, only read for
 * what is new. A word typed on the wrong keyboard (none of the
 * language's letters) isn't finished or counted, and the hint shows; the
 * clock keeps running, so it can't pause the run.
 */
function useRaceField(
  target: LanguageInfo,
  { phase, typed }: RaceState,
  onType: (value: string, composing: string) => void,
  onEnter: () => void,
) {
  const t = useTranslations();
  // The field's length, and how much of it the run has had as finished words (`freshText`).
  const field = useRef({ length: 0, used: 0 });
  // Words caught on the wrong keyboard in a row; a word on the right one clears it.
  const [caught, setCaught] = useState(0);
  const hint =
    caught > 0 ? t("switchKeyboard", { language: target.name }) : undefined;

  useAnnounce(hint);

  const change = (value: string, composing: string) => {
    // The countdown takes no typing: GO starts on an empty word.
    const { fresh, used } =
      phase === "playing"
        ? freshText(value, field.current.used, composing)
        : { fresh: "", used: value.length };

    field.current = { length: value.length, used };
    const input = typedInput(fresh, composing, target.script);

    // The hint stays until a word is finished on the right keyboard.
    if (input.keyboard === "wrong") {
      setCaught(caught + 1);
    } else if (input.keyboard === "right") {
      setCaught(0);
    }

    onType(input.value, composing);
  };

  const enter = () => {
    if (isWrongScript(typed, target.script)) {
      setCaught(caught + 1);

      return;
    }

    field.current.used = field.current.length;
    onEnter();
  };

  return { hint, change, enter };
}

/**
 * The page of text: the words wrap over a fixed number of lines, and
 * finished lines scroll up a line at a time so the current word stays on the
 * first or second line. One hidden input owns the keyboard, which opens on
 * START (the countdown) and stays up for the run; the input lies unseen
 * over the text, so a tap on the text brings the keyboard back. The countdown shows in the text's place.
 */
export function RaceBoard({
  state,
  pack,
  onType,
  onEnter,
}: {
  state: RaceState;
  pack: PackShell;
  onType: (value: string, composing: string) => void;
  onEnter: () => void;
}) {
  const t = useTranslations();
  const linesRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const { target } = pack.meta;
  const wide = useWide();
  const size = useTextSize();
  const { hint, change, enter } = useRaceField(target, state, onType, onEnter);

  /** Scrolls whole lines, so the current word's line is the first or second shown. */
  const keepInView = (top: number) => {
    const line = Math.round(top / size.lineHeight);

    linesRef.current?.scrollTo({
      y: Math.max(0, line - 1) * size.lineHeight,
      animated: false,
    });
  };

  return (
    <RacePage
      label={t("race.textLabel")}
      box={
        state.phase === "countdown" ? (
          // A desktop counts down over the scene.
          !wide && <Countdown count={state.count} />
        ) : (
          <ScrollView
            ref={linesRef}
            scrollEnabled={false}
            {...langProps(target.code)}
            style={styles.lines}
            contentContainerStyle={[
              styles.words,
              { columnGap: size.wordGap, direction: target.dir },
            ]}
          >
            <RaceWords state={state} size={size} onCurrentTop={keepInView} />
          </ScrollView>
        )
      }
    >
      <TypingInput
        unseen
        accessibilityLabel={t("race.inputLabel")}
        {...langProps(target.code)}
        onChangeText={change}
        onSubmitEditing={enter}
        // START and START AGAIN mount the input: the native prop opens the keyboard with it.
        autoFocus
        caretHidden
        contextMenuHidden
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        autoComplete="off"
        style={styles.input}
      />
      <Text
        accessibilityLiveRegion="polite"
        style={[
          styles.hint,
          // A desktop's takes no room until it shows, as on the website.
          wide && { minHeight: 0, fontSize: 14 * wide.s },
          wide && hint !== undefined && { marginTop: 8 * wide.s },
        ]}
      >
        {hint}
      </Text>
    </RacePage>
  );
}

const styles = StyleSheet.create({
  lines: { flex: 1, alignSelf: "stretch" },
  words: { flexDirection: "row", flexWrap: "wrap" },
  // Over the whole page and never seen: the text under it shows what is typed.
  input: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    fontSize: 1,
    color: "transparent",
  },
  // Its line is kept while empty, so the text doesn't move when the hint shows.
  hint: {
    alignSelf: "stretch",
    minHeight: 20,
    fontFamily: fonts.words,
    fontSize: 14,
    color: colors.wrongInk,
  },
});
