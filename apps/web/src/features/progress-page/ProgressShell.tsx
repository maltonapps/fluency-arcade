import { shownPackId } from "@fluency-arcade/core/features/language/packCookie";
import { offeredRows } from "@fluency-arcade/core/features/progress-page/offeredRows";
import { getPackShell, loadPack } from "@fluency-arcade/core/packs/index";

import { FindingsSkeleton } from "@fluency-arcade/web-ui/features/progress-page/FindingsSkeleton.tsx";
import {
  BreakdownSkeleton,
  FiguresSkeleton,
  LanesSkeleton,
} from "@fluency-arcade/web-ui/features/progress-page/ProgressSkeleton.tsx";

import { webProgress } from "./webProgress";

import p from "@fluency-arcade/web-ui/features/progress-page/progress.module.css";

/**
 * The static page's skeleton, before the pack and the URL are read, in its
 * own `<main>`: every part's own, at 4 WEEKS and on SKILL, as a first
 * visit, BREAKDOWN's with its first six rows: the grammar groups after them
 * differ by pack. While premium is on sale it ends after the rings: the
 * cards under them are locked for a free account, at other heights, and it
 * can't know the account. The page's own skeletons draw them once it does.
 */
export async function ProgressShell({ onSale }: { onSale: boolean }) {
  const site = await webProgress();
  const packId = shownPackId(null);
  const pack = getPackShell(packId);

  return (
    <main className={onSale ? `${p.body} ${p.shell}` : p.body}>
      <FiguresSkeleton
        site={site}
        language={null}
        pack={pack}
        window="4w"
        by="skill"
        locked={onSale}
      />
      {!onSale && (
        <>
          <FindingsSkeleton site={site} locked={false} />
          <LanesSkeleton site={site} window="4w" locked={false} />
          <BreakdownSkeleton
            site={site}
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
