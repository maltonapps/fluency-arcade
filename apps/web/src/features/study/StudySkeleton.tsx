"use client";

import { STUDY } from "@fluency-arcade/core/config/game";
import { useTranslations } from "next-intl";

import { buttonClass } from "../../components/ui/Button";
import { RowFace } from "./BoardRows";
import { AnkiDeckIcon } from "./DeckIcons";
import { SizeRow } from "./SizeRow";
import { WordbookLink } from "./StudyBarLinks";

import g from "../duel/game.module.css";
import b from "./board.module.css";
import s from "./study.module.css";

/** A value not known yet: a flat block the size of `text`, which it hides. */
function Block({ text }: { text: string }) {
  return <span className={b.block}>{text}</span>;
}

const still = () => undefined;

/** A row that opens a list, its value not known yet. */
function RowSkeleton({ label, text }: { label: string; text: string }) {
  return (
    <span className={b.row}>
      <RowFace label={label}>
        <Block text={text} />
      </RowFace>
    </span>
  );
}

/**
 * The study screen while the pack and the account are read: the options
 * board's rows, built from the same row parts with their labels in place
 * and their values flat blocks (LEVEL only shows for NEW WORDS, in room the
 * board keeps), and YOUR SESSION's frame, so nothing moves when the screen
 * arrives. What stands in that frame depends on the account (a guest's
 * sign-in ask), so it is held unseen. Inert, and screen readers hear only
 * LOADING.
 */
export function StudySkeleton() {
  const t = useTranslations();

  return (
    <main className={s.body} aria-busy="true">
      <p className={g.srOnly} role="status">
        {t("nav.loading")}
      </p>
      <div className={b.layout} inert>
        <section className={b.board}>
          <RowSkeleton
            label={t("study.board.deck")}
            text={t("study.sets.due")}
          />
          <RowSkeleton label={t("study.board.topic")} text={t("topics.all")} />
          <RowSkeleton
            label={t("study.board.direction")}
            text={t("study.board.both")}
          />
          <SizeRow size={STUDY.size} min={1} count={null} onSize={still} />
          <RowSkeleton
            label={t("study.board.type")}
            text={t("study.flashcards").toUpperCase()}
          />
        </section>
        <section className={b.session}>
          <div className={b.room} />
          <div className={b.go}>
            <span
              className={buttonClass(
                `${b.start} ${b.startUnseen}`,
                "primary",
                "menu",
              )}
            >
              {t("study.study")}
            </span>
          </div>
        </section>
      </div>
    </main>
  );
}

/** WORDBOOK and the Anki export's dim frame while the account is read, so the bar doesn't move when they arrive. */
export function StudyBarSkeleton() {
  return (
    <span className={s.barLinks}>
      <WordbookLink />
      <span className={s.ankiExport} aria-disabled="true">
        <AnkiDeckIcon />
      </span>
    </span>
  );
}
