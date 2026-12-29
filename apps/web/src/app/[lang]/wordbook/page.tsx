import { shownPackId } from "@fluency-arcade/core/features/language/packCookie";
import { withoutTimes } from "@fluency-arcade/core/features/wordbook/withoutTimes";
import { isFiltering } from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { InScreen } from "@/components/InScreen";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { readChosenPack } from "@/features/language/server/chosenPack";
import { Book } from "@/features/wordbook/Book";
import {
  loadWordbookBoards,
  loadWordbookGroups,
} from "@/features/wordbook/server/wordbookPage";
import { WordbookScreen } from "@/features/wordbook/WordbookScreen";
import { WordbookSkeleton } from "@/features/wordbook/WordbookSkeleton";

import { readWordbookUrl } from "@fluency-arcade/web-ui/features/wordbook/wordbookUrl.ts";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();

  return {
    title: t("wordbook.pageTitle"),
    // Account-only: kept out of search, but crawlable so the noindex is read.
    robots: { index: false },
  };
}

/**
 * The Wordbook: the shell is static, its top bar over the book's skeleton;
 * the top bar and frame stream in once the chosen pack and the account are
 * read (ADR 0018), and the groups the URL names stream in behind them, so
 * the router caches and prefetches them by URL. `WordbookScreen`'s skeleton
 * holds its place until then.
 */
export default function WordbookPage({
  searchParams,
}: PageProps<"/[lang]/wordbook">) {
  return (
    <Suspense
      fallback={
        <AreaFallback screen="wordbook">
          <WordbookSkeleton shell />
        </AreaFallback>
      }
    >
      <InScreen>
        <WordbookScreen>
          <Page searchParams={searchParams} />
        </WordbookScreen>
      </InScreen>
    </Suspense>
  );
}

async function Page({
  searchParams,
}: Pick<PageProps<"/[lang]/wordbook">, "searchParams">) {
  const loaded = readWordbookUrl(await searchParams);
  // Before a language is chosen the Wordbook, like the top bar, shows the default pack.
  const packId = shownPackId(await readChosenPack());
  // While the search or a filter is on, the browser filters every item and
  // cuts each group to its shown rows itself.
  const whole = isFiltering(loaded.filters);
  // Null for a failed read (a guest never sees the Book), as are the boards,
  // read with the page so PROGRESS is in the first render.
  const [book, boards] = await Promise.all([
    readBook(packId, whole ? "all" : loaded.shown, loaded.kind),
    readBoards(packId),
  ]);

  return <Book book={book} boards={boards} />;
}

async function readBook(...args: Parameters<typeof loadWordbookGroups>) {
  try {
    const book = await loadWordbookGroups(...args);

    // It shows no answer time and no too-slow count, which are premium (#1435), so none goes to the browser.
    return book && withoutTimes(book);
  } catch (error) {
    // The Book shows the load-failed line and RETRY; the cause goes to the server log.
    console.error(error);

    return null;
  }
}

/** What PROGRESS shows; the Progress page's findings, part of them premium (#1435), stay on the server. */
async function readBoards(packId: string) {
  try {
    const boards = await loadWordbookBoards(packId);

    return boards && { weeks: boards.weeks, due: boards.today?.due ?? [] };
  } catch (error) {
    // The Wordbook shows without PROGRESS; the cause goes to the server log.
    console.error(error);

    return null;
  }
}
