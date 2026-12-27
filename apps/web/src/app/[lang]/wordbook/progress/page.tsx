import { breakdownsOf } from "@fluency-arcade/core/features/progress-page/breakdown";
import {
  offeredIds,
  offeredRows,
} from "@fluency-arcade/core/features/progress-page/offeredRows";
import type { Progress } from "@fluency-arcade/core/features/progress-page/progressJson";
import {
  readBy,
  readWindow,
} from "@fluency-arcade/core/features/progress-page/progressParams";
import type { ProgressWindow } from "@fluency-arcade/core/features/progress-page/progressSeries";
import { findingsOf } from "@fluency-arcade/core/features/wordbook/findings";
import { getPackShell, loadPack } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { type ComponentProps, Suspense } from "react";

import { InScreen } from "@/components/InScreen";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { shownPackId } from "@/features/language/packCookie";
import { readChosenPack } from "@/features/language/server/chosenPack";
import { BreakdownTable } from "@/features/progress-page/BreakdownTable";
import { Findings } from "@/features/progress-page/Findings";
import { FindingsSkeleton } from "@/features/progress-page/FindingsSkeleton";
import { ProgressFigures } from "@/features/progress-page/ProgressFigures";
import { ProgressLanes } from "@/features/progress-page/ProgressLanes";
import { ProgressScreen } from "@/features/progress-page/ProgressScreen";
import {
  BreakdownSkeleton,
  FiguresSkeleton,
  LanesSkeleton,
  ProgressShell,
} from "@/features/progress-page/ProgressSkeleton";
import {
  loadBreakdown,
  loadProgress,
} from "@/features/progress-page/server/data/progressPage";
import { PageFailed } from "@/features/wordbook/PageFailed";
import { loadWordbookBoards } from "@/features/wordbook/server/wordbookPage";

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
 * caches and prefetches each by URL.
 */
export default function ProgressPage({
  searchParams,
}: PageProps<"/[lang]/wordbook/progress">) {
  return (
    <Suspense
      fallback={
        <AreaFallback screen="progress">
          <ProgressShell />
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
  const pack = getPackShell(packId);
  const words = await loadPack(packId);
  // TOPIC's and GRAMMAR's rows, and each link only where the pack offers them.
  const offered = offeredRows(words);
  const by = readBy(params, breakdownsOf(offeredIds(offered)), "skill");
  const language = pack.meta.target.name;
  // One read for the figures and the lanes, on either side of the findings.
  const progress = orFailed(loadProgress(packId, window));
  const lanesSkeleton = <LanesSkeleton window={window} />;
  const tableSkeleton = (
    <BreakdownSkeleton window={window} by={by} pack={pack} offered={offered} />
  );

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
          />
        }
      >
        <Figures
          language={language}
          pack={pack}
          window={window}
          by={by}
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
            <FindingsSkeleton />
            {lanesSkeleton}
            {tableSkeleton}
          </>
        }
      >
        <Found packId={packId} pack={words} />
        <Suspense key={`lanes:${window}`} fallback={lanesSkeleton}>
          <Lanes window={window} reading={progress} />
        </Suspense>
        {/* A new breakdown or window shows the table's skeleton; the charts stay. */}
        <Suspense key={`table:${window}:${by}`} fallback={tableSkeleton}>
          <Table
            packId={packId}
            pack={pack}
            offered={offered}
            window={window}
            by={by}
          />
        </Suspense>
      </Suspense>
    </>
  );
}

/** The figures' read, on its way: null for a guest, who is asked to sign in instead. */
type Reading = Promise<Progress | "failed" | null>;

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
}: {
  window: ProgressWindow;
  reading: Reading;
}) {
  const progress = await reading;

  return progress && progress !== "failed" ? (
    <ProgressLanes window={window} progress={progress} />
  ) : null;
}

/** TROUBLE WORDS and WEAK SPOTS, from the Wordbook's own read; left out when it fails. */
async function Found({ packId, pack }: { packId: string; pack: LanguagePack }) {
  const boards = await orFailed(loadWordbookBoards(packId));

  return boards && boards !== "failed" ? (
    <Findings pack={pack} findings={findingsOf(pack, boards.today)} />
  ) : null;
}

async function Table({
  packId,
  ...props
}: Omit<ComponentProps<typeof BreakdownTable>, "rows"> & { packId: string }) {
  const rows = await orFailed(loadBreakdown(packId, props.window, props.by));

  if (rows === "failed") {
    return <PageFailed />;
  }

  // Null for a guest, who is asked to sign in instead.
  return rows && <BreakdownTable {...props} rows={rows} />;
}

/** A page read, or "failed" when it throws: the part shows the load-failed line and RETRY, and the cause goes to the server log. */
async function orFailed<T>(read: Promise<T>) {
  try {
    return await read;
  } catch (error) {
    console.error(error);

    return "failed" as const;
  }
}
