import { GAME_NAME } from "@fluency-arcade/core/config/game";
import { env } from "cloudflare:workers";
import { data, type ShouldRevalidateFunctionArgs } from "react-router";
import { useTranslations } from "use-intl";

import { AccountScreen } from "../features/account/AccountScreen";
import { homeUrl } from "../features/account/gameApp";
import { INTERFACE_TEXT } from "../features/account/InterfaceText";
import { orLost } from "../features/account/lostConnection";
import { NoPlayer } from "../features/account/NoPlayer";
import { PageFailed } from "../features/account/PageFailed";
import { useLastRead } from "../features/account/useLastRead";
import { type Frame, readVisit } from "../features/account/visit";
import { WordbookPage } from "../features/wordbook/WordbookPage";
import { openedIn, readsAgain } from "../features/wordbook/wordbookPlaces";
import {
  readWordbook,
  type WordbookData,
} from "../features/wordbook/wordbookReads";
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
  const { page, text, headers, frame } = await readVisit(
    request,
    env,
    (read, packId) =>
      readWordbook(read, packId, openedIn(new URL(request.url).searchParams)),
  );

  return data(
    {
      ...frame,
      title: `${text.wordbook.pageTitle} · ${GAME_NAME}`,
      siteUrl: env.SITE_URL,
      book: await page,
    },
    { headers },
  );
}

export const clientLoader = ({ serverLoader }: Route.ClientLoaderArgs) =>
  orLost(serverLoader);

export const shouldRevalidate = ({
  currentUrl,
  nextUrl,
}: ShouldRevalidateFunctionArgs) => readsAgain(currentUrl, nextUrl);

/** An account's page: kept out of search, but crawlable so the noindex is read, as today's. */
export const meta: Route.MetaFunction = ({ loaderData }) => [
  { title: loaderData.title },
  { name: "robots", content: "noindex" },
];

export default function Wordbook({ loaderData }: Route.ComponentProps) {
  const page = useLastRead(loaderData);
  const Text = INTERFACE_TEXT[page.lang];

  return (
    <Text>
      <Screen {...page} />
    </Text>
  );
}

function Screen({
  shell,
  app,
  asked,
  visitor,
  siteUrl,
  book,
}: Frame & {
  siteUrl: string;
  book: WordbookData | "failed" | null;
}) {
  const t = useTranslations();

  return (
    <AccountScreen
      title={t("wordbook.title")}
      back={homeUrl(app)}
      pack={shell}
      visitor={visitor}
      app={app}
    >
      <main className={w.body}>
        <NoPlayer visitor={visitor} app={app} />
        {book === "failed" && <PageFailed />}
        {book && book !== "failed" && (
          <WordbookPage data={book} app={app} siteUrl={siteUrl} asked={asked} />
        )}
      </main>
    </AccountScreen>
  );
}
