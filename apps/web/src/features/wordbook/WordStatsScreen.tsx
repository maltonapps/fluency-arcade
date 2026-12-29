import { type ReactNode, Suspense } from "react";

import { AreaScreen } from "../hub/AreaScreen";
import { AccountGate } from "./AccountGate";
import { WordStatsSkeleton } from "./WordStatsSkeleton";

import w from "@fluency-arcade/web-ui/features/wordbook/wordbook.module.css";

/**
 * `/wordbook/words/[itemId]`: a word stats page (#647) under the shared top
 * bar; BACK goes to the Wordbook list it was opened from. `children` is the page the URL names, from
 * the server, its skeleton holding its place until it arrives; a guest is
 * asked to sign in instead.
 */
export function WordStatsScreen({
  back,
  children,
}: {
  /** The Wordbook list the page was opened from (`listBack`). */
  back: string;
  children: ReactNode;
}) {
  return (
    <AreaScreen screen="wordStats" back={back}>
      <main className={w.body}>
        <AccountGate>
          <Suspense fallback={<WordStatsSkeleton />}>{children}</Suspense>
        </AccountGate>
      </main>
    </AreaScreen>
  );
}
