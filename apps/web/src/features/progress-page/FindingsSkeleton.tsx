import { useTranslations } from "next-intl";

import f from "./findings.module.css";
import p from "./progress.module.css";

/** Trouble word and meaning widths in px, as round 56's loading board draws them. */
const ROWS = [
  [70, 210],
  [84, 150],
  [64, 230],
  [76, 140],
  [56, 190],
] as const;

/** A trouble word's row: flat blocks for it and its meaning, and its figures' own text unseen, so they take the lines the language needs. */
function RowSkeleton({ word, meaning }: { word: number; meaning: number }) {
  const t = useTranslations();

  return (
    <li className={f.troubleRow}>
      <span className={f.troubleWord}>
        <span className={`${p.block} ${f.wordBlock}`} style={{ width: word }} />
        <span
          className={`${p.block} ${f.meaningBlock}`}
          style={{ width: meaning }}
        />
      </span>
      <span className={f.troubleStat}>
        <span className={`${f.troubleRight} ${p.block} ${f.unseen}`}>
          {t("wordbook.focus.troubleRight", { right: 0, total: 0 })}
        </span>
        <span className={`${f.troubleMissed} ${p.block} ${f.unseen}`}>
          {t("wordbook.focus.troubleMissed", { n: 0 })}
        </span>
      </span>
    </li>
  );
}

/** One of WEAK SPOTS' parts: its caption, flat blocks for its name and figure line, and its button (STUDY or PLAY). `row` is the loaded row's own class, where its room differs. */
function PartSkeleton({
  caption,
  action,
  row = "",
}: {
  caption: string;
  action: string;
  row?: string;
}) {
  return (
    <div className={f.part}>
      <span className={f.caption}>{caption}</span>
      <span className={`${f.weakRow} ${row}`}>
        <span className={f.weakTopic}>
          <span className={`${p.block} ${f.nameBlock}`} />
          <span className={`${p.block} ${f.figureBlock}`} />
        </span>
        <span className={f.action}>{action}</span>
      </span>
    </div>
  );
}

/** TROUBLE WORDS and WEAK SPOTS while they load: both cards whole, in the loaded cards' own classes. Inert, with no status line of its own: the figures over it have one. */
export function FindingsSkeleton() {
  const t = useTranslations();
  const study = t("study.study");

  return (
    <div className={p.skeleton} inert>
      <div className={f.findings}>
        <section className={f.card}>
          <h2 className={f.title}>{t("wordbook.focus.troubleTitle")}</h2>
          <ul className={f.troubleBox}>
            {ROWS.map(([word, meaning]) => (
              <RowSkeleton key={word} word={word} meaning={meaning} />
            ))}
          </ul>
        </section>
        <section className={f.card}>
          <h2 className={f.title}>{t("wordbook.focus.weakSpots")}</h2>
          <PartSkeleton
            caption={t("wordbook.focus.weakTopicTitle")}
            action={study}
          />
          <PartSkeleton
            caption={t("wordbook.focus.tripsTitle")}
            action={t("wordbook.play")}
            row={f.tripsRow}
          />
          <PartSkeleton
            caption={t("wordbook.focus.mixedTitle")}
            action={study}
            row={f.pairRow}
          />
          <PartSkeleton
            caption={t("wordbook.focus.slowTitle")}
            action={study}
            row={f.slowRow}
          />
        </section>
      </div>
    </div>
  );
}
