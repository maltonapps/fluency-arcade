"use client";

import { findItem } from "@fluency-arcade/core/packs/index";
import { useTranslations } from "next-intl";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { TopBar } from "../../components/TopBar";
import { Flashcard } from "./Flashcard";
import { SessionEnd } from "./SessionEnd";
import type { StudyRun } from "./studyDealing";
import { useFlashcardSession } from "./useFlashcardSession";

import n from "../../components/nav.module.css";
import c from "./session.module.css";
import s from "./study.module.css";

/**
 * A flashcard session (board St58A*, card front, flipped, session end):
 * its own top bar (BACK to the study screen, STUDY · the set, the card
 * count, sound), the progress steps, then the card or the session end.
 */
export function FlashcardSession({
  id,
  run,
  tomorrow,
  dealing,
  onMore,
  onBack,
}: {
  id: string;
  run: StudyRun;
  /** Cards due tomorrow in the session's direction, for the session end. */
  tomorrow: number;
  dealing: boolean;
  onMore: () => void;
  onBack: () => void;
}) {
  const t = useTranslations();
  const { state, over, flip, dispatch, leave } = useFlashcardSession(
    id,
    run,
    onBack,
  );
  const total = run.cards.length;
  const done = new Set(
    state.ratings.filter((r) => r.rating !== "again").map((r) => r.itemId),
  ).size;
  const shown = Math.min(done + 1, total);
  const setName = run.linked
    ? run.linked.name.toUpperCase()
    : t(`study.sets.${run.set}`);
  const itemId = state.queue.at(0);
  const card = run.cards.find((x) => x.itemId === itemId);
  const item = itemId === undefined ? undefined : findItem(run.pack, itemId);

  return (
    <>
      <SessionBar
        title={t("study.sessionTitle", { set: setName })}
        count={over ? null : { n: shown, total }}
        onBack={leave}
      />
      <main className={s.body}>
        {over ? (
          <SessionEnd
            session={state}
            setName={setName}
            tomorrow={tomorrow}
            dealing={dealing}
            onMore={onMore}
            onBack={leave}
          />
        ) : (
          <>
            <Steps done={done} total={total} />
            {card && item && item.kind !== "grammar" && (
              <Flashcard
                key={`${card.itemId}:${state.ratings.length}`}
                run={run}
                card={card}
                item={item}
                session={state}
                setName={setName}
                onFlip={flip}
                onRate={(rating) =>
                  dispatch({ type: "rate", rating, at: Date.now() })
                }
              />
            )}
          </>
        )}
      </main>
    </>
  );
}

/** A session's top bar: BACK to the study screen, its title strip, the card count and the sound button. */
function SessionBar({
  title,
  count,
  onBack,
}: {
  title: string;
  /** The shown card's number of all; null at the session end. */
  count: { n: number; total: number } | null;
  onBack: () => void;
}) {
  const t = useTranslations();

  return (
    <TopBar
      lead={
        <Button
          className={`${n.back} ${c.back}`}
          aria-label={t("study.backAria")}
          onClick={onBack}
        >
          &lt;<span className={n.backLabel}> {t("nav.back")}</span>
        </Button>
      }
      title={
        <h1 className={`${n.areaTitle} ${n.areaStudy} ${n.titleOwnRow}`}>
          {title}
        </h1>
      }
      status={
        count && (
          <span
            className={c.count}
            role="img"
            aria-label={t("study.countAria", count)}
          >
            {t("study.count", count)}
          </span>
        )
      }
      account={null}
    />
  );
}

/** The progress steps: one per card, done ones lit, the shown one gold. */
function Steps({ done, total }: { done: number; total: number }) {
  const t = useTranslations();

  return (
    <div
      role="img"
      aria-label={t("study.stepsAria", { n: Math.min(done + 1, total), total })}
      className={c.steps}
    >
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={`${c.step} ${i < done ? c.stepDone : i === done ? c.stepNow : ""}`}
        />
      ))}
    </div>
  );
}
