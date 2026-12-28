import { GAME_NAME } from "@fluency-arcade/core/config/game";
import { courseLang } from "@fluency-arcade/core/i18n/courseLang";
import { MESSAGES } from "@fluency-arcade/core/i18n/messages";
import { getPackShell } from "@fluency-arcade/core/packs/index";
import { env } from "cloudflare:workers";
import { data, redirect } from "react-router";
import { useTranslations } from "use-intl";

import {
  GuestPrompt,
  MessagePanel,
} from "@fluency-arcade/web-ui/features/wordbook/Messages.tsx";

import {
  accountApi,
  orFailed,
  readPlayer,
} from "../features/account/accountApi";
import { AccountScreen } from "../features/account/AccountScreen";
import { courseOf } from "../features/account/course";
import { withCourse } from "../features/account/courseLink";
import { accountUrl, premiumUrl } from "../features/account/gameApp";
import { INTERFACE_TEXT } from "../features/account/InterfaceText";
import { PageFailed } from "../features/account/PageFailed";
import { ProgressPage } from "../features/progress/ProgressPage";
import { readProgressPage } from "../features/progress/progressReads";
import type { Route } from "./+types/progress";

import p from "@fluency-arcade/web-ui/features/progress-page/progress.module.css";

/** The page runs in the browser too (`root.tsx`). */
export const handle = { scripts: true };

/** The signed-in player's Progress page (`/wordbook/progress`), read from the API as them. */
export async function loader({ request }: Route.LoaderArgs) {
  const { packId, asked, setCookie } = courseOf(request);
  const headers = setCookie ? { "Set-Cookie": setCookie } : undefined;
  const app = { appUrl: env.PLAY_URL, packId };
  const read = accountApi(request, env.API_URL);
  const player = await orFailed(readPlayer(read));
  const page =
    player && player !== "failed"
      ? await readProgressPage(read, {
          packId,
          free: player.free,
          params: Object.fromEntries(new URL(request.url).searchParams),
        })
      : null;

  if (page === "premium") {
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- React Router's way to redirect from a loader.
    throw redirect(premiumUrl(app), { headers });
  }

  const lang = courseLang(packId);
  const { progressPage: text } = await MESSAGES[lang]();

  return data(
    {
      lang,
      title: `${text.pageTitle} · ${GAME_NAME}`,
      shell: getPackShell(packId),
      app,
      asked,
      visitor: player && player !== "failed" ? { name: player.name } : player,
      page,
    },
    { headers },
  );
}

/** An account's page: kept out of search, but crawlable so the noindex is read, as today's. */
export const meta: Route.MetaFunction = ({ loaderData }) => [
  { title: loaderData.title },
  { name: "robots", content: "noindex" },
];

export default function Progress({ loaderData }: Route.ComponentProps) {
  const Text = INTERFACE_TEXT[loaderData.lang];

  return (
    <Text>
      <Screen {...loaderData} />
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
}: Route.ComponentProps["loaderData"]) {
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
        {visitor === "failed" && <PageFailed />}
        {!visitor && (
          <MessagePanel>
            <GuestPrompt
              onSignIn={() => {
                window.location.assign(accountUrl(app, "signIn"));
              }}
            />
          </MessagePanel>
        )}
        {page && <ProgressPage data={page} lang={lang} app={app} />}
      </main>
    </AccountScreen>
  );
}
