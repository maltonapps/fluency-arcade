import {
  askedScript,
  FIRST_SCRIPT,
  FIRST_WHERE,
  SCRIPT_ANSWERS,
  type ScriptAnswer,
  WHERE_ANSWERS,
  type WhereAnswer,
} from "@fluency-arcade/core/features/level-check/levelCheck";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { getTranslations } from "next-intl/server";

import { packVars } from "@fluency-arcade/web-ui/components/packVars.ts";

import { Bar, Skeleton } from "../../components/Skeleton";
import { ScriptTileContent } from "./ScriptTileContent";

import n from "../../components/nav.module.css";
import styles from "../duel/game.module.css";
import l from "./level.module.css";

/** The WHERE ARE YOU? tiles, as the level check's first screen lists them. */
const TILES = Object.keys(WHERE_ANSWERS) as WhereAnswer[];

/** The CAN YOU READ …? tiles, as its step lists them. */
const SCRIPT_TILES = Object.keys(SCRIPT_ANSWERS) as ScriptAnswer[];

/**
 * `/level`'s fallback: the level check's bar and its first screen in their
 * real classes. Before the pack is known (`pack` null, the static shell) it
 * shows only what every pack's first step shares: the step text and heading
 * flat, and two flat tiles in a box as tall as WHERE ARE YOU?'s two rows,
 * which CAN YOU READ …? keeps too. Once the pack is known it shows that step,
 * CAN YOU READ …? with YES picked on a pack `askedScript` names (#790), else
 * WHERE ARE YOU? with A FEW BASICS. The step text stays flat either way: how
 * many steps there are waits on the pack's topics (#1339), which the shell
 * doesn't hold.
 */
export async function LevelSkeleton({ pack }: { pack: PackShell | null }) {
  const t = await getTranslations();

  return (
    <div
      className={`${styles.page} ${n.menuScale}`}
      style={pack ? packVars(pack) : undefined}
    >
      <div className={`${n.screen} ${l.frame}`}>
        <Skeleton status={t("levelCheck.loading")}>
          <header className={`${n.bar} ${l.bar}`}>
            <div className={n.barLead}>
              <span className={n.back} aria-hidden="true">
                &lt;<span className={n.backLabel}> {t("nav.back")}</span>
              </span>
            </div>
            <h1 className={`${n.areaTitle} ${l.strip}`}>
              {t("levelCheck.title")}
            </h1>
            <div className={n.barCorner}>
              <span className={l.stepText}>
                <Bar width={6} dim />
              </span>
            </div>
          </header>
          <main className={l.main}>
            <FirstStep pack={pack} />
            <span className={`${l.go} ${l.goSkeleton}`}>
              {t("levelCheck.continue")}
            </span>
          </main>
        </Skeleton>
      </div>
    </div>
  );
}

/** The first step's heading and tiles, or flat ones while `pack` is null. */
async function FirstStep({ pack }: { pack: PackShell | null }) {
  const t = await getTranslations();

  const script = pack && askedScript(pack);

  if (!pack) {
    return (
      <>
        <h2 className={l.heading}>
          <Bar width={24} dim />
        </h2>
        <div className={`${l.whereTiles} ${l.pairTiles}`}>
          <span className={l.whereTile} />
          <span className={l.whereTile} />
        </div>
      </>
    );
  }

  if (script) {
    return (
      <>
        <h2 className={l.heading}>
          {t(`levelCheck.script.${script}.heading`)}
        </h2>
        <div className={`${l.whereTiles} ${l.pairTiles}`}>
          {SCRIPT_TILES.map((a) => (
            <span
              key={a}
              className={l.whereTile}
              data-state={a === FIRST_SCRIPT ? "on" : "off"}
            >
              <ScriptTileContent answer={a} script={script} pack={pack} />
            </span>
          ))}
        </div>
      </>
    );
  }

  return (
    <>
      <h2 className={l.heading}>
        {t("levelCheck.whereHeading", {
          language: pack.meta.target.name.toUpperCase(),
        })}
      </h2>
      <WhereTiles />
    </>
  );
}

/** WHERE ARE YOU?'s tiles with their signal bars, A FEW BASICS picked. */
async function WhereTiles() {
  const t = await getTranslations();

  return (
    <div className={l.whereTiles}>
      {TILES.map((w, i) => (
        <span
          key={w}
          className={l.whereTile}
          data-state={w === FIRST_WHERE ? "on" : "off"}
        >
          <span className={l.bars}>
            {TILES.map((b, k) => (
              <span key={b} className={`${l.bar} ${k <= i ? l.barOn : ""}`} />
            ))}
          </span>
          <span className={l.whereName}>{t(`levelCheck.where.${w}.name`)}</span>
          <span className={l.whereLine}>{t(`levelCheck.where.${w}.line`)}</span>
        </span>
      ))}
    </div>
  );
}
