import { GAME_NAME } from "@fluency-arcade/core/config/game";
import { env } from "cloudflare:workers";
import { data, type ShouldRevalidateFunctionArgs } from "react-router";
import { useTranslations } from "use-intl";

import { AccountScreen } from "../features/account/AccountScreen";
import { homeUrl } from "../features/account/gameApp";
import { NoPlayer } from "../features/account/NoPlayer";
import { PageError } from "../features/account/PageError";
import { PageFailed } from "../features/account/PageFailed";
import { useFrame } from "../features/account/useFrame";
import { readVisit } from "../features/account/visit";
import { WordbookExport } from "../features/wordbook/WordbookExport";
import { WordbookPage } from "../features/wordbook/WordbookPage";
import { openedIn, readsAgain } from "../features/wordbook/wordbookPlaces";
import { readWordbook } from "../features/wordbook/wordbookReads";
import type { Route } from "./+types/wordbook";

import w from "@fluency-arcade/web-ui/features/wordbook/wordbook.module.css";

/** The page runs in the browser too (`root.tsx`). */
export const handle = { scripts: true };

/**
 * The signed-in player's Wordbook (`/wordbook`), read from the API as them.
 * It waits for the list: React Router puts the scroll back once, as the
 * document arrives, and a skeleton is shorter than the list it stands for.
 */
export async function loader({ request }: Route.LoaderArgs) {
  const { page, visitor, text, headers } = await readVisit(
    request,
    env.API_URL,
    (read, packId) =>
      readWordbook(read, packId, openedIn(new URL(request.url).searchParams)),
  );

  return data(
    {
      visitor,
      title: `${text.wordbook.pageTitle} · ${GAME_NAME}`,
      book: await page,
    },
    { headers },
  );
}

export const shouldRevalidate = ({
  currentUrl,
  nextUrl,
}: ShouldRevalidateFunctionArgs) => readsAgain(currentUrl, nextUrl);

/** An account's page: kept out of search, but crawlable so the noindex is read, as today's. A page that didn't load gives its own title (`PageError`). */
export const meta: Route.MetaFunction = ({ loaderData }) => [
  ...(loaderData ? [{ title: loaderData.title }] : []),
  { name: "robots", content: "noindex" },
];

export default function Wordbook({
  loaderData: { visitor, book },
}: Route.ComponentProps) {
  const t = useTranslations();
  const { app, asked } = useFrame();

  return (
    <AccountScreen
      title={t("wordbook.title")}
      back={homeUrl(app)}
      visitor={visitor}
      tool={
        book &&
        book !== "failed" && (
          <WordbookExport packId={app.packId} book={book.book} />
        )
      }
    >
      <main className={w.body}>
        <NoPlayer visitor={visitor} />
        {book === "failed" && <PageFailed />}
        {book && book !== "failed" && visitor && visitor !== "failed" && (
          <WordbookPage
            // Another account's search and open dialog aren't this one's.
            key={visitor.id}
            data={book}
            app={app}
            asked={asked}
            account={visitor.id}
          />
        )}
      </main>
    </AccountScreen>
  );
}

export function ErrorBoundary() {
  const t = useTranslations();

  return (
    <PageError
      pageTitle={t("wordbook.pageTitle")}
      title={t("wordbook.title")}
      back={homeUrl(useFrame().app)}
      className={w.body}
    />
  );
}
