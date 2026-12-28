import { getPackShell, loadPack } from "@fluency-arcade/core/packs/index";
import { data } from "react-router";

import { learnGames } from "@fluency-arcade/web-ui/features/learn/learnGamePage.ts";
import {
  learnAlternates,
  learnContent,
  learnPath,
  packIdForSlug,
} from "@fluency-arcade/web-ui/features/learn/learnPage.ts";
import { LearnScreen } from "@fluency-arcade/web-ui/features/learn/LearnScreen.tsx";
import { learnMetadata } from "@fluency-arcade/web-ui/lib/seo.ts";

import { pageData } from "../features/learn/pageData";
import { siteLearn } from "../features/learn/siteLearn";
import type { Route } from "./+types/learn";

/** A language's public page (`/learn/korean`), in its course's base language; a 404 for a slug that names none. */
export async function loader({ params }: Route.LoaderArgs) {
  const packId = packIdForSlug(params.language);

  if (!packId) {
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- React Router's way to answer a status from a loader.
    throw data(null, { status: 404 });
  }

  const shell = getPackShell(packId);
  const pack = await loadPack(packId);
  const { meta } = shell;

  return {
    ...(await pageData(meta, (copy) =>
      learnMetadata(copy, meta.target.name, {
        path: learnPath(meta),
        languages: learnAlternates(meta),
      }),
    )),
    packId,
    shell,
    content: learnContent(pack),
    arcade: learnGames(pack),
  };
}

export const meta: Route.MetaFunction = ({ loaderData }) => loaderData.head;

export default function LearnPage({ loaderData }: Route.ComponentProps) {
  const { packId, shell, content, arcade } = loaderData;

  return (
    <LearnScreen
      site={siteLearn(loaderData)}
      packId={packId}
      pack={shell}
      content={content}
      arcade={arcade}
    />
  );
}
