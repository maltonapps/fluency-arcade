import { SpeakerIcon } from "@fluency-arcade/web-ui/components/icons/SpeakerIcon.tsx";
import type { Translator } from "@fluency-arcade/web-ui/i18n/translator.ts";

import { Bar, Skeleton } from "../../components/Skeleton";
import { ModeBarSkeleton } from "../duel/DuelSkeleton";
import { NamePlate } from "../duel/NamePlate";
import { ArrowIcon, PauseGlyph } from "./StoryGlyphs";

import u from "@fluency-arcade/web-ui/components/ui/ui.module.css";

import game from "../duel/game.module.css";
import l from "./lines.module.css";
import s from "./listen.module.css";

/**
 * LISTEN while its scene loads, in `ListenScreen`'s classes: the bar, the
 * board with its name plate and squares, blocks where the line and its
 * English go, REPLAY, PAUSE and BREAKDOWN (#783) in their places, and
 * PREVIOUS and NEXT.
 */
export function ListenSkeleton({ t }: { t: Translator }) {
  return (
    <Skeleton status={t("nav.loading")}>
      <div className={game.screen}>
        <ModeBarSkeleton t={t} />
        <div className={`${game.board} ${s.board}`}>
          <NamePlate name={t("story.listen")} />
          <span className={`${l.squares} ${s.squares}`}>
            <span />
          </span>
          <div className={s.thread}>
            <div className={s.said}>
              <p className={`${l.before} ${s.before}`} />
              <Bar width={5} />
              <p className={s.line}>
                <Bar width={8} />
              </p>
              <p className={s.base}>
                <Bar width={14} />
              </p>
            </div>
            <div className={s.fold} />
            <div className={s.controls}>
              <span className={`${u.button} ${u.primary} ${s.replay}`}>
                <SpeakerIcon on className={s.replayIcon} />
                {t("story.replay")}
              </span>
              <span className={`${u.button} ${u.outlined} ${s.pause}`}>
                <PauseGlyph playing />
              </span>
              <span
                className={`${u.button} ${u.outlined} ${s.breakdownToggle}`}
              >
                {t("story.breakdown")}
              </span>
            </div>
          </div>
          <div className={s.nav}>
            <span className={`${u.button} ${u.outlined} ${s.navButton}`}>
              <ArrowIcon to="previous" />
              <span className={s.navLabel}>{t("story.previous")}</span>
            </span>
            <span className={s.lineOf}>
              <Bar width={8} />
            </span>
            <span className={`${u.button} ${u.outlined} ${s.navButton}`}>
              {t("story.next")}
              <ArrowIcon to="next" />
            </span>
          </div>
        </div>
      </div>
    </Skeleton>
  );
}
