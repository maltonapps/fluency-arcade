import { INTERFACE_LANG_CODES } from "@fluency-arcade/core/i18n/interfaceLangs";
import { coursesFor, getPackShell } from "@fluency-arcade/core/packs/index";
import type { ReactNode } from "react";

import { packVars } from "@fluency-arcade/web-ui/components/packVars.ts";

import { PackFlag } from "../../components/PackFlag";

import u from "@fluency-arcade/web-ui/components/ui/ui.module.css";

import n from "../../components/nav.module.css";

/** Up to this many packs the tiles show at full size; more get smaller tiles (boards LangPickC8*). */
export const TILES_FULL_SIZE = 4;

/** The longest course list any player language has, by pack id. */
const MOST = INTERFACE_LANG_CODES.map((l) =>
  coursesFor(l).map((p) => p.id),
).reduce((most, list) => (list.length > most.length ? list : most));

/**
 * The language step's tile area (#1059): as tall as the longest course
 * list's tiles at every width, whatever the player language, so the static
 * shell, which can't know it, holds the room the loaded step takes. That
 * list's own tiles, unseen, set its size; `children`, the player language's tiles, sit
 * centred in it (none in the shell).
 */
export function TileRoom({ children }: { children?: ReactNode }) {
  return (
    <div className={n.tileRoom}>
      <div
        aria-hidden
        className={`${u.toggleGroup} ${n.tiles} ${MOST.length > TILES_FULL_SIZE ? n.tilesMany : ""} ${n.tileSizer}`}
      >
        {MOST.map((id) => (
          <span key={id} className={`${u.toggleItem} ${n.tile}`}>
            <PackTile id={id} />
          </span>
        ))}
      </div>
      {children}
    </div>
  );
}

/**
 * One pack's tile (boards LangPickC*): its flag fills the top at 3:2, crisp on
 * the flag's grid, dimmed unless picked; under it a plate with the target
 * language's own name, in its own words and font, and its name in the
 * course's base language, the player language.
 */
export function PackTile({ id }: { id: string }) {
  const pack = getPackShell(id);
  const { target } = pack.meta;

  return (
    <>
      <span className={n.tileFlag}>
        <PackFlag pack={pack} />
      </span>
      <span className={n.tilePlate} style={packVars(pack)}>
        <span lang={target.code} dir={target.dir} className={n.tileNative}>
          {target.nativeName}
        </span>
        <span className={n.tileName}>{target.name.toUpperCase()}</span>
      </span>
    </>
  );
}
