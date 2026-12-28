import { getTranslations } from "next-intl/server";

import { Skeleton } from "../../components/Skeleton";

import u from "@fluency-arcade/web-ui/components/ui/ui.module.css";

import n from "../../components/nav.module.css";
import styles from "../duel/game.module.css";
import l from "../level-check/level.module.css";
import s from "./script.module.css";

/**
 * `/read`'s fallback while the chosen pack's cookie is read, in the
 * lesson's real classes (the shared button classes, since `buttonClass`
 * sits in a client module). The static shell can't know the pack, and each
 * script's lesson differs (its LEARN … strip, its group count, a chart
 * strip one row longer on a phone for hiragana), so it draws only what
 * every lesson shares, as `LevelSkeleton` does before the pack: BACK and
 * SKIP, over an empty lesson (#1044).
 */
export async function ScriptLessonSkeleton() {
  const t = await getTranslations();

  return (
    <div className={`${styles.page} ${n.menuScale}`}>
      <div className={`${n.screen} ${l.frame}`}>
        <Skeleton status={t("nav.loading")}>
          <header className={`${n.bar} ${l.bar}`}>
            <div className={n.barLead}>
              <span className={n.back} aria-hidden="true">
                &lt;<span className={n.backLabel}> {t("nav.back")}</span>
              </span>
            </div>
            <div className={n.barCorner}>
              <span className={`${u.button} ${u.outlined} ${l.skip} ${s.link}`}>
                {t("script.skip")}
              </span>
            </div>
          </header>
          <main className={s.main} />
        </Skeleton>
      </div>
    </div>
  );
}
