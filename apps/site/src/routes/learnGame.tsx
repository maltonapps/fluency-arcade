import { getPackShell } from "@fluency-arcade/core/packs/index";
import { data } from "react-router";

import {
  learnGameAlternates,
  learnGameFor,
  learnGamePath,
  pageSample,
} from "@fluency-arcade/web-ui/features/learn/learnGamePage.ts";
import { LearnGameScreen } from "@fluency-arcade/web-ui/features/learn/LearnGameScreen.tsx";
import { learnGameMetadata } from "@fluency-arcade/web-ui/lib/seo.ts";

import { pageData } from "../features/learn/pageData";
import { siteLearn } from "../features/learn/siteLearn";
import type { Route } from "./+types/learnGame";

/** A language game page (`/learn/korean/dance-off`, #895); a 404 for a pair of slugs with no page. */
export async function loader({ params }: Route.LoaderArgs) {
  const found = await learnGameFor(params.language, params.game);

  if (!found) {
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- React Router's way to answer a status from a loader.
    throw data(null, { status: 404 });
  }

  const { pack, game } = found;
  const { meta } = pack;
  const languages = await learnGameAlternates(meta, game);

  return {
    ...(await pageData(meta, (copy) =>
      learnGameMetadata(copy, meta.target.name, game, {
        path: learnGamePath(meta, game),
        languages,
      }),
    )),
    packId: meta.id,
    shell: getPackShell(meta.id),
    game,
    sample: pageSample(pack, game),
  };
}

export const meta: Route.MetaFunction = ({ loaderData }) => loaderData.head;

export default function LearnGamePage({ loaderData }: Route.ComponentProps) {
  const { packId, shell, game, sample } = loaderData;

  return (
    <LearnGameScreen
      site={siteLearn(loaderData)}
      packId={packId}
      pack={shell}
      game={game}
      sample={sample}
    />
  );
}
