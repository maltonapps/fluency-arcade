import { TOPICS } from "@fluency-arcade/core/packs/topics";

import type { Translator } from "../../i18n/translator.ts";
import { GalleryHead } from "./GalleryHead.tsx";
import { Picture } from "./Picture.tsx";

import u from "../../components/ui/ui.module.css";
import g from "./gallery.module.css";

/**
 * The gallery while it loads (#1292): its frames with blank canvases, and
 * flat blocks where each name, line and STUDY will be, built from the
 * loaded frame's own parts so nothing moves when the numbers arrive.
 * Before the pack is read it has a frame per topic, as every pack offers
 * them all today.
 */
export function GallerySkeleton({
  t,
  language = null,
  frames = TOPICS.length,
}: {
  t: Translator;
  /** The pack's target language; null before the pack is read. */
  language?: string | null;
  /** How many topics the pack offers. */
  frames?: number;
}) {
  return (
    <>
      <p className={u.srOnly} role="status">
        {t("gallery.loading")}
      </p>
      <div className={g.skeleton} inert>
        <GalleryHead language={language} done={null} />
        <ul className={g.frames}>
          {Array.from({ length: frames }, (_, i) => (
            <li key={i} className={g.frame}>
              <span className={g.wood}>
                <Picture cells={[]} />
              </span>
              <span className={`${g.name} ${g.block} ${g.nameBlock}`} />
              <span className={`${g.line} ${g.block} ${g.lineBlock}`}>
                &nbsp;
              </span>
              <span className={g.studyRow}>
                <span className={`${g.block} ${g.studyBlock}`} />
              </span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
