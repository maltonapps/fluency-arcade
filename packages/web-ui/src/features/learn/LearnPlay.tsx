import type { ArcadeGame } from "@fluency-arcade/core/features/arcade/arcadeGames";

import type { LearnSite } from "./learnSite.ts";

import l from "./learn.module.css";

/** A Learn page's PLAY: opens the app in its language, or on a language game page that `game`. */
export function LearnPlay({
  site,
  packId,
  game,
  size,
}: {
  site: LearnSite;
  packId: string;
  game?: ArcadeGame;
  size: "hero" | "closing";
}) {
  const { t, play } = site;
  const look = size === "hero" ? l.playHero : l.playClosing;

  return (
    <div className={l.playBox}>
      {play({
        packId,
        game,
        className: `${l.play} ${look}`,
        children: (
          <>
            <svg
              className={l.playIcon}
              viewBox="0 0 6 7"
              shapeRendering="crispEdges"
              aria-hidden="true"
            >
              <path
                fill="currentColor"
                d="M0 0h2v7h-2zM2 1h2v5h-2zM4 2h1v3h-1zM5 3h1v1h-1z"
              />
            </svg>
            {t("learn.play")}
          </>
        ),
      })}
    </div>
  );
}
