import { GAME_NAME } from "@fluency-arcade/core/config/game";
import { PROVIDERS } from "@fluency-arcade/core/features/account/providers";
import { env } from "cloudflare:workers";
import { data, redirect, useNavigate, useRevalidator } from "react-router";
import { useTranslations } from "use-intl";

import { AccountSettings } from "@fluency-arcade/web-ui/features/account/AccountSettings.tsx";

import { orFailed } from "../features/account/accountApi";
import { changeUsername, unlink } from "../features/account/accountChanges";
import { readAccount } from "../features/account/accountRead";
import { AccountScreen } from "../features/account/AccountScreen";
import { withCourse } from "../features/account/courseLink";
import { landingPath } from "../features/account/landing";
import { PageError } from "../features/account/PageError";
import { PageFailed } from "../features/account/PageFailed";
import { useFrame } from "../features/account/useFrame";
import { readVisit } from "../features/account/visit";
import type { Route } from "./+types/accountPage";

import p from "@fluency-arcade/web-ui/features/account/accountPage.module.css";

/** The page runs in the browser too (`root.tsx`). */
export const handle = { scripts: true };

/** The signed-in player's account page (`/account`). Only an account comes in; a visitor who isn't signed in goes to the landing page. */
export async function loader({ request }: Route.LoaderArgs) {
  const { read, asked, visitor, text, headers } = await readVisit(
    request,
    env.API_URL,
  );

  if (!visitor) {
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- React Router's way to redirect from a loader.
    throw redirect(landingPath(asked), { headers });
  }

  return data(
    {
      visitor,
      title: `${text.account.page.pageTitle} · ${GAME_NAME}`,
      account:
        visitor === "failed" ? visitor : await orFailed(readAccount(read)),
    },
    { headers },
  );
}

/** An account's page: kept out of search. A page that didn't load gives its own title (`PageError`). */
export const meta: Route.MetaFunction = ({ loaderData }) => [
  ...(loaderData ? [{ title: loaderData.title }] : []),
  { name: "robots", content: "noindex" },
];

export default function AccountPage({
  loaderData: { visitor, account },
}: Route.ComponentProps) {
  const t = useTranslations();
  const { asked, app } = useFrame();
  const navigate = useNavigate();
  const { revalidate } = useRevalidator();

  /**
   * Makes a change to the account shown, null once made, else why not. Then
   * reads the page again, also when the answer was lost, as it may have been
   * made. A refused one leaves the page as it is, so its line can be read: a
   * read could find another account and draw the page anew.
   */
  const change = async <T,>(answer: Promise<T | null>) => {
    let refusal: T | null = null;

    try {
      refusal = await answer;

      return refusal;
    } finally {
      if (!refusal) {
        await revalidate();
      }
    }
  };

  return (
    <AccountScreen
      title={t("account.page.title")}
      area="account"
      back={landingPath(asked)}
      visitor={visitor}
    >
      {account === "failed" ? (
        <main className={p.page}>
          <PageFailed />
        </main>
      ) : (
        <AccountSettings
          // Another account's open dialog isn't this one's.
          key={account.id}
          account={account}
          providers={PROVIDERS}
          page={`${app.siteUrl}${withCourse("/account", asked)}`}
          changeUsername={(username) =>
            change(changeUsername(account.id, username))
          }
          unlink={(method) => change(unlink(account.id, method))}
          onDeleted={async () => {
            await navigate(landingPath(asked), { replace: true });
          }}
        />
      )}
    </AccountScreen>
  );
}

export function ErrorBoundary() {
  const t = useTranslations();

  return (
    <PageError
      pageTitle={t("account.page.pageTitle")}
      title={t("account.page.title")}
      area="account"
      back={landingPath(useFrame().asked)}
      className={p.page}
    />
  );
}
