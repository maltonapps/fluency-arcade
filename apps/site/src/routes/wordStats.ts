import { env } from "cloudflare:workers";

import { accountApi } from "../features/account/accountApi";
import { courseOf } from "../features/account/course";
import { statsItemIn } from "../features/wordbook/wordbookPlaces";
import {
  readWordStats,
  type WordStats,
} from "../features/wordbook/wordbookReads";
import type { Route } from "./+types/wordStats";

/** An item's stats for its opened Wordbook row (`/wordbook/stats?item=&course=`), read from the API as the visitor. */
export const loader = ({ request }: Route.LoaderArgs) =>
  readWordStats(
    accountApi(request, env.API_URL),
    courseOf(request).packId,
    statsItemIn(new URL(request.url).searchParams),
  );

/** With no connection the row says its stats didn't load, and the page stays. */
export async function clientLoader({
  serverLoader,
}: Route.ClientLoaderArgs): Promise<WordStats> {
  try {
    return await serverLoader();
  } catch (error) {
    console.error(error);

    return "failed";
  }
}
