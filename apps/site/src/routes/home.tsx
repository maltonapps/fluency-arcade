import { GAME_NAME } from "@fluency-arcade/core/config/game";
import { env } from "cloudflare:workers";
import { data } from "react-router";
import { useTranslations } from "use-intl";

import { parseResetReturn } from "@fluency-arcade/web-ui/features/account/resetReturn.ts";

import { AccountScreen } from "../features/account/AccountScreen";
import { landingPath } from "../features/account/landing";
import { useFrame } from "../features/account/useFrame";
import { readVisit } from "../features/account/visit";
import type { Route } from "./+types/home";

/** The page runs in the browser too (`root.tsx`). */
export const handle = { scripts: true };

/**
 * The home page isn't built yet, so its address answers as an unknown one
 * does: a 404, shown by root.tsx. Only FORGOT PASSWORD?'s link
 * (`/?reset=1`, `RESET_PATH`) shows a page: the sign-in panel, where a new
 * password is chosen, or a new link asked for when this one ran out.
 */
export async function loader({ request }: Route.LoaderArgs) {
  const reset = parseResetReturn(new URL(request.url).search);

  if (!reset) {
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- React Router's way to answer a status from a loader.
    throw data(null, { status: 404 });
  }

  const { visitor, text, headers } = await readVisit(request, env.API_URL);

  return data(
    {
      reset,
      visitor,
      title: `${text.account.page.pageTitle} · ${GAME_NAME}`,
    },
    { headers },
  );
}

export const meta: Route.MetaFunction = ({ loaderData }) => [
  { title: loaderData.title },
  { name: "robots", content: "noindex" },
];

export default function Home({
  loaderData: { reset, visitor },
}: Route.ComponentProps) {
  const t = useTranslations();
  const { asked } = useFrame();

  return (
    <AccountScreen
      title={t("account.page.title")}
      area="account"
      back={landingPath(asked)}
      visitor={visitor}
      reset={reset}
    >
      <main />
    </AccountScreen>
  );
}
