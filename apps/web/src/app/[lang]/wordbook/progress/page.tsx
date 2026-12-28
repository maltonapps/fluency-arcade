import { premiumHref } from "@fluency-arcade/core/features/premium/premiumBack";
import { breakdownsOf } from "@fluency-arcade/core/features/progress-page/breakdown";
import {
  offeredIds,
  offeredRows,
} from "@fluency-arcade/core/features/progress-page/offeredRows";
import {
  namesPremium,
  readBy,
  readWindow,
} from "@fluency-arcade/core/features/progress-page/progressParams";
import type { ProgressWindow } from "@fluency-arcade/core/features/progress-page/progressSeries";
import { getPackShell, loadPack } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { premiumOnSale } from "@fluency-arcade/server/features/premium/data/premium";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { type ComponentProps, Suspense } from "react";

import { InScreen } from "@/components/InScreen";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { shownPackId } from "@/features/language/packCookie";
import { readChosenPack } from "@/features/language/server/chosenPack";
import { loadStatsLock } from "@/features/premium/server/data/statsLockPage";
import { BreakdownCards } from "@/features/progress-page/BreakdownCards";
import { BreakdownTable } from "@/features/progress-page/BreakdownTable";
import { Findings } from "@/features/progress-page/Findings";
import { FindingsSkeleton } from "@/features/progress-page/FindingsSkeleton";
import { LockedBreakdown } from "@/features/progress-page/LockedBreakdown";
import { ProgressFigures } from "@/features/progress-page/ProgressFigures";
import { ProgressLanes } from "@/features/progress-page/ProgressLanes";
import { ProgressScreen } from "@/features/progress-page/ProgressScreen";
import {
  BreakdownSkeleton,
  CardsSkeleton,
  FiguresSkeleton,
  LanesSkeleton,
  ProgressShell,
} from "@/features/progress-page/ProgressSkeleton";
import { progressHref } from "@/features/progress-page/progressUrl";
import {
  readFigures,
  readFindings,
  readTable,
} from "@/features/progress-page/server/data/pageReads";
import { PageFailed } from "@/features/wordbook/PageFailed";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();

  return {
    title: t("progressPage.pageTitle"),
    // Account-only: kept out of search, but crawlable so the noindex is read.
    robots: { index: false },
  };
}

/**
 * The Progress page (#596): the shell is static, its top bar over the
 * page's skeleton; the top bar streams in once the chosen pack and the
 * account are read (ADR 0018), the window and breakdown the URL names with
 * it, and the figures, then the findings (#1414) with the lanes and the
 * breakdown table that follow them, in holes of their own, so the router
 * caches and prefetches each by URL. A free account sees the premium parts
 * locked while premium is on sale (#1435), and a link to one opens the
 * premium screen.
 */
export default function ProgressPage({
  searchParams,
}: PageProps<"/[lang]/wordbook/progress">) {
  return (
    <Suspense
      fallback={
        <AreaFallback screen="progress">
          <ProgressShell onSale={premiumOnSale()} />
        </AreaFallback>
      }
    >
      <InScreen>
        <ProgressScreen>
          <Page searchParams={searchParams} />
        </ProgressScreen>
      </InScreen>
    </Suspense>
  );
}

async function Page({
  searchParams,
}: Pick<PageProps<"/[lang]/wordbook/progress">, "searchParams">) {
  const params = await searchParams;
  const window = readWindow(params);
  // Before a language is chosen the page, like the Wordbook, shows the default pack.
  const packId = shownPackId(await readChosenPack());
  const locked = await loadStatsLock(packId);

  if (locked && namesPremium(params)) {
    redirect(premiumHref(progressHref("4w")));
  }

  const pack = getPackShell(packId);
  const words = await loadPack(packId);
  // TOPIC's and GRAMMAR's rows, and each link only where the pack offers them.
  const offered = offeredRows(words);
  const by = readBy(params, breakdownsOf(offeredIds(offered)), "skill");
  const language = pack.meta.target.name;
  // One read for the figures and the lanes, on either side of the findings.
  const progress = readFigures(packId, window, locked);
  const lanesSkeleton = <LanesSkeleton window={window} locked={locked} />;
  const shown = { window, by, pack, offered };

  return (
    <>
      {/* A new window shows its skeleton, not the last window's charts. */}
      <Suspense
        key={`figures:${window}`}
        fallback={
          <FiguresSkeleton
            language={language}
            pack={pack}
            window={window}
            by={by}
            locked={locked}
          />
        }
      >
        <Figures
          language={language}
          pack={pack}
          window={window}
          by={by}
          locked={locked}
          reading={progress}
        />
      </Suspense>
      {/*
        The findings and what follows them, shown together: an account with
        no findings has no cards, and nothing already read moves up into
        their place. No key: the findings are the same in every window, and
        stay; a new window's skeletons wait for their read.
      */}
      <Suspense
        fallback={
          <>
            <FindingsSkeleton locked={locked} />
            {lanesSkeleton}
            {locked ? (
              <LockedBreakdown pack={pack} />
            ) : (
              <BreakdownSkeleton {...shown} />
            )}
          </>
        }
      >
        <Found packId={packId} pack={words} locked={locked} />
        <Suspense key={`lanes:${window}`} fallback={lanesSkeleton}>
          <Lanes window={window} reading={progress} locked={locked} />
        </Suspense>
        {/* Locked, there is nothing to read. */}
        {locked ? (
          <LockedBreakdown pack={pack} />
        ) : (
          <BreakdownTable window={window} by={by} offered={offered}>
            {/* A new breakdown or window shows the cards' skeleton, each closed; the switch and the charts stay. */}
            <Suspense
              key={`cards:${window}:${by}`}
              fallback={<CardsSkeleton {...shown} />}
            >
              <Cards packId={packId} {...shown} />
            </Suspense>
          </BreakdownTable>
        )}
      </Suspense>
    </>
  );
}

/** The figures' read, on its way: null for a guest, who is asked to sign in instead. */
type Reading = ReturnType<typeof readFigures>;

async function Figures({
  reading,
  ...props
}: Omit<ComponentProps<typeof ProgressFigures>, "progress"> & {
  reading: Reading;
}) {
  const progress = await reading;

  if (progress === "failed") {
    return <PageFailed />;
  }

  return progress && <ProgressFigures {...props} progress={progress} />;
}

/** The lanes and PACK COVERAGE; nothing after a failed read, which the figures over them say. */
async function Lanes({
  window,
  reading,
  locked,
}: {
  window: ProgressWindow;
  reading: Reading;
  locked: boolean;
}) {
  const progress = await reading;

  return progress && progress !== "failed" ? (
    <ProgressLanes window={window} progress={progress} locked={locked} />
  ) : null;
}

/** TROUBLE WORDS and WEAK SPOTS, from the Wordbook's own read; left out when it fails. */
async function Found({
  packId,
  pack,
  locked,
}: {
  packId: string;
  pack: LanguagePack;
  locked: boolean;
}) {
  const findings = await readFindings(packId, pack, locked);

  return findings && <Findings pack={pack} findings={findings} />;
}

async function Cards({
  packId,
  ...props
}: Omit<ComponentProps<typeof BreakdownCards>, "rows"> & { packId: string }) {
  const rows = await readTable(packId, props.window, props.by);

  if (rows === "failed") {
    return <PageFailed inCard />;
  }

  // Null for a guest, who is asked to sign in instead.
  return rows && <BreakdownCards {...props} rows={rows} />;
}
