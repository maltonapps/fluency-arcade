import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { BookIcon } from "@fluency-arcade/web-ui/components/icons/BookIcon.tsx";

import { ArrowNav } from "../../components/ArrowNav";
import {
  type StoryHub,
  StoryHubCard,
  StoryHubCardWaiting,
} from "../story/StoryHubCard";
import { StoryIcon } from "../story/StoryIcons";
import { LessonSquaresIcon } from "../study/DeckIcons";
import { HubCard } from "./HubCard";
import { storyInEveryCourse } from "./server/data/hub";

import n from "../../components/nav.module.css";

/** The 8×8 pixel play arrow, as an SVG path on a 0 0 8 8 viewBox, at its left edge like the other cards' icons. */
const PLAY_PATH = "M0 0h1v8h-1zM1 1h1v6h-1zM2 2h1v4h-1zM3 3h1v2h-1z";

/**
 * The hub's cards (board LayoutCalmHub*): STORY first where the pack has
 * scenes (#594, St57AHub), then the play cards together, ARCADE and
 * `daily` (the daily challenge's card), then LESSONS and WORDBOOK as a pair
 * of half-size cards (#1416, round 79). Each card is an icon, a name and a chevron, with no line under the
 * name (Matt, #823). A page's fallback, with no pack or account yet, shows
 * the same cards, STORY waiting where every course of the shell's language
 * has scenes (#1134). The arrow keys move between the cards (`ArrowNav`).
 */
export async function HubCards({
  daily,
  training,
  hub,
}: {
  daily: ReactNode;
  /** Daily training's card, sharing DAILY's place (#1436); none while premium isn't on sale (ADR 0040). */
  training: ReactNode;
  /** Story mode (null for a pack without it); none in the fallback. */
  hub?: { story: StoryHub | null };
}) {
  const t = await getTranslations();
  const storyIcon = <StoryIcon className={n.cardIcon} />;
  const storyWaiting = !hub && (await storyInEveryCourse(await getLocale()));

  return (
    <ArrowNav className={n.hub} aria-label={t("nav.areasLabel")}>
      {hub?.story && <StoryHubCard story={hub.story} icon={storyIcon} />}
      {storyWaiting && <StoryHubCardWaiting icon={storyIcon} />}
      <HubCard
        href="/arcade"
        className={n.cardArcade}
        name={t("nav.arcade")}
        icon={
          <svg
            viewBox="0 0 8 8"
            className={n.cardIcon}
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            <path fill="currentColor" d={PLAY_PATH} />
          </svg>
        }
      />
      {training ? (
        <div className={n.cardPair}>
          {daily}
          {training}
        </div>
      ) : (
        daily
      )}
      <div className={n.cardPair}>
        <HubCard
          href="/study/lessons"
          className={n.cardStudy}
          name={t("lessons.title")}
          icon={<LessonSquaresIcon className={n.cardIcon} />}
        />
        <HubCard
          href="/wordbook"
          className={n.cardStudy}
          name={t("wordbook.title")}
          icon={<BookIcon className={n.cardIcon} />}
        />
      </div>
    </ArrowNav>
  );
}
