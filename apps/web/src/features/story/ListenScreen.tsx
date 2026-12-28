"use client";

import type { BreakdownGrammar } from "@fluency-arcade/core/features/story/scenes";
import { langText } from "@fluency-arcade/core/game/types";
import type { LanguageInfo, Scene } from "@fluency-arcade/core/packs/types";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useId, useState } from "react";

import { SoundButton } from "@/features/sound/SoundButton";

import { ChevronIcon } from "@fluency-arcade/web-ui/components/icons/ChevronIcon.tsx";
import { SpeakerIcon } from "@fluency-arcade/web-ui/components/icons/SpeakerIcon.tsx";
import {
  LangSpan,
  wordBreakStyle,
} from "@fluency-arcade/web-ui/components/LangSpan.tsx";
import { packVars } from "@fluency-arcade/web-ui/components/packVars.ts";
import {
  Button,
  buttonClass,
} from "@fluency-arcade/web-ui/components/ui/Button.tsx";
import { PortalRoot } from "@fluency-arcade/web-ui/components/ui/PortalRoot.tsx";

import { NamePlate } from "../duel/NamePlate";
import { useChosenPack } from "../language/ChosenPack";
import { LineBreakdown } from "./LineBreakdown";
import { LineSquares } from "./LineSquares";
import { ArrowIcon, PauseGlyph } from "./StoryGlyphs";
import { markStep } from "./storySettings";
import { useSceneListen } from "./useSceneListen";

import game from "../duel/game.module.css";
import l from "./lines.module.css";
import s from "./listen.module.css";

/**
 * LISTEN (board St57BListen): the scene said one line at a time, the line
 * big in the target language with its English under it and the line before
 * it small above, a square per line, and PAUSE, REPLAY, PREVIOUS and NEXT.
 * The last line ends on the way back to the scene's page. `grammar` holds
 * the pack's grammar points the scene's breakdowns name (#783).
 */
export function ListenScreen({
  scene,
  grammar,
}: {
  scene: Scene;
  grammar: BreakdownGrammar[];
}) {
  const t = useTranslations();
  const shell = useChosenPack();
  const { id: packId, target } = shell.meta;
  const listen = useSceneListen(scene, target);
  const back = `/story/${scene.id}`;

  useEffect(() => {
    markStep(packId, scene.id, "listen");
  }, [packId, scene.id]);

  return (
    <PortalRoot className={game.page} style={packVars(shell)}>
      <main className={game.screen}>
        <div className={game.modeBar}>
          <Link href={back} className={game.modeButton}>
            <ChevronIcon className={game.backChevron} />
            {t("nav.back")}
          </Link>
          <SoundButton className={game.modeSound} />
        </div>
        <div className={`${game.board} ${s.board}`}>
          <NamePlate name={t("story.listen")} />
          <LineSquares
            className={s.squares}
            states={scene.lines.map((_, i) =>
              i < listen.index
                ? "heard"
                : i === listen.index
                  ? "now"
                  : "toCome",
            )}
            label={t("story.linesAria", {
              n: listen.index + 1,
              total: scene.lines.length,
            })}
          />
          <ListenThread
            scene={scene}
            grammar={grammar}
            target={target}
            listen={listen}
          />
          <ListenNav scene={scene} listen={listen} />
        </div>
      </main>
    </PortalRoot>
  );
}

type Listen = ReturnType<typeof useSceneListen>;

/**
 * The line before (small), the speaker, the line and its English, the
 * BREAKDOWN fold, and REPLAY, PAUSE and BREAKDOWN. The fold starts closed
 * and stays as the player left it from line to line; it takes the room
 * between the English and the buttons whether open or not, so nothing moves.
 */
function ListenThread({
  scene,
  grammar,
  target,
  listen,
}: {
  scene: Scene;
  grammar: BreakdownGrammar[];
  target: LanguageInfo;
  listen: Listen;
}) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const foldId = useId();
  const line = scene.lines[listen.index];
  const said = langText(target, line.target);
  const before = scene.lines.at(listen.index - 1);

  return (
    <div className={s.thread}>
      <div className={s.said} aria-live="polite">
        <p className={`${l.before} ${s.before}`}>
          {listen.index > 0 && before && (
            <>
              <span className={l.label}>
                {t(`story.speakers.${before.speaker}`)} ·{" "}
              </span>
              <LangSpan t={langText(target, before.target)} /> · {before.base}
            </>
          )}
        </p>
        <span className={`${l.chip} ${l[line.speaker]}`}>
          {t(`story.speakers.${line.speaker}`)}
        </span>
        <p className={s.line} style={wordBreakStyle(said)}>
          <LangSpan t={said} />
        </p>
        <p className={s.base}>{line.base}</p>
      </div>
      <div id={foldId} className={s.fold}>
        {open && (
          <LineBreakdown
            key={listen.index}
            line={line}
            grammar={grammar}
            target={target}
          />
        )}
      </div>
      <div className={s.controls}>
        <Button variant="primary" className={s.replay} onClick={listen.replay}>
          <SpeakerIcon on className={s.replayIcon} />
          {t("story.replay")}
        </Button>
        <Button
          variant="outlined"
          className={s.pause}
          aria-label={listen.playing ? t("story.pause") : t("story.resume")}
          onClick={listen.toggle}
        >
          <PauseGlyph playing={listen.playing} />
        </Button>
        <Button
          variant="outlined"
          className={s.breakdownToggle}
          aria-expanded={open}
          aria-controls={foldId}
          onClick={() => {
            setOpen(!open);
          }}
        >
          {t("story.breakdown")}
        </Button>
      </div>
    </div>
  );
}

/** PREVIOUS, the line's number and NEXT; the last line's NEXT goes back to the scene. */
function ListenNav({ scene, listen }: { scene: Scene; listen: Listen }) {
  const t = useTranslations();

  return (
    <div className={s.nav}>
      <Button
        variant="outlined"
        className={s.navButton}
        aria-label={t("story.previousAria")}
        disabled={listen.index === 0}
        onClick={listen.previous}
      >
        <ArrowIcon to="previous" />
        <span className={s.navLabel}>{t("story.previous")}</span>
      </Button>
      <span className={s.lineOf}>
        {t("story.lineOf", {
          n: listen.index + 1,
          total: scene.lines.length,
        })}
      </span>
      {listen.index < listen.last ? (
        <Button
          variant="outlined"
          className={s.navButton}
          onClick={listen.next}
        >
          {t("story.next")}
          <ArrowIcon to="next" />
        </Button>
      ) : (
        <Link
          href={`/story/${scene.id}`}
          className={buttonClass(s.navButton, "outlined")}
        >
          {t("story.backToScene")}
        </Link>
      )}
    </div>
  );
}
