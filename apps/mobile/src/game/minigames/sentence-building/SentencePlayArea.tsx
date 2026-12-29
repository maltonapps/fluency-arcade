import type { ComponentRef, Ref } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { PixelButton } from "@/components/ui/PixelButton";
import { useBoardStyles } from "@/features/duel/boardStyles";
import { FeedbackBand } from "@/features/duel/FeedbackBand";
import { FuseBar } from "@/features/duel/FuseBar";
import type { PlayAreaProps } from "@/game/controlsProps";
import { useAnswerSizes } from "@/lib/useAnswerSizes";
import { useTablet } from "@/lib/useTablet";
import { useWide } from "@/lib/WideScreen";
import { boardRoom } from "@/lib/wideSize";
import { BORDER, colors } from "@/theme/theme";

import { BuiltSentence } from "./BuiltSentence";
import { sentenceSizes } from "./sentenceType";
import { useSentenceTiles } from "./useSentenceTiles";
import { WordBank } from "./WordBank";

/**
 * Sentence building's board while a round is on: the line to translate, the
 * sentence being built and the fuse, over a strip of the words to place,
 * CHECK at the end of their last row (#1306). The right or wrong band covers
 * the strip's foot, and on a desktop the whole strip, as on the website, with
 * CHECK in its corner.
 */
export function SentencePlayArea(props: PlayAreaProps) {
  const { rounds, outcome } = props.state;

  // Keyed by the round's number, so each round starts with nothing placed.
  return <SentenceRound key={rounds.length - (outcome ? 1 : 0)} {...props} />;
}

function SentenceRound({ state, pack, fuseLit, onSubmit }: PlayAreaProps) {
  const { round, phase, outcome } = state;
  const live = phase === "playing";
  const { placed, complete, tileRefs, checkRef, place, takeBack, check } =
    useSentenceTiles(round, live, onSubmit);
  const wide = useWide();
  const sizes = wide && sentenceSizes(wide);

  return (
    <>
      <View style={[styles.play, sizes?.play]}>
        <LangText
          t={round.prompt}
          // A browser can't shrink it, only cut it short: a desktop's wraps.
          numberOfLines={wide ? undefined : 2}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          style={[
            styles.prompt,
            sizes && { fontSize: sizes.prompt, lineHeight: sizes.prompt * 1.3 },
          ]}
        />
        <BuiltSentence
          round={round}
          placed={placed}
          outcome={outcome}
          live={live}
          onTakeBack={takeBack}
        />
        <FuseBar lit={fuseLit} />
      </View>
      <View style={[styles.strip, sizes?.strip]}>
        <WordBank
          round={round}
          placed={placed}
          live={live}
          tileRefs={tileRefs}
          onPlace={place}
        >
          <CheckButton
            ref={checkRef}
            disabled={!live || !complete}
            onPress={check}
          />
        </WordBank>
        <FeedbackBand
          state={state}
          pack={pack}
          cover={
            wide && sizes
              ? {
                  width: boardRoom(wide),
                  height:
                    sizes.bankHeight +
                    sizes.strip.paddingTop +
                    sizes.strip.paddingBottom,
                }
              : undefined
          }
        />
      </View>
    </>
  );
}

/** CHECK, at the end of the tiles: as tall as one on a phone, as an answer box on a tablet, and in the strip's corner on a desktop. */
function CheckButton({
  ref,
  disabled,
  onPress,
}: {
  ref: Ref<ComponentRef<typeof View>>;
  disabled: boolean;
  onPress: () => void;
}) {
  const t = useTranslations();
  const tablet = useTablet();
  const { tap, height, slop } = useAnswerSizes();
  const wide = useWide();
  const board = useBoardStyles();

  return (
    <PixelButton
      ref={ref}
      label={t("sentence.check")}
      disabled={disabled}
      onPress={onPress}
      hitSlop={tablet ? 0 : slop}
      style={[
        styles.check,
        { minHeight: tablet ? height : tap },
        wide && [
          board?.send,
          styles.wideCheck,
          { minHeight: sentenceSizes(wide).checkHeight },
        ],
      ]}
      labelStyle={
        board?.sendLabel ??
        (tablet ? styles.checkLabelTablet : styles.checkLabel)
      }
    />
  );
}

const styles = StyleSheet.create({
  play: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  prompt: {
    alignSelf: "stretch",
    fontSize: 20,
    lineHeight: 26,
    color: colors.muted,
    textAlign: "center",
  },
  strip: {
    gap: 12,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 14,
    backgroundColor: colors.strip,
    borderTopWidth: BORDER,
    borderColor: colors.ink,
    // The feedback band slides up from below it, as the web's `.strip` clips it.
    overflow: "hidden",
  },
  // At the end of the tiles' last row, only as wide as its word (#1306).
  check: { marginStart: "auto", paddingHorizontal: 12, paddingVertical: 0 },
  // The strip's corner, where it never moves; the tiles leave it room (`WordBank`).
  wideCheck: { position: "absolute", end: 0, bottom: 0, minWidth: 0 },
  checkLabel: { fontSize: 16 },
  checkLabelTablet: { fontSize: 20 },
});
