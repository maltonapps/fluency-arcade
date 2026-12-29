import { shownPackId } from "@fluency-arcade/core/features/language/packCookie";
import { premiumHref } from "@fluency-arcade/core/features/premium/premiumBack";
import { readRange } from "@fluency-arcade/core/features/wordbook/speedParams";
import {
  findItem,
  getPackShell,
  loadPack,
} from "@fluency-arcade/core/packs/index";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { type ReactNode, Suspense } from "react";

import { InScreen } from "@/components/InScreen";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { readChosenPack } from "@/features/language/server/chosenPack";
import { loadStatsLock } from "@/features/premium/server/data/statsLockPage";
import { SwitchLink } from "@/features/progress-page/SwitchLink";
import { PageFailed } from "@/features/wordbook/PageFailed";
import { loadWordStats } from "@/features/wordbook/server/data/wordStatsPage";
import { WordStatsScreen } from "@/features/wordbook/WordStatsScreen";
import { WordStatsSkeleton } from "@/features/wordbook/WordStatsSkeleton";

import { WordStatsCard } from "@fluency-arcade/web-ui/features/wordbook/WordStatsCard.tsx";
import {
  listBack,
  readItemId,
  readList,
} from "@fluency-arcade/web-ui/features/wordbook/wordStatsPageUrl.ts";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();

  return {
    title: t("wordStats.pageTitle"),
    // Account-only: kept out of search, but crawlable so the noindex is read.
    robots: { index: false },
  };
}

/**
 * A word stats page (#647): the shell is static, its top bar over the
 * page's skeleton; the top bar streams in once the chosen pack and the
 * account are read (ADR 0018), and the item's round log behind it, read
 * once and cut to the range and games the URL names, so the router caches
 * and prefetches each by URL.
 */
export default function WordStatsPage({
  params,
  searchParams,
}: PageProps<"/[lang]/wordbook/words/[itemId]">) {
  return (
    <Suspense
      fallback={
        <AreaFallback screen="wordStats">
          <WordStatsSkeleton shell />
        </AreaFallback>
      }
    >
      <InScreen>
        <Screen searchParams={searchParams}>
          <Page params={params} searchParams={searchParams} />
        </Screen>
      </InScreen>
    </Suspense>
  );
}

/** The screen, its BACK going to the Wordbook list the URL names. */
async function Screen({
  searchParams,
  children,
}: Pick<PageProps<"/[lang]/wordbook/words/[itemId]">, "searchParams"> & {
  children: ReactNode;
}) {
  return (
    <WordStatsScreen back={listBack(readList(await searchParams))}>
      {children}
    </WordStatsScreen>
  );
}

async function Page({
  params,
  searchParams,
}: Pick<
  PageProps<"/[lang]/wordbook/words/[itemId]">,
  "params" | "searchParams"
>) {
  const itemId = readItemId((await params).itemId);

  if (itemId === null) {
    notFound();
  }

  const query = await searchParams;
  // Before a language is chosen the page, like the Wordbook, shows the default pack.
  const packId = shownPackId(await readChosenPack());

  const stats = await orFailed(loadWordStats(packId, itemId));

  if (stats === "failed") {
    return <PageFailed />;
  }

  if (stats === "unknown") {
    notFound();
  }

  // Null for a guest, who is asked to sign in instead.
  if (!stats) {
    return null;
  }

  // A premium page (#1435): a free account's opens the premium screen, whose BACK goes to the list.
  if (await loadStatsLock(packId)) {
    redirect(premiumHref(listBack(readList(query))));
  }

  const item = findItem(await loadPack(packId), itemId);

  if (!item) {
    notFound();
  }

  return (
    <WordStatsCard
      site={{ t: await getTranslations(), SwitchLink }}
      pack={getPackShell(packId)}
      item={item}
      stats={stats}
      range={readRange(query)}
      games={query.games}
      list={readList(query)}
    />
  );
}

/** The page's read, or "failed" when it throws: the page shows the load-failed line and RETRY, and the cause goes to the server log. */
async function orFailed<T>(read: Promise<T>) {
  try {
    return await read;
  } catch (error) {
    console.error(error);

    return "failed" as const;
  }
}
