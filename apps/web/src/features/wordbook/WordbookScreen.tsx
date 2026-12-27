import { type ReactNode, Suspense } from "react";

import { AreaScreen } from "../hub/AreaScreen";
import { BookSkeleton } from "./BookSkeleton";
import { WordbookContents } from "./WordbookContents";

import w from "./wordbook.module.css";

/**
 * `/wordbook`: the Wordbook, under the shared top bar; BACK goes to the hub.
 * `children` is the Wordbook the URL names, a `Book` from the server. The
 * skeleton holds its place until both it and the pack's words have arrived.
 */
export function WordbookScreen({ children }: { children: ReactNode }) {
  return (
    <AreaScreen screen="wordbook">
      <main className={w.body}>
        <Suspense fallback={<BookSkeleton />}>
          <WordbookContents>{children}</WordbookContents>
        </Suspense>
      </main>
    </AreaScreen>
  );
}
