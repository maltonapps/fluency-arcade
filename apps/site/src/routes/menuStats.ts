import { env } from "cloudflare:workers";

import type { MenuStats } from "@fluency-arcade/web-ui/features/account/AccountMenu.tsx";

import { accountApi } from "../features/account/accountApi";
import { courseOf } from "../features/account/course";
import { readMenuStats } from "../features/account/menuStatsRead";
import type { Route } from "./+types/menuStats";

/** The account menu's figures (`/account/menu?course=`), read from the API as the visitor when the menu opens. */
export const loader = ({ request }: Route.LoaderArgs) =>
  readMenuStats(accountApi(request, env.API_URL), courseOf(request).packId);

/** Read when the menu opens and only then: a page read again after signing out has nobody's figures to ask for. */
export const shouldRevalidate = () => false;

/** With no connection the menu's rows lead where they do, without figures. */
export async function clientLoader({
  serverLoader,
}: Route.ClientLoaderArgs): Promise<MenuStats> {
  try {
    return await serverLoader();
  } catch (error) {
    console.error(error);

    return { missedCount: null, daily: null };
  }
}
