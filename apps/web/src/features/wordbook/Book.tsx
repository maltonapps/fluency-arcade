"use client";

import {
  countTarget,
  type KindBook,
  kindList,
  kindOfItem,
} from "@fluency-arcade/core/features/wordbook/bookKinds";
import { bookForecast } from "@fluency-arcade/core/features/wordbook/dueForecast";
import { itemFacts } from "@fluency-arcade/core/features/wordbook/itemFacts";
import {
  type Label,
  LABELS,
} from "@fluency-arcade/core/features/wordbook/itemLabel";
import { shownGroups } from "@fluency-arcade/core/features/wordbook/shownGroups";
import type { WordbookGroups } from "@fluency-arcade/core/features/wordbook/wordbook";
import { isFiltering } from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { findItem } from "@fluency-arcade/core/packs/index";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

import {
  LoadFailed,
  Message,
} from "@fluency-arcade/web-ui/features/wordbook/Messages.tsx";

import { Groups } from "./Groups";
import { ListHead } from "./ListHead";
import { Empty, EmptyBook } from "./Messages";
import { ProgressBoard, type ProgressBoards } from "./ProgressBoard";
import { useBook } from "./useBook";
import { useWordbookNav, type WordbookNav } from "./useWordbookNav";
import { WordbookLink } from "./WordbookLink";
import { groupAnchor } from "./wordbookUrl";

import m from "@fluency-arcade/web-ui/features/wordbook/parts.module.css";

import w from "./wordbook.module.css";

/** A label's group on this page. */
const anchorOf = (label: Label) => `#${groupAnchor(label)}`;

/**
 * No words yet: NO WORDS YET with LESSONS (#1325) first, over PROGRESS at
 * zero (round 79), left out when the boards didn't load.
 */
function NoWords({
  book,
  boards,
}: {
  book: WordbookGroups;
  boards: ProgressBoards | null;
}) {
  return (
    <>
      <div className={`${m.panel} ${w.panelFirst}`}>
        <EmptyBook />
      </div>
      {boards && (
        <ProgressBoard
          counts={book.counts}
          countHref={anchorOf}
          tomorrow={book.tomorrow}
          boards={boards}
        />
      )}
    </>
  );
}

/** No row matches the search and filters; CLEAR FILTERS goes back to the plain list. */
function NoMatches({ nav }: { nav: WordbookNav }) {
  const t = useTranslations();

  return (
    <Message
      title={t("wordbook.noMatchesTitle")}
      text={t("wordbook.noMatchesBody")}
    >
      <WordbookLink
        href={nav.clearHref}
        className={m.plain}
        onClick={nav.forget}
      >
        {t("wordbook.clearFilters")}
      </WordbookLink>
    </Message>
  );
}

/**
 * One account's Wordbook in one pack, as the URL names it (`wordbookHref`),
 * streamed in from the server: PROGRESS over one panel, the
 * WORDS / PHRASES switch, search and FILTER over the chosen kind's items
 * grouped by label (`kindList`). Every change is the URL (`useWordbookNav`);
 * the rows are the server's, or the browser's matches of every item through
 * the search and filters (`shownGroups`). PROGRESS covers both kinds.
 */
export function Book({
  book,
  boards,
}: {
  /** Null for a failed read. */
  book: KindBook | null;
  /** PROGRESS's weeks and DUE items; null for a failed read, which leaves them out. */
  boards: ProgressBoards | null;
}) {
  const { pack } = useBook();
  const router = useRouter();
  const nav = useWordbookNav({ book });

  if (!book) {
    return (
      <div className={m.panel}>
        <LoadFailed onRetry={() => router.refresh()} />
      </div>
    );
  }

  if (LABELS.every((label) => book.counts[label] === 0)) {
    return <NoWords book={book} boards={boards} />;
  }

  const { filters, shown, kind } = nav.asked;
  const asked = { filters, shown, facts: itemFacts(pack) };
  const list = kindList(book, kind, (itemId) =>
    kindOfItem(findItem(pack, itemId)),
  );
  const { groups, matches: found } = shownGroups(list, asked);
  // Every match of both kinds, for PROGRESS: null when not filtering,
  // "loading" until every item has arrived to filter.
  const matches =
    isFiltering(filters) && !nav.listed
      ? "loading"
      : shownGroups(book, asked).matches;
  // A label the chosen kind lacks is all the other kind's: its count leads
  // there. One the search or filters hide leads nowhere.
  const countHref = (label: Label) => {
    const target = countTarget(groups[label]);
    const other = kind === "words" ? "phrases" : "words";

    return target === "other"
      ? `${nav.kindHref(other)}${anchorOf(label)}`
      : target && anchorOf(label);
  };

  return (
    <>
      {boards && (
        <ProgressBoard
          counts={book.counts}
          countHref={countHref}
          tomorrow={
            matches === "loading" ? null : bookForecast(book, matches).tomorrow
          }
          boards={boards}
        />
      )}
      <div className={m.panel}>
        <ListHead nav={nav} />
        {LABELS.every((label) => list.counts[label] === 0) ? (
          <Empty play={!boards} />
        ) : found?.length === 0 ? (
          <NoMatches nav={nav} />
        ) : (
          <Groups book={book} groups={groups} nav={nav} />
        )}
      </div>
    </>
  );
}
