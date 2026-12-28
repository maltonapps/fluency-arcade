import { loadPack } from "@fluency-arcade/core/packs/index";
import { Suspense, use } from "react";
import { Await } from "react-router";
import { useTranslations } from "use-intl";

import { BookSkeleton } from "@fluency-arcade/web-ui/features/wordbook/BookSkeleton.tsx";
import { BookView } from "@fluency-arcade/web-ui/features/wordbook/BookView.tsx";
import type { WordbookSite } from "@fluency-arcade/web-ui/features/wordbook/wordbookSite.ts";

import type { GameApp } from "../account/gameApp";
import { PageFailed } from "../account/PageFailed";
import { siteWordbook } from "./siteWordbook";
import { useWordbookNav } from "./useWordbookNav";
import { WordbookParts } from "./wordbookParts";
import type { WordbookData } from "./wordbookReads";

function Book({
  data: { book, boards, opened },
  site,
  app,
}: {
  data: WordbookData;
  site: WordbookSite;
  app: GameApp;
}) {
  const pack = use(loadPack(app.packId));
  const nav = useWordbookNav(pack);

  return (
    <WordbookParts value={{ app, opened }}>
      <BookView
        // Another course's folded groups and open dialog aren't this one's.
        key={app.packId}
        site={site}
        nav={nav}
        pack={pack}
        book={book}
        boards={boards}
      />
    </WordbookParts>
  );
}

/** The Wordbook of a signed-in player: today's, behind its skeleton until its words arrive. */
export function WordbookPage({
  reading,
  app,
  siteUrl,
  asked,
}: {
  reading: Promise<WordbookData | "failed">;
  app: GameApp;
  /** Today's site, which still has the gallery and the word stats pages. */
  siteUrl: string;
  asked: string | null;
}) {
  const site = siteWordbook({ app, siteUrl, asked });

  return (
    <Suspense fallback={<BookSkeleton t={useTranslations()} site={site} />}>
      <Await resolve={reading} errorElement={<PageFailed />}>
        {(data) =>
          data === "failed" ? (
            <PageFailed />
          ) : (
            <Book data={data} site={site} app={app} />
          )
        }
      </Await>
    </Suspense>
  );
}
