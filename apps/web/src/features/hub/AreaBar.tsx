import { graphemes } from "@fluency-arcade/core/lib/graphemes";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import type { Translator } from "@fluency-arcade/web-ui/i18n/translator.ts";

import { EscapeBack } from "../../components/EscapeBack";
import { TopBar } from "../../components/TopBar";
import { PremiumBackLink } from "../premium/PremiumBackLink";

import n from "../../components/nav.module.css";

/** A screen under the shared top bar: the ARCADE page, study mode and the word lessons' topics screen, story mode's scene list, the Wordbook with its Progress page and word stats pages, the gallery, the account page, the premium screen, daily training, or a legal page (Credits among them). */
export type BarScreen =
  | "arcade"
  | "study"
  | "lessons"
  | "story"
  | "wordbook"
  | "progress"
  | "wordStats"
  | "gallery"
  | "account"
  | "premium"
  | "training"
  | "privacy"
  | "terms"
  | "credits";

/**
 * The most letters a title has beside `<` and the corner on a 320px phone; a
 * longer one (a word's stats in some languages) keeps a full-width row under
 * the bar.
 */
const BAR_TITLE_MAX = 17;

/** Each screen's title and title strip colour. */
function screens(t: Translator) {
  return {
    arcade: { name: t("nav.arcade"), strip: n.areaArcade },
    study: {
      name: t("study.practise"),
      strip: `${n.areaStudy} ${n.titleOwnRowTablet}`,
    },
    lessons: { name: t("lessons.title"), strip: n.areaStudy },
    story: { name: t("story.title"), strip: n.areaStory },
    wordbook: { name: t("wordbook.title"), strip: n.areaStudy },
    progress: { name: t("progressPage.title"), strip: n.areaStudy },
    wordStats: { name: t("wordStats.title"), strip: n.areaStudy },
    gallery: { name: t("gallery.title"), strip: n.areaStudy },
    account: {
      name: t("account.page.title"),
      strip: n.areaLegal,
    },
    premium: { name: t("premium.title"), strip: n.areaPremium },
    training: { name: t("training.title"), strip: n.areaTraining },
    privacy: {
      name: t("legal.privacyTitle").toUpperCase(),
      strip: n.areaLegal,
    },
    terms: {
      name: t("legal.termsTitle").toUpperCase(),
      strip: n.areaLegal,
    },
    credits: {
      name: t("legal.creditsTitle").toUpperCase(),
      strip: n.areaLegal,
    },
  } as const satisfies Record<
    BarScreen,
    { name: string; strip: string | undefined }
  >;
}

/** Where BACK goes from a screen another screen opens; the hub for the rest. */
const PARENTS: Partial<Record<BarScreen, string>> = {
  study: "/wordbook",
  progress: "/wordbook",
  wordStats: "/wordbook",
  gallery: "/wordbook",
};

/**
 * An area screen's top bar (board LayoutSet): BACK (`<` alone on a phone),
 * the screen's title strip in its colour beside it, the sound button and
 * the account. BACK goes to the hub, or to the screen that opens this
 * one: the Wordbook for study mode, the gallery and its Progress page (#1416); a story mode `scene`'s page names its scene in the strip,
 * and it or study mode opened from a scene goes back where `scene` says (a
 * scene page's fallback, and the premium screen's, hold BACK inert, `back` null). Escape goes back too, unless a menu or dialog is open (it
 * closes that instead) or the player is typing.
 */
export async function AreaBar({
  screen,
  scene,
  back: backTo,
  status,
  account,
}: {
  screen: BarScreen;
  /** Opened from a story mode scene (#594): where BACK goes (null while a scene page's fallback waits), and on the scene's own pages its name, in story mode's strip. */
  scene?: { name?: string; back: string | null };
  /** Where BACK goes when it isn't the screen's own place: a word stats page's Wordbook list, or the page the premium screen was opened from; null while the premium screen's fallback can't tell yet. */
  back?: string | null;
  /** Shown just before the corner: study mode's Anki export. */
  status?: ReactNode;
  /** The `AccountCorner`; undefined in a page's fallback, before the account is read; null on a page that reads no account. */
  account?: ReactNode;
}) {
  const t = await getTranslations();
  const shown = screens(t)[screen];
  const { name, strip } = scene?.name ? { ...shown, name: scene.name } : shown;
  // A scene's name always has its own row, so its page's fallback, which doesn't know the name, matches.
  const ownRow =
    scene?.name !== undefined || graphemes(name).length > BAR_TITLE_MAX;
  const ownPlace = PARENTS[screen] ?? "/";
  const back = scene ? scene.back : backTo === undefined ? ownPlace : backTo;
  // Every screen's button reads BACK (#1347); a word stats page's says where to for screen readers.
  const backLabel = {
    text: t("nav.back"),
    aria: screen === "wordStats" ? t("wordStats.backAria") : t("nav.backAria"),
  };

  // The premium screen's own goes back to the page as it was left, Escape too.
  const BackLink = screen === "premium" ? PremiumBackLink : Link;

  return (
    <TopBar
      lead={
        back === null ? (
          <span className={n.back} aria-hidden="true">
            &lt;<span className={n.backLabel}> {backLabel.text}</span>
          </span>
        ) : (
          <>
            {screen !== "premium" && <EscapeBack href={back} />}
            <BackLink
              href={back}
              className={n.back}
              aria-label={backLabel.aria}
            >
              &lt;<span className={n.backLabel}> {backLabel.text}</span>
            </BackLink>
          </>
        )
      }
      title={
        <h1
          className={`${n.areaTitle} ${strip} ${ownRow ? n.titleOwnRow : ""}`}
        >
          {name}
        </h1>
      }
      status={status}
      account={account}
    />
  );
}
