/**
 * The website's built pages against today's site: the same head tags, text
 * and pages, with no JavaScript. It reads both apps' builds, so it runs
 * after them, not with the unit tests:
 *
 *   export OPERATOR_NAME="Test Operator" OPERATOR_EMAIL=operator@test.invalid
 *   VERCEL_PROJECT_PRODUCTION_URL=www.fluencyarcade.com pnpm build
 *   pnpm --filter @fluency-arcade/site build
 *   pnpm --filter @fluency-arcade/site test:build
 */
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { before, describe, it } from "node:test";

import { PREMIUM_ON_SALE } from "@fluency-arcade/core/config/premium";
import { en } from "@fluency-arcade/core/i18n/en";
import {
  INTERFACE_LANG_CODES,
  interfaceLangInfo,
} from "@fluency-arcade/core/i18n/interfaceLangs";

import { learnGamePaths } from "@fluency-arcade/web-ui/features/learn/learnGamePage.ts";
import {
  type LearnCourse,
  learnCourses,
  learnLang,
  learnPath,
  learnPaths,
} from "@fluency-arcade/web-ui/features/learn/learnPage.ts";
import { FONT_CREDITS } from "@fluency-arcade/web-ui/features/legal/creditLists.ts";
import type { LibraryCredit } from "@fluency-arcade/web-ui/features/legal/credits.ts";

const SITE = join(import.meta.dirname, "../build/client");
/** Next.js's prerendered pages: a Learn page is served from the default language's shell. */
const TODAY = join(import.meta.dirname, "../../web/.next/server/app");

/** The website's own library list: today's site runs others, so the two lists differ. */
const libraries = JSON.parse(
  readFileSync(
    join(import.meta.dirname, "../src/features/legal/libraryCredits.json"),
    "utf8",
  ),
) as LibraryCredit[];

const legalPaths = ["/privacy", "/terms", "/credits"];
const paths = [...learnPaths(), ...(await learnGamePaths())];
/** A course's language page and its game pages. */
const pagesOf = (course: LearnCourse) =>
  paths.filter((path) => `${path}/`.startsWith(`${learnPath(course)}/`));
const newPage = (path: string) =>
  readFileSync(join(SITE, path, "index.html"), "utf8");
const todaysPage = (path: string) =>
  readFileSync(join(TODAY, "en", `${path}.html`), "utf8");

/** PLAY and a grammar point's button are links here; today's site has forms. */
const PLAY = "https://play.fluencyarcade.com/";

/** Tags whose content search engines and link previews read, not files' addresses. */
const COMPARED =
  /^(title|name="(description|robots|twitter:[^"]*)"|property="og:[^"]*"|rel="(canonical|alternate)")/;

/** The head tags the two sites must share, as written, in a fixed order. */
function headTags(html: string): string[] {
  const head = html.slice(0, html.indexOf("</head>"));

  return [...head.matchAll(/<(title>[^<]*|(?:meta|link) [^>]*)/g)]
    .map(([, tag]) => tag.replace(/^(meta|link) /, "").replace(/\/$/, ""))
    .filter((tag) => COMPARED.test(tag))
    .sort();
}

/** What a page says, to a reader and a screen reader, in order. */
const words = (html: string) =>
  html
    .slice(html.indexOf("<body"))
    .replace(/<script[^>]*>.*?<\/script>/gs, "")
    .replace(/<!--.*?-->/gs, "")
    .replace(/<[^>]*?aria-label="([^"]*)"[^>]*>/g, "\n[$1]\n")
    .replace(/<[^>]+>/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

/** Each value of an attribute in a page's body, in order. */
const values = (html: string, attribute: "href" | "lang") =>
  [
    ...html
      .slice(html.indexOf("<body"))
      // Today's page names its language on a box round the screen; the new one on `<html>`.
      .replace(/<div lang="[^"]*" dir="[^"]*" style="display:contents/, "<div")
      .matchAll(new RegExp(` ${attribute}="([^"]*)"`, "g")),
  ].map(([, value]) => value);

/** Links within the site, and to the pack's sources. */
const links = (html: string) =>
  values(html, "href").filter((href) => !href.startsWith(PLAY));

/** A page's `og:image`: the sharing image in the page's language. */
const shareImage = (html: string) =>
  /property="og:image" content="https:\/\/www\.fluencyarcade\.com([^"]*)"/.exec(
    html,
  )?.[1];

