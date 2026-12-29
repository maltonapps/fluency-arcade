import { GAME_NAME } from "@fluency-arcade/core/config/game";
import { env } from "cloudflare:workers";
import { data, redirect } from "react-router";
import { useTranslations } from "use-intl";

import { progressHref } from "@fluency-arcade/web-ui/features/progress-page/progressUrl.ts";

import { AccountScreen } from "../features/account/AccountScreen";
import { withCourse } from "../features/account/courseLink";
import { premiumUrl } from "../features/account/gameApp";
import { NoPlayer } from "../features/account/NoPlayer";
import { PageError } from "../features/account/PageError";
import { useFrame } from "../features/account/useFrame";
import { readVisit } from "../features/account/visit";
import { ProgressPage } from "../features/progress/ProgressPage";
import { readProgressPage } from "../features/progress/progressReads";
import type { Route } from "./+types/progress";

import p from "@fluency-arcade/web-ui/features/progress-page/progress.module.css";

/** The page runs in the browser too (`root.tsx`). */
export const handle = { scripts: true };

/** The signed-in player's Progress page (`/wordbook/progress`), read from the API as them. */
export async function loader({ request }: Route.LoaderArgs) {
  const { packId, asked, read, player, visitor, text, headers } =
    await readVisit(request, env.API_URL);
  const page =
    player &&
    (await readProgressPage(read, {
      packId,
      free: player.free,
      params: Object.fromEntries(new URL(request.url).searchParams),
    }));

  if (page === "premium") {
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- React Router's way to redirect from a loader.
    throw redirect(
      premiumUrl(
        {
          appUrl: env.PLAY_URL,
          siteUrl: new URL(request.url).origin,
          packId,
        },
        // Not the part asked for, which leads to the premium screen again.
        withCourse(progressHref("4w"), asked),
      ),
      { headers },
    );
  }

  return data(
    {
      visitor,
      title: `${text.progressPage.pageTitle} · ${GAME_NAME}`,
      page,
    },
    { headers },
  );
}

/** An account's page: kept out of search, but crawlable so the noindex is read, as today's. A page that didn't load gives its own title (`PageError`). */
export const meta: Route.MetaFunction = ({ loaderData }) => [
  ...(loaderData ? [{ title: loaderData.title }] : []),
  { name: "robots", content: "noindex" },
];

export default function Progress({
  loaderData: { visitor, page },
}: Route.ComponentProps) {
  const t = useTranslations();
  const { lang, app, asked } = useFrame();

  return (
    <AccountScreen
      title={t("progressPage.title")}
      back={withCourse("/wordbook", asked)}
      visitor={visitor}
    >
      <main className={p.body}>
        <NoPlayer visitor={visitor} />
        {page && (
          <ProgressPage data={page} lang={lang} app={app} asked={asked} />
        )}
      </main>
    </AccountScreen>
  );
}

export function ErrorBoundary() {
  const t = useTranslations();

  return (
    <PageError
      pageTitle={t("progressPage.pageTitle")}
      title={t("progressPage.title")}
      back={withCourse("/wordbook", useFrame().asked)}
      className={p.body}
    />
  );
}
