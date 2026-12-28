"use client";

import { LEVEL_CHECK } from "@fluency-arcade/core/config/game";
import type { Topic } from "@fluency-arcade/core/packs/topics";
import { useTranslations } from "next-intl";
import { useId } from "react";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { Tick } from "./BandStep";
import { useTopicKeys } from "./useTopicKeys";

import l from "./level.module.css";

/**
 * TOPICS YOU KNOW? (#996), after the result's START PLAYING: the pack's
 * offered topics as tiles, two columns as WHERE ARE YOU? lays its tiles out,
 * each tapped on and off as a band's tiles are, at most `maxTopics`; CHECK
 * then a band of each, or SKIP. Number keys pick tiles, Enter is CHECK and
 * Escape is SKIP.
 */
export function TopicsStep({
  offered,
  picked,
  busy,
  onPick,
  onCheck,
  onSkip,
}: {
  offered: readonly Topic[];
  picked: readonly Topic[];
  busy: boolean;
  onPick: (topic: Topic) => void;
  onCheck: () => void;
  onSkip: () => void;
}) {
  const t = useTranslations();

  const headingId = useId();
  const full = picked.length >= LEVEL_CHECK.maxTopics;
  const canPick = (topic: Topic) => !full || picked.includes(topic);
  const check = () => {
    // SKIP or Escape may already be leaving.
    if (picked.length > 0 && !busy) {
      onCheck();
    }
  };

  useTopicKeys(offered, canPick, onPick, check, onSkip);

  return (
    <>
      <h2 id={headingId} className={l.heading}>
        {t("levelCheck.topicsHeading")}
      </h2>
      <div
        role="group"
        aria-labelledby={headingId}
        data-topic-tiles=""
        className={`${l.whereTiles} ${l.topicTiles}`}
      >
        {offered.map((topic, i) => {
          const on = picked.includes(topic);

          return (
            <Button
              key={topic}
              className={`${l.topicTile} ${on ? l.topicTileOn : ""}`}
              aria-pressed={on}
              // Not `disabled`: a tile the third pick fills up may hold focus, which must stay on it.
              aria-disabled={!canPick(topic)}
              // eslint-disable-next-line jsx-a11y/no-autofocus -- focus moves to the step's first tile, as it does to each new band's (docs/standards/ui-and-accessibility.md section 6).
              autoFocus={i === 0}
              onClick={() => {
                if (canPick(topic)) {
                  onPick(topic);
                }
              }}
            >
              {t(`topics.names.${topic}`)}
              {on && <Tick />}
            </Button>
          );
        })}
      </div>
      <span className={l.topicsFoot}>
        <Button variant="outlined" className={l.go} onClick={onSkip}>
          {t("levelCheck.skip")}
        </Button>
        <Button
          variant="primary"
          className={l.go}
          disabled={picked.length === 0}
          aria-disabled={busy}
          onClick={(e) => {
            // The first topic band opens in this step's place: a double-click's second click must not tap its tiles.
            if (e.detail > 1) {
              return;
            }

            check();
          }}
        >
          {t("levelCheck.check")}
        </Button>
      </span>
    </>
  );
}
