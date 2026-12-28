import { getPackShell } from "@fluency-arcade/core/packs/index";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { siteCopy } from "@/config/site";
import { learnShellParams } from "@/features/learn/learnShellParams";
import { webLearnSite } from "@/features/learn/webLearnSite";
import { InterfaceText } from "@/i18n/InterfaceText";

import {
  learnGameAlternates,
  learnGameFor,
  learnGameParams,
  learnGamePath,
  pageSample,
} from "@fluency-arcade/web-ui/features/learn/learnGamePage.ts";
import { LearnGameScreen } from "@fluency-arcade/web-ui/features/learn/LearnGameScreen.tsx";
import { learnLang } from "@fluency-arcade/web-ui/features/learn/learnPage.ts";
import { learnGameMetadata } from "@fluency-arcade/web-ui/lib/seo.ts";

type Params = PageProps<"/[lang]/learn/[language]/[game]">["params"];

/** One static page per pack and game it deals, built at build time; any other pair is a 404 (`pageFor`). */
export async function generateStaticParams() {
  return learnShellParams(await learnGameParams());
}

/** The pack and game this page's slugs name; a 404 for a pair with no page. */
async function pageFor(params: Params) {
  const { language, game } = await params;
  const found = await learnGameFor(language, game);

  if (!found) {
    notFound();
  }

  return found;
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/learn/[language]/[game]">): Promise<Metadata> {
  const { pack, game } = await pageFor(params);
  const { meta } = pack;

  return learnGameMetadata(
    await siteCopy(learnLang(meta)),
    meta.target.name,
    game,
    {
      path: learnGamePath(meta, game),
      languages: await learnGameAlternates(meta, game),
    },
  );
}

/**
 * A language game page (`/learn/korean/dance-off`, #895), for search: one
 * ARCADE game in one language, built at build time from the pack; no
 * session. Read in a Suspense hole for a static shell, as `/learn/[language]`.
 */
export default function LearnGamePage({
  params,
}: PageProps<"/[lang]/learn/[language]/[game]">) {
  return (
    <Suspense>
      <LearnGame params={params} />
    </Suspense>
  );
}

async function LearnGame({ params }: { params: Params }) {
  const { pack, game } = await pageFor(params);
  const id = pack.meta.id;
  const lang = learnLang(pack.meta);

  return (
    <InterfaceText lang={lang}>
      <LearnGameScreen
        site={await webLearnSite(lang)}
        packId={id}
        pack={getPackShell(id)}
        game={game}
        sample={pageSample(pack, game)}
      />
    </InterfaceText>
  );
}