/** Today's head tags, with the image in the page's language where today's is always the English one. */
const todaysTags = (path: string, lang: string) =>
  headTags(todaysPage(path)).map((tag) =>
    tag.replace("/opengraph-image", `/share/${lang}.png`),
  );

/** A Credits page without its library list, and the list. */
function splitLibraries(html: string) {
  const start = html.indexOf(`<h2>${en.legal.creditsLibraries}</h2>`);
  const end = html.indexOf(`<h2>${en.legal.creditsFonts}</h2>`);

  assert.ok(start > 0 && end > start);

  return {
    rest: html.slice(0, start) + html.slice(end),
    listed: html.slice(start, end),
  };
}

/** Today's page as the live site says it: without its sound button, and without premium until it is on sale (a local build shows it). */
const todaysLegalWords = (html: string) =>
  words(html)
    .filter((line) => line !== `[${en.sound.buttonAria}]`)
    .map((line) =>
      PREMIUM_ON_SALE
        ? line
        : line.replace(/each daily training you start \([^)]*\); ?/, ""),
    )
    .filter(Boolean);

describe("the built legal pages", () => {
  it("has today's head tags", () => {
    for (const path of legalPaths) {
      const today = todaysTags(path, "en");

      assert.ok(today.length > 20, path);
      assert.deepEqual(headTags(newPage(path)), today, path);
    }
  });

  it("says what today's says, the Credits' libraries aside", () => {
    for (const path of ["/privacy", "/terms"]) {
      const today = todaysLegalWords(todaysPage(path));

      assert.ok(today.length > 30, path);
      assert.deepEqual(words(newPage(path)), today, path);
    }

    assert.deepEqual(
      words(splitLibraries(newPage("/credits")).rest),
      todaysLegalWords(splitLibraries(todaysPage("/credits")).rest),
    );
  });

  it("credits its own libraries, each with its address and licence, and every font", () => {
    const html = newPage("/credits");
    const said = words(html);

    assert.ok(libraries.length > 0);
    assert.deepEqual(
      [...splitLibraries(html).listed.matchAll(/<li>(.*?)<\/li>/g)].map(
        ([, credit]) => credit,
      ),
      libraries.map(({ name, url, licence }) =>
        url
          ? `<a href="${url}">${name}</a> (${licence})`
          : `${name} (${licence})`,
      ),
    );

    for (const { family } of FONT_CREDITS) {
      assert.ok(said.includes(family), family);
    }
  });

  it("links where today's do, the Credits' libraries aside", () => {
    for (const path of ["/privacy", "/terms"]) {
      assert.deepEqual(links(newPage(path)), links(todaysPage(path)), path);
    }

    assert.deepEqual(
      links(splitLibraries(newPage("/credits")).rest),
      links(splitLibraries(todaysPage("/credits")).rest),
    );
  });

  it("keeps the section the app stores link to", () => {
    assert.match(newPage("/privacy"), /<h2 id="deleting-your-data"/);
  });
});

describe("the sharing images", () => {
  it("has one for each interface language, the size the tags say", () => {
    for (const lang of INTERFACE_LANG_CODES) {
      const png = readFileSync(join(SITE, "share", `${lang}.png`));

      assert.deepEqual(
        [png.readUInt32BE(16), png.readUInt32BE(20)],
        [1200, 630],
      );
    }
  });

  it("is in each page's own language", () => {
    for (const course of learnCourses()) {
      for (const path of pagesOf(course)) {
        assert.equal(
          shareImage(newPage(path)),
          `/share/${learnLang(course)}.png`,
          path,
        );
      }
    }
  });
});

