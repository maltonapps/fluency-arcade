import { getPackShell, loadPack } from "@fluency-arcade/core/packs/index";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { siteCopy } from "@/config/site";
import { learnShellParams } from "@/features/learn/learnShellParams";
import { webLearnSite } from "@/features/learn/webLearnSite";
import { InterfaceText } from "@/i18n/InterfaceText";

import { learnGames } from "@fluency-arcade/web-ui/features/learn/learnGamePage.ts";
import {
  learnAlternates,
  learnContent,
  learnCourses,
  learnLang,
  learnPath,
  learnSlug,
  packIdForSlug,
} from "@fluency-arcade/web-ui/features/learn/learnPage.ts";
import { LearnScreen } from "@fluency-arcade/web-ui/features/learn/LearnScreen.tsx";
import { learnMetadata } from "@fluency-arcade/web-ui/lib/seo.ts";

/** One static page per course, built at build time; any other slug is a 404 (`packFor`). */
export function generateStaticParams() {
  return learnShellParams(
    learnCourses().map((p) => ({ language: learnSlug(p) })),
  );
}

/** The pack this page's slug names; a 404 for none. */
async function packFor(
  params: PageProps<"/[lang]/learn/[language]">["params"],
) {
  const id = packIdForSlug((await params).language);

  if (!id) {
    notFound();
  }

  return id;
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/learn/[language]">): Promise<Metadata> {
  const { meta } = getPackShell(await packFor(params));

  return learnMetadata(await siteCopy(learnLang(meta)), meta.target.name, {
    path: learnPath(meta),
    languages: learnAlternates(meta),
  });
}

/**
 * A language's public page (`/learn/korean`), for search and ads: not linked
 * from inside the app, in the course's base language. Built at build time
 * from the pack; no session.
 */
export default function LearnPage({
  params,
}: PageProps<"/[lang]/learn/[language]">) {
  // The params are read in a Suspense hole, so the route keeps a static shell
  // to fall back on: without it, re-rendering the page after a sign-out
  // (`renderAccountAgain` revalidates every page) fails.
  return (
    <Suspense>
      <Learn params={params} />
    </Suspense>
  );
}

async function Learn({
  params,
}: Pick<PageProps<"/[lang]/learn/[language]">, "params">) {
  const id = await packFor(params);
  const pack = await loadPack(id);

  const lang = learnLang(pack.meta);

  return (
    <InterfaceText lang={lang}>
      <LearnScreen
        site={await webLearnSite(lang)}
        packId={id}
        pack={getPackShell(id)}
        content={learnContent(pack)}
        arcade={learnGames(pack)}
      />
    </InterfaceText>
  );
}
