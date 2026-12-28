import { offeredRows } from "@fluency-arcade/core/features/progress-page/offeredRows";
import type { ProgressWindow } from "@fluency-arcade/core/features/progress-page/progressSeries";
import { getPackShell, loadPack } from "@fluency-arcade/core/packs/index";
import { getTranslations } from "next-intl/server";
import type { ComponentProps } from "react";

import { shownPackId } from "../language/packCookie";
import { BreakdownCards } from "./BreakdownCards";
import { BreakdownTable } from "./BreakdownTable";
import { FindingsSkeleton } from "./FindingsSkeleton";
import { ProgressFigures } from "./ProgressFigures";
import { ProgressLanes } from "./ProgressLanes";

import styles from "../duel/game.module.css";
import p from "./progress.module.css";

/** BREAKDOWN's cards while they load, under its live switch: every name in place, the figures flat blocks. */
export async function CardsSkeleton(
  props: Omit<ComponentProps<typeof BreakdownCards>, "rows">,
) {
  const t = await getTranslations();

  return (
    <>
      <p className={styles.srOnly} role="status">
        {t("progressPage.loading")}
      </p>
      <div className={p.skeleton} inert>
        <BreakdownCards {...props} rows={null} />
      </div>
    </>
  );
}

/** The whole of BREAKDOWN, its switch too, while the findings over it load, under `FiguresSkeleton`'s status line. */
export function BreakdownSkeleton(
  props: Omit<ComponentProps<typeof BreakdownCards>, "rows">,
) {
  const { window, by, offered } = props;

  return (
    <div className={p.skeleton} inert>
      <BreakdownTable window={window} by={by} offered={offered}>
        <BreakdownCards {...props} rows={null} />
      </BreakdownTable>
    </div>
  );
}

/**
 * The Progress page's head and rings while they load (round 73, option B,
 * loading board): the page itself with no figures, so every name is in
 * place, the rings are tracks and the numbers flat blocks. It has the
 * page's status line.
 */
export async function FiguresSkeleton(
  props: Omit<ComponentProps<typeof ProgressFigures>, "progress">,
) {
  const t = await getTranslations();

  return (
    <>
      <p className={styles.srOnly} role="status">
        {t("progressPage.loading")}
      </p>
      <div className={p.skeleton} inert>
        <ProgressFigures {...props} progress={null} />
      </div>
    </>
  );
}

/** The lanes and PACK COVERAGE while they load, under `FiguresSkeleton`'s status line. */
export function LanesSkeleton({
  window,
  locked,
}: {
  window: ProgressWindow;
  locked: boolean;
}) {
  return (
    <div className={p.skeleton} inert>
      <ProgressLanes window={window} progress={null} locked={locked} />
    </div>
  );
}

/**
 * The static page's skeleton, before the pack and the URL are read, in its
 * own `<main>`: every part's own, at 4 WEEKS and on SKILL, as a first
 * visit, BREAKDOWN's with its first six rows: the grammar groups after them
 * differ by pack. While premium is on sale it ends after the rings: the
 * cards under them are locked for a free account, at other heights, and it
 * can't know the account. The page's own skeletons draw them once it does.
 */
export async function ProgressShell({ onSale }: { onSale: boolean }) {
  const packId = shownPackId(null);
  const pack = getPackShell(packId);

  return (
    <main className={onSale ? `${p.body} ${p.shell}` : p.body}>
      <FiguresSkeleton
        language={null}
        pack={pack}
        window="4w"
        by="skill"
        locked={onSale}
      />
      {!onSale && (
        <>
          <FindingsSkeleton locked={false} />
          <LanesSkeleton window="4w" locked={false} />
          <BreakdownSkeleton
            window="4w"
            by="skill"
            pack={pack}
            offered={{ ...offeredRows(await loadPack(packId)), groups: [] }}
          />
        </>
      )}
    </main>
  );
}
