import { shownPackId } from "@fluency-arcade/core/features/language/packCookie";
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
import { foundPack } from "@fluency-arcade/core/features/wordbook/findings";
import { getPackShell, loadPack } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { premiumOnSale } from "@fluency-arcade/server/features/premium/data/premium";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { InScreen } from "@/components/InScreen";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { readChosenPack } from "@/features/language/server/chosenPack";
import { loadStatsLock } from "@/features/premium/server/data/statsLockPage";
import { ProgressScreen } from "@/features/progress-page/ProgressScreen";
import { ProgressShell } from "@/features/progress-page/ProgressShell";
import {
  readFigures,
  readFindings,
  readTable,
} from "@/features/progress-page/server/data/pageReads";
import { webProgress } from "@/features/progress-page/webProgress";
import { PageFailed } from "@/features/wordbook/PageFailed";

import { BreakdownCards } from "@fluency-arcade/web-ui/features/progress-page/BreakdownCards.tsx";
import { Findings } from "@fluency-arcade/web-ui/features/progress-page/Findings.tsx";
import { ProgressFigures } from "@fluency-arcade/web-ui/features/progress-page/ProgressFigures.tsx";
import { ProgressLanes } from "@fluency-arcade/web-ui/features/progress-page/ProgressLanes.tsx";
import {
  ProgressParts,
  type ProgressView,
} from "@fluency-arcade/web-ui/features/progress-page/ProgressParts.tsx";
import { progressHref } from "@fluency-arcade/web-ui/features/progress-page/progressUrl.ts";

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

  const words = await loadPack(packId);
  // TOPIC's and GRAMMAR's rows, and each link only where the pack offers them.
  const offered = offeredRows(words);
  const view: ProgressView = {
    site: await webProgress(),
    window,
    by: readBy(params, breakdownsOf(offeredIds(offered)), "skill"),
    pack: getPackShell(packId),
    offered,
    locked,
  };
  // One read for the figures and the lanes, on either side of the findings.
  const reading = readFigures(packId, window, locked);

  return (
    <ProgressParts
      view={view}
      figures={<Figures view={view} reading={reading} />}
      findings={<Found view={view} words={words} />}
      lanes={<Lanes view={view} reading={reading} />}
      cards={<Cards view={view} />}
    />
  );
}

/** The figures' read, on its way: null for a guest, who is asked to sign in instead. */
type Reading = ReturnType<typeof readFigures>;

async function Figures({
  view: { site, window, by, pack, locked },
  reading,
}: {
  view: ProgressView;
  reading: Reading;
}) {
  const progress = await reading;

  if (progress === "failed") {
    return <PageFailed />;
  }

  return (
    progress && (
      <ProgressFigures
        site={site}
        window={window}
        by={by}
        pack={pack}
        locked={locked}
        language={pack.meta.target.name}
        progress={progress}
      />
    )
  );
}

/** The lanes and PACK COVERAGE; nothing after a failed read, which the figures over them say. */
async function Lanes({
  view: { site, window, locked },
  reading,
}: {
  view: ProgressView;
  reading: Reading;
}) {
  const progress = await reading;

  return progress && progress !== "failed" ? (
    <ProgressLanes
      site={site}
      window={window}
      progress={progress}
      locked={locked}
    />
  ) : null;
}

/** TROUBLE WORDS and WEAK SPOTS, from the Wordbook's own read; left out when it fails. */
async function Found({
  view: { site, pack, locked },
  words,
}: {
  view: ProgressView;
  words: LanguagePack;
}) {
  const findings = await readFindings(pack.meta.id, words, locked);

  return (
    findings && (
      <Findings
        site={site}
        pack={foundPack(words, findings)}
        findings={findings}
      />
    )
  );
}

async function Cards({
  view: { site, window, by, pack, offered },
}: {
  view: ProgressView;
}) {
  const rows = await readTable(pack.meta.id, window, by);

  if (rows === "failed") {
    return <PageFailed inCard />;
  }

  // Null for a guest, who is asked to sign in instead.
  return (
    rows && (
      <BreakdownCards
        site={site}
        window={window}
        by={by}
        pack={pack}
        offered={offered}
        rows={rows}
      />
    )
  );
}
