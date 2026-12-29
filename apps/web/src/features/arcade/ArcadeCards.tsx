import {
  ARCADE_GAMES,
  arcadeBest,
  type ArcadeGame,
} from "@fluency-arcade/core/features/arcade/arcadeGames";
import { nameLetters } from "@fluency-arcade/core/features/arcade/nameLetters";
import { padScore } from "@fluency-arcade/core/game/duel";
import { modeName } from "@fluency-arcade/core/game/modeName";
import { getTranslations } from "next-intl/server";
import type { CSSProperties } from "react";

import { arcadeArt } from "@fluency-arcade/web-ui/features/arcade/arcadeArt.ts";

import { ArcadeCard } from "./ArcadeCard";
import { ArcadeNav } from "./ArcadeNav";

import a from "./arcade.module.css";

/**
 * The ARCADE page's list (#1328, round 76, D1): every game as an equal
 * tile, numbered 1 to 7, four across on a desktop, three on a portrait
 * tablet and two on a phone, a last row that isn't full centred, and under
 * them the keys that open one. `bests` is the account's best scores in the pack: null
 * for a guest and undefined in the page's fallback, which show no BEST.
 */
export async function ArcadeCards({
  bests,
}: {
  bests?: Readonly<Record<string, number>> | null;
}) {
  const t = await getTranslations();

  const name = (game: ArcadeGame) =>
    game === "wordbies" ? t("wordbies.title") : modeName(t, game);

  const best = (game: ArcadeGame) => {
    if (bests == null) {
      return <span className={a.best} />;
    }

    const score = arcadeBest(bests, game);
    const wpm = game === "typing-race";

    return (
      <span className={a.best}>
        <b>{wpm ? score : padScore(score)}</b>
        <small>{t(wpm ? "arcadePage.bestUnit" : "arcadePage.best")}</small>
      </span>
    );
  };

  return (
    <main className={a.page}>
      <ArcadeNav
        live={bests !== undefined}
        className={a.cards}
        aria-label={t("arcadePage.listLabel")}
      >
        {ARCADE_GAMES.map((game, i) => (
          <ArcadeCard
            key={game}
            game={game}
            head={
              <>
                <span className={a.key} aria-hidden="true">
                  {i + 1}
                </span>
                <span className={`${arcadeArt(game)} ${a.tileArt}`} />
                <span
                  className={a.name}
                  style={
                    { "--letters": nameLetters(name(game)) } as CSSProperties
                  }
                >
                  {name(game)}
                </span>
              </>
            }
            line={t(`arcadePage.lines.${game}`)}
            best={best(game)}
          />
        ))}
      </ArcadeNav>
      <p className={a.keys}>
        {t.rich("arcadePage.keys", {
          n: ARCADE_GAMES.length,
          k: (chunks) => <b>{chunks}</b>,
        })}
      </p>
    </main>
  );
}
