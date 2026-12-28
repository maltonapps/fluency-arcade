"use client";

import { useRouter } from "next/navigation";

import { LoadFailed } from "@fluency-arcade/web-ui/features/wordbook/Messages.tsx";

import m from "@fluency-arcade/web-ui/features/wordbook/parts.module.css";

/** A Wordbook page (the Progress page, a word stats page) didn't load: the Wordbook's load-failed line, whose RETRY renders the page again. `inCard`, a card already frames it. */
export function PageFailed({ inCard = false }: { inCard?: boolean }) {
  const router = useRouter();
  const failed = (
    <LoadFailed
      onRetry={() => {
        router.refresh();
      }}
    />
  );

  return inCard ? failed : <div className={m.panel}>{failed}</div>;
}
