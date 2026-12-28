import type { PackMeta } from "@fluency-arcade/core/packs/types";
import { z } from "zod";

import { CHOSEN_LICENCES } from "./creditLists.ts";

/**
 * The Credits page's lists that are worked out rather than written down:
 * what is missing a credit, and a library's credit (`pnpm credits:libraries`
 * writes each website's list with it).
 */

/** What lacks a credit, one line each: a pack without `credits`. */
export function missingCredits(packs: readonly PackMeta[]): string[] {
  return packs.flatMap((p) =>
    p.credits?.length ? [] : [`${p.id} has no credits`],
  );
}

export interface LibraryCredit {
  /** The package name, e.g. "next". */
  name: string;
  licence: string;
  /** Its homepage, else its repository; null when it gives neither. */
  url: string | null;
}

const manifestSchema = z.looseObject({
  name: z.string(),
  license: z.string(),
  homepage: z.string().nullish(),
  repository: z
    .union([z.string(), z.looseObject({ url: z.string() })])
    .nullish(),
});

/** A library's credit from its own `package.json`. */
export function libraryCredit(manifest: unknown): LibraryCredit {
  const { name, license, homepage, repository } =
    manifestSchema.parse(manifest);
  const repo = typeof repository === "string" ? repository : repository?.url;

  return {
    name,
    licence: CHOSEN_LICENCES[name] ?? license,
    url: homepage || (repo ? repoUrl(repo) : null),
  };
}

/** The hosts of npm's repository shorthands ("github:a/b"); a bare "a/b" is GitHub. */
const SHORTHAND_HOSTS: Record<string, string> = {
  github: "github.com",
  gitlab: "gitlab.com",
  bitbucket: "bitbucket.org",
};

/** A repository field as a web address: "git+https://github.com/a/b.git", "github:a/b" or "a/b" → "https://github.com/a/b". */
function repoUrl(repo: string): string {
  const [, prefix = "github", path] =
    /^(?:(\w+):)?([\w.-]+\/[\w.-]+)$/.exec(repo) ?? [];
  const host = path && SHORTHAND_HOSTS[prefix];

  if (host) {
    return `https://${host}/${path}`;
  }

  return repo.replace(/^git\+/, "").replace(/\.git$/, "");
}