describe("the built Learn pages", () => {
  before(() => {
    assert.ok(existsSync(SITE), "Build the website first");
    assert.ok(existsSync(TODAY), "Build the web app first");
  });

  it("has today's head tags on every page", () => {
    for (const course of learnCourses()) {
      for (const path of pagesOf(course)) {
        const today = todaysTags(path, learnLang(course));

        assert.ok(today.length > 20, path);
        assert.deepEqual(headTags(newPage(path)), today, path);
      }
    }
  });

  it("says what today's says on every page", () => {
    for (const path of paths) {
      assert.deepEqual(words(newPage(path)), words(todaysPage(path)), path);
    }
  });

  it("names each page's language", () => {
    for (const course of learnCourses()) {
      const lang = learnLang(course);
      const { dir } = interfaceLangInfo(lang);

      for (const path of pagesOf(course)) {
        assert.ok(
          newPage(path).includes(`<html lang="${lang}" dir="${dir}"`),
          path,
        );
      }
    }
  });

  it("marks each text's language, and links, as today's does on every page", () => {
    for (const path of paths) {
      const [page, today] = [newPage(path), todaysPage(path)];

      assert.ok(values(today, "lang").length > 0, path);
      assert.deepEqual(values(page, "lang"), values(today, "lang"), path);
      assert.ok(links(today).length > 0, path);
      assert.deepEqual(links(page), links(today), path);
    }
  });

  it("names the page's own course and game in every PLAY link", () => {
    for (const course of learnCourses()) {
      for (const path of pagesOf(course)) {
        const plays = values(newPage(path), "href")
          .filter((href) => href.startsWith(PLAY))
          .map((href) => new URL(href.replaceAll("&amp;", "&")).searchParams);
        const game = path.slice(learnPath(course).length + 1);

        assert.ok(plays.length >= 2, path);

        for (const play of plays) {
          assert.equal(play.get("course"), course.id, path);
          assert.equal(
            play.get("game") ?? "",
            play.has("grammar") ? "avalanche-run" : game,
            path,
          );
        }
      }
    }
  });

  it("keeps fonts out of the CSS, so a page loads only the parts its text needs", () => {
    const css = readdirSync(join(SITE, "assets")).filter((file) =>
      file.endsWith(".css"),
    );

    assert.ok(css.length > 0);

    for (const file of css) {
      assert.doesNotMatch(
        readFileSync(join(SITE, "assets", file), "utf8"),
        /url\(["']?data:(font|application)/,
        file,
      );
    }
  });

  it("has every picture its CSS names", () => {
    const css = readdirSync(join(SITE, "assets"))
      .filter((file) => file.endsWith(".css"))
      .map((file) => readFileSync(join(SITE, "assets", file), "utf8"))
      .join("");
    const pictures = [...css.matchAll(/url\(["']?(\/[^)"']+)/g)].map(
      ([, path]) => path,
    );

    assert.ok(pictures.length > 0);

    for (const path of pictures) {
      assert.ok(existsSync(join(SITE, path)), path);
    }
  });

  it("sends no JavaScript", () => {
    for (const path of [...legalPaths, ...paths]) {
      // Its own files only: the Credits link to a library named sql.js.
      assert.doesNotMatch(newPage(path), /<script|"\/[^"]*\.js"/, path);
    }
  });

  it("lists in the sitemap today's pages it has, in the same order", () => {
    const locations = (xml: string) =>
      [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map(([, url]) => url);
    const today = locations(
      readFileSync(join(TODAY, "sitemap.xml.body"), "utf8"),
    ).filter((url) => !/\.com\/(arcade)?$/.test(url));

    assert.equal(today.length, legalPaths.length + paths.length);
    assert.deepEqual(
      locations(readFileSync(join(SITE, "sitemap.xml"), "utf8")),
      today,
    );
  });
});
