import { gameKey } from "@fluency-arcade/core/features/wordbook/speedLanes";
import { gameWayText } from "@fluency-arcade/core/features/wordbook/wayText";
import type { WordbookDetail } from "@fluency-arcade/core/features/wordbook/wordbook";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "use-intl";

import { LockIcon } from "../../components/icons/LockIcon.tsx";
import { LockedPart } from "../premium/LockedPart.tsx";
import type { WordbookSite } from "./wordbookSite.ts";

import l from "../premium/locked.module.css";
import c from "./wordCard.module.css";

/** BY GAME for a free account (round 80, page 2, option B): each game by name, a block where its chart goes and a lock where its typical speed does. */
export function LockedByGame({
  site,
  pack,
  games,
  from,
}: {
  site: WordbookSite;
  pack: LanguagePack;
  /** At least one game. */
  games: NonNullable<WordbookDetail["locked"]>["games"];
  /** The list the row is open on, where the premium screen's BACK goes. */
  from: string;
}) {
  const t = useTranslations();

  return (
    <section className={c.byGame}>
      <h3 className={c.byGameHead}>
        <span>{t("wordbook.card.byGame")}</span>
        <span className={c.span} />
        <span className={c.typicalHead} aria-hidden="true">
          {t("wordbook.card.typical")}
        </span>
      </h3>
      <ul className={c.games}>
        {games.map((g) => {
          const name = gameWayText(t, pack.meta, g);

          return (
            <li key={gameKey(g)}>
              <LockedPart
                site={{ t, ...site }}
                name={name}
                from={from}
                className={c.game}
              >
                <span className={`${c.way} ${c.lockedWay}`}>{name}</span>
                <span className={c.chart}>
                  <span className={l.ghost} style={{ width: "70%" }} />
                </span>
                <span className={c.typical}>
                  <LockIcon className={l.lock} />
                </span>
              </LockedPart>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
