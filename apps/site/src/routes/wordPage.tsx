import { GAME_NAME } from "@fluency-arcade/core/config/game";
import { readRange } from "@fluency-arcade/core/features/wordbook/speedParams";
import { findItem, loadPack } from "@fluency-arcade/core/packs/index";
import { env } from "cloudflare:workers";
import {
  data,
  isRouteErrorResponse,
  redirect,
  type ShouldRevalidateFunctionArgs,
  useRouteError,
  useSearchParams,
} from "react-router";
import { useTranslations } from "use-intl";

import { WordStatsCard } from "@fluency-arcade/web-ui/features/wordbook/WordStatsCard.tsx";
import {
  listBack,
  readList,
} from "@fluency-arcade/web-ui/features/wordbook/wordStatsPageUrl.ts";

import { MessagePage } from "../components/MessagePage";
import { AccountScreen } from "../features/account/AccountScreen";
import { withCourse } from "../features/account/courseLink";
import { premiumUrl } from "../features/account/gameApp";
import { NoPlayer } from "../features/account/NoPlayer";
import { PageError } from "../features/account/PageError";
import { PageFailed } from "../features/account/PageFailed";
import { SwitchLink } from "../features/account/SwitchLink";
import { useFrame } from "../features/account/useFrame";
import { readVisit } from "../features/account/visit";
import { readsAgain } from "../features/wordbook/wordbookPlaces";
import { readWordPage } from "../features/wordbook/wordPageRead";
import type { Route } from "./+types/wordPage";

import w from "@fluency-arcade/web-ui/features/wordbook/wordbook.module.css";

/** The page runs in the browser too (`root.tsx`). */
export const handle = { scripts: true };

/** Where BACK goes: the Wordbook list the address says the page was opened from, in the course it names. */
const backOf = (params: URLSearchParams, asked: string | null) =>
  withCourse(listBack(readList(Object.fromEntries(params))), asked);

/**
 * A word stats page (`/wordbook/words/:itemId`, #647), read from the API as
 * the signed-in player. It waits for the read, which says whether the page
 * exists (404), or is premium for them, as today: a free account's leads to
 * the premium screen, whose BACK goes to the list.
 */
export async function loader({ request, params }: Route.LoaderArgs) {
  const { packId, asked, page, visitor, text, headers } = await readVisit(
    request,
    env.API_URL,
    (read, pack) => readWordPage(read, pack, params.itemId),
  );
  const item = findItem(await loadPack(packId), params.itemId);
  const stats = await page;

  if (!item || stats === "unknown") {
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- React Router's way to answer 404 from a loader.
    throw data(null, { status: 404, headers });
  }

  if (stats === "locked") {
    const { origin, searchParams } = new URL(request.url);

    // eslint-disable-next-line @typescript-eslint/only-throw-error -- React Router's way to redirect from a loader.
    throw redirect(
      premiumUrl(
        { appUrl: env.PLAY_URL, siteUrl: origin, packId },
        backOf(searchParams, asked),
      ),
      { headers },
    );
  }

  return data(
    {
      visitor,
      title: `${text.wordStats.pageTitle} · ${GAME_NAME}`,
      item,
      stats,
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

export default function WordPage({
  loaderData: { visitor, item, stats },
}: Route.ComponentProps) {
  const t = useTranslations();
  const { shell, asked } = useFrame();
  const [params] = useSearchParams();
  const query = Object.fromEntries(params);

  return (
    <AccountScreen
      title={t("wordStats.title")}
      back={backOf(params, asked)}
      backAria={t("wordStats.backAria")}
      visitor={visitor}
    >
      <main className={w.body}>
        <NoPlayer visitor={visitor} />
        {stats === "failed" && <PageFailed />}
        {stats && stats !== "failed" && (
          <WordStatsCard
            site={{ t, SwitchLink }}
            pack={shell}
            item={item}
            stats={stats}
            range={readRange(query)}
            games={query.games}
            list={readList(query)}
          />
        )}
      </main>
    </AccountScreen>
  );
}

export function ErrorBoundary() {
  const t = useTranslations();
  const error = useRouteError();
  const { asked } = useFrame();
  const [params] = useSearchParams();

  return isRouteErrorResponse(error) && error.status === 404 ? (
    <MessagePage message="notFound" />
  ) : (
    <PageError
      pageTitle={t("wordStats.pageTitle")}
      title={t("wordStats.title")}
      back={backOf(params, asked)}
      className={w.body}
    />
  );
}
