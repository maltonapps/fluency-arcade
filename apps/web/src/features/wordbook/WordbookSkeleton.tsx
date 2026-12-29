import { getTranslations } from "next-intl/server";

import { BookSkeleton } from "@fluency-arcade/web-ui/features/wordbook/BookSkeleton.tsx";

import { webWordbook } from "./webWordbook";

import w from "@fluency-arcade/web-ui/features/wordbook/wordbook.module.css";

/** `BookSkeleton` in the page's language. `shell` is the page's static shell: it brings its own `<main>`. */
export async function WordbookSkeleton({ shell = false }: { shell?: boolean }) {
  const skeleton = (
    <BookSkeleton t={await getTranslations()} site={webWordbook} />
  );

  return shell ? <main className={w.body}>{skeleton}</main> : skeleton;
}
