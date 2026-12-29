"use client";

import type { KindBook } from "@fluency-arcade/core/features/wordbook/bookKinds";

import { BookView } from "@fluency-arcade/web-ui/features/wordbook/BookView.tsx";
import type { ProgressBoards } from "@fluency-arcade/web-ui/features/wordbook/ProgressBoard.tsx";

import { PageFailed } from "./PageFailed";
import { useBook } from "./useBook";
import { useWordbookNav } from "./useWordbookNav";
import { webWordbook } from "./webWordbook";

/** The account's Wordbook as the URL names it, streamed in from the server (`BookView`). */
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
  const nav = useWordbookNav({ book });

  return book ? (
    <BookView
      site={webWordbook}
      nav={nav}
      pack={pack}
      book={book}
      boards={boards}
    />
  ) : (
    <PageFailed />
  );
}
