import { WORDBOOK } from "@fluency-arcade/core/config/game";
import { LABELS } from "@fluency-arcade/core/features/wordbook/itemLabel";
import { getTranslations } from "next-intl/server";

import { GroupHead, LABEL_CLASS } from "./GroupHead";
import { KindSwitch } from "./KindSwitch";
import { ProgressBoardSkeleton } from "./ProgressBoardSkeleton";
import { chevron, funnel } from "./WordbookIcons";

import u from "@fluency-arcade/web-ui/components/ui/ui.module.css";
import m from "@fluency-arcade/web-ui/features/wordbook/parts.module.css";

import styles from "../duel/game.module.css";
import w from "./wordbook.module.css";

/** Bar widths in `ch`, cycled so the rows don't look ruled: target, meaning, stat. */
const BARS = [
  [4, 9, 3],
  [6, 6, 4],
  [3, 11, 3],
  [5, 7, 4],
] as const;

/** Groups drawn with rows (board Wb52List, loading): the first two; the rest show only their header. */
const WITH_ROWS = 2;

/** A row's shape: bars where its words and stat go, at a real row's height. */
function SkeletonRow({ bars }: { bars: (typeof BARS)[number] }) {
  const [target, base, stat] = bars;

  return (
    <li className={w.row}>
      <span className={`${u.button} ${w.head}`}>
        <span className={w.words}>
          <span
            className={`${w.bar} ${w.barTarget}`}
            style={{ width: `${String(target)}ch` }}
          />
          <span
            className={`${w.bar} ${w.barBase}`}
            style={{ width: `${String(base)}ch` }}
          />
        </span>
        <span className={w.meta}>
          <span
            className={`${w.bar} ${w.barMain}`}
            style={{ width: `${String(stat)}ch` }}
          />
          <span className={`${w.bar} ${w.barSub}`} />
        </span>
        {chevron}
      </span>
    </li>
  );
}

/**
 * The Wordbook while it loads (boards Wb52List and Wb52 option A, loading):
 * PROGRESS with its numbers still blocks, the WORDS / PHRASES switch with neither on, the search, FILTER and export row, and each label's header with its words in
 * place and its count still a bar, the first groups over rows of shapes, in
 * the real classes so the Book replaces it without anything moving. Inert:
 * nothing in it can be focused or pressed, and screen readers hear only
 * LOADING. `shell` is the page's static shell: it brings its own `<main>`.
 * Without it, it fills the Wordbook's `<main>` once the pack is read.
 */
export async function BookSkeleton({ shell = false }: { shell?: boolean }) {
  const t = await getTranslations();

  const skeleton = (
    <>
      <p className={styles.srOnly} role="status">
        {t("wordbook.loading")}
      </p>
      <div className={w.skeleton} inert>
        <ProgressBoardSkeleton />
        <div className={m.panel}>
          <div className={w.listHead}>
            <KindSwitch />
            <div className={w.tools}>
              <span data-focus-field className={w.searchField}>
                <input
                  type="search"
                  className={w.search}
                  tabIndex={-1}
                  readOnly
                />
              </span>
              <span className={`${u.button} ${w.filterOpen}`}>
                {funnel}
                {t("wordbook.filterButton")}
              </span>
            </div>
          </div>
          <div className={w.groups}>
            {LABELS.map((label, i) => (
              <div key={label} className={w.group}>
                <h3 className={w.groupHeading}>
                  <span className={`${w.groupHead} ${LABEL_CLASS[label]}`}>
                    <GroupHead
                      label={label}
                      name={t(`wordbook.labels.${label}`)}
                      line={t(`wordbook.labelLines.${label}`)}
                      count={<span className={`${w.bar} ${w.barCount}`} />}
                    />
                  </span>
                </h3>
                {i < WITH_ROWS && (
                  <ol className={w.list}>
                    {Array.from({ length: WORDBOOK.groupFirst }, (_, n) => (
                      <SkeletonRow key={n} bars={BARS[n % BARS.length]} />
                    ))}
                  </ol>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );

  return shell ? <main className={w.body}>{skeleton}</main> : skeleton;
}
