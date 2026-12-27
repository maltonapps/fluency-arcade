import type { LevelDeck } from "@fluency-arcade/core/features/level-check/levelCheck";
import {
  FIRST_TOPIC_STATE,
  topicCheck,
  type TopicCheckAction,
  type TopicCheckState,
  type TopicDeck,
} from "@fluency-arcade/core/features/level-check/topicCheck";
import { offeredTopics } from "@fluency-arcade/core/game/minigames/shared/topicWords";
import type { Difficulty } from "@fluency-arcade/core/game/types";
import { useReducer } from "react";
import { ScrollView } from "react-native";
import { useTranslations } from "use-intl";

import { unlessBusy } from "@/lib/unlessBusy";
import { useDeviceBack } from "@/lib/useDeviceBack";

import { BandStep } from "./BandStep";
import { levelStyles } from "./levelStyles";
import { QuickStep } from "./QuickStep";
import { firstOf, withBack } from "./stepHistory";
import { TopicResultStep } from "./TopicResultStep";
import { TopicsStep } from "./TopicsStep";

/**
 * TOPICS YOU KNOW? and what follows it (#1039, the web's #996): a topic
 * band of each topic picked, at the `difficulty` the result set, the topic
 * quick check, and its result, each scrolled from the top. `onLeave` leaves
 * the check, keeping the words saved (none on SKIP); `busy` while it does.
 * Android's back goes to the step before, from the first to `onBack` (the
 * result), and does nothing while `busy` (#1397).
 */
export function TopicCheck({
  deck,
  difficulty,
  busy,
  onLeave,
  onBack,
}: {
  deck: LevelDeck;
  difficulty: Difficulty;
  busy: boolean;
  onLeave: (saved: readonly string[]) => void;
  onBack: () => void;
}) {
  const t = useTranslations();
  const topicDeck: TopicDeck = { ...deck, difficulty };
  const [{ now: state, before }, dispatch] = useReducer(
    withBack<TopicCheckState, TopicCheckAction>(
      (s, a) => topicCheck(topicDeck, s, a),
      ["pick", "toggle"],
    ),
    firstOf(FIRST_TOPIC_STATE),
  );
  const { pack } = deck;

  useDeviceBack(
    true,
    unlessBusy(busy, () => {
      if (before.length > 0) {
        dispatch("back");
      } else {
        onBack();
      }
    }),
  );

  return (
    <ScrollView
      key={state.step === "band" ? state.topic : state.step}
      contentContainerStyle={levelStyles.main}
    >
      {state.step === "pick" && (
        <TopicsStep
          offered={offeredTopics(pack, "words")}
          picked={state.picked}
          busy={busy}
          onPick={(topic) => dispatch({ type: "pick", topic })}
          onCheck={() =>
            dispatch({ type: "check", seed: String(Math.random()) })
          }
          onSkip={() => onLeave([])}
        />
      )}
      {state.step === "band" && (
        <BandStep
          pack={pack}
          heading={t(`topics.names.${state.topic}`)}
          wordsLabel={t("levelCheck.topicWords", {
            topic: t(`topics.names.${state.topic}`),
          })}
          tiles={state.tiles}
          tapped={state.tapped}
          onToggle={(id) => dispatch({ type: "toggle", id })}
          onNext={() => dispatch({ type: "next" })}
        />
      )}
      {state.step === "quick" && (
        <QuickStep
          pack={pack}
          state={state}
          onAnswer={(option) => dispatch({ type: "answer", option })}
        />
      )}
      {state.step === "result" && (
        <TopicResultStep
          state={state}
          busy={busy}
          onStart={() => onLeave(state.saved)}
        />
      )}
    </ScrollView>
  );
}
