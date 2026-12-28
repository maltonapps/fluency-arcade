import { GAME_NAME } from "@fluency-arcade/core/config/game";
import { env } from "cloudflare:workers";
import { data, redirect } from "react-router";
import { useTranslations } from "use-intl";

import { AccountScreen } from "../features/account/AccountScreen";
import { withCourse } from "../features/account/courseLink";
import { premiumUrl } from "../features/account/gameApp";
import { INTERFACE_TEXT } from "../features/account/InterfaceText";
import { orLost } from "../features/account/lostConnection";
import { NoPlayer } from "../features/account/NoPlayer";
import { useLastRead } from "../features/account/useLastRead";
import { type Frame, readVisit } from "../features/account/visit";
import { ProgressPage } from "../features/progress/ProgressPage";
import {
  type ProgressPageData,
  readProgressPage,
} from "../features/progress/progressReads";
import type { Route } from "./+types/progress";

import p from "@fluency-arcade/web-ui/features/progress-page/progress.module.css";

/** The page runs in the browser too (`root.tsx`). */
export const handle = { scripts: true };

/** The signed-in player's Progress page (`/wordbook/progress`), read from the API as them. */
export async function loader({ request }: Route.LoaderArgs) {
  const { packId, read, player, text, headers, frame } = await readVisit(
    request,
    env,
  );
  const page =
    player &&
    (await readProgressPage(read, {
      packId,
      free: player.free,
      params: Object.fromEntries(new URL(request.url).searchParams),
    }));

  if (page === "premium") {
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- React Router's way to redirect from a loader.
    throw redirect(premiumUrl(frame.app), { headers });
  }

  return data(
    {
      ...frame,
      title: `${text.progressPage.pageTitle} · ${GAME_NAME}`,
      page,
    },
    { headers },
  );
}

export const clientLoader = ({ serverLoader }: Route.ClientLoaderArgs) =>
  orLost(serverLoader);

/** An account's page: kept out of search, but crawlable so the noindex is read, as today's. */
export const meta: Route.MetaFunction = ({ loaderData }) => [
  { title: loaderData.title },
  { name: "robots", content: "noindex" },
];

export default function Progress({ loaderData }: Route.ComponentProps) {
  const last = useLastRead(loaderData);
  const Text = INTERFACE_TEXT[last.lang];

  return (
    <Text>
      <Screen {...last} />
    </Text>
  );
}

function Screen({
  lang,
  shell,
  app,
  asked,
  visitor,
  page,
}: Frame & { page: ProgressPageData | null }) {
  const t = useTranslations();

  return (
    <AccountScreen
      title={t("progressPage.title")}
      back={withCourse("/wordbook", asked)}
      pack={shell}
      visitor={visitor}
      app={app}
    >
      <main className={p.body}>
        <NoPlayer visitor={visitor} app={app} />
        {page && <ProgressPage data={page} lang={lang} app={app} />}
      </main>
    </AccountScreen>
  );
}
