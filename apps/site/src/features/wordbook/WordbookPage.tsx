import { loadPack } from "@fluency-arcade/core/packs/index";
import { use } from "react";

import { BookView } from "@fluency-arcade/web-ui/features/wordbook/BookView.tsx";

import type { GameApp } from "../account/gameApp";
import { siteWordbook } from "./siteWordbook";
import { useWordbookNav } from "./useWordbookNav";
import { WordbookParts } from "./wordbookParts";
import type { WordbookData } from "./wordbookReads";

/** The Wordbook of a signed-in player: today's. */
export function WordbookPage({
  data: { book, boards, opened },
  app,
  siteUrl,
  asked,
  account,
}: {
  data: WordbookData;
  app: GameApp;
  /** Today's site, which still has the gallery and the word stats pages. */
  siteUrl: string;
  /** The course the page's address names. */
  asked: string | null;
  /** The player's id. */
  account: string;
}) {
  const pack = use(loadPack(app.packId));
  const nav = useWordbookNav(pack, account);

  return (
    <WordbookParts value={{ app, opened }}>
      <BookView
        // Another course's folded groups and open dialog aren't this one's.
        key={app.packId}
        site={siteWordbook({ app, siteUrl, asked })}
        nav={nav}
        pack={pack}
        book={book}
        boards={boards}
      />
    </WordbookParts>
  );
}
