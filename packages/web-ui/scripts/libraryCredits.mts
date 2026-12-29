/**
 * Writes each website's library list (`src/features/legal/libraryCredits.json`)
 * from the `package.json` files of the apps it credits, so its Credits page
 * bundles the list instead of reading `node_modules` (#436). Run it after
 * changing `dependencies`; `pnpm test` fails until you do.
 *
 *   pnpm credits:libraries
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { z } from "zod";

import {
  type LibraryCredit,
  libraryCredit,
} from "../src/features/legal/credits.ts";

const REPO = join(import.meta.dirname, "../../..");

/** The apps and shared packages each website's Credits cover. */
export const LISTS = {
  "apps/web": ["apps/web", "packages/server", "packages/web-ui"],
  "apps/site": [
    "apps/site",
    // The web game app, which is also the phone app.
    "apps/mobile",
    "apps/api",
    "packages/core",
    "packages/server",
    "packages/web-ui",
  ],
} as const satisfies Record<string, readonly string[]>;

export const listFile = (site: string) =>
  join(REPO, site, "src/features/legal/libraryCredits.json");

const readJson = (file: string): unknown =>
  JSON.parse(readFileSync(file, "utf8"));

/** Every direct runtime library (`dependencies`, not dev tools or our own workspace packages) of these apps, once each, by name. */
export function libraryCredits(packages: readonly string[]): LibraryCredit[] {
  const manifests = new Map(
    packages.flatMap((path) => {
      const root = join(REPO, path);
      const { dependencies } = z
        .object({ dependencies: z.record(z.string(), z.string()) })
        .parse(readJson(join(root, "package.json")));

      return Object.entries(dependencies)
        .filter(([, version]) => !version.startsWith("workspace:"))
        .map(
          ([name]) =>
            [name, join(root, "node_modules", name, "package.json")] as const,
        );
    }),
  );

  return [...manifests.keys()]
    .sort()
    .map((name) => libraryCredit(readJson(manifests.get(name) ?? "")));
}

if (process.argv[1] === import.meta.filename) {
  for (const [site, packages] of Object.entries(LISTS)) {
    writeFileSync(
      listFile(site),
      `${JSON.stringify(libraryCredits(packages), null, 2)}\n`,
    );
  }
}
