import type { Page } from "@playwright/test";

/**
 * Puts a skeleton of the Progress page in the loaded page's place, from its
 * own source (`html`), so both can be measured in one column: the `page`'s,
 * drawn once the account is read, or the static `shell`'s before it, which
 * ends after the rings while premium is on sale (#1435).
 */
export async function showProgressSkeleton(
  page: Page,
  html: string,
  which: "page" | "shell" = "page",
) {
  await page.evaluate(
    ([source, from]) => {
      const doc = new DOMParser().parseFromString(source, "text/html");

      // React streams parts of a skeleton after it, each with a template where it goes.
      for (const gap of doc.querySelectorAll("template[id^='P:']")) {
        const part = doc.getElementById(gap.id.replace("P:", "S:"));

        gap.replaceWith(...(part?.childNodes ?? []));
      }

      const skeleton = [...doc.querySelectorAll("main")].at(
        from === "shell" ? 0 : -1,
      );

      if (!skeleton?.querySelector(":scope > [inert]")) {
        throw new Error(`The ${from}'s skeleton isn't in the source`);
      }

      document
        .querySelector("main")
        ?.replaceChildren(...document.importNode(skeleton, true).childNodes);
    },
    [html, which] as const,
  );
}
