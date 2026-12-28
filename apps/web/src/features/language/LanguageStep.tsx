"use client";

import { getPackShell } from "@fluency-arcade/core/packs/index";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  type ReactNode,
  type RefObject,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useTransition,
} from "react";

import { enterHub } from "@/features/language/server/packChoice";

import { packVars } from "@fluency-arcade/web-ui/components/packVars.ts";
import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";
import { PortalRoot } from "@fluency-arcade/web-ui/components/ui/PortalRoot.tsx";
import { ToggleGroup } from "@fluency-arcade/web-ui/components/ui/ToggleGroup.tsx";
import { useArrowFocus } from "@fluency-arcade/web-ui/lib/useArrowFocus.ts";

import { useChosenPackId } from "./ChosenPack";
import { PackTile, TileRoom, TILES_FULL_SIZE } from "./TileRoom";

import n from "../../components/nav.module.css";
import styles from "../duel/game.module.css";

/**
 * The flag tiles' keys inside `mainRef`: the arrow keys move around the grid
 * in every direction (Radix's own ← → run along it in reading order; ↑ ↓ go by
 * position), and Enter on a tile is CONTINUE.
 */
function useTileKeys(mainRef: RefObject<HTMLElement | null>, go: () => void) {
  const tile = `.${n.tile}`;
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (
      e.key === "Enter" &&
      !e.repeat &&
      e.target instanceof Element &&
      e.target.closest(tile)
    ) {
      e.preventDefault();
      go();
    }
  });

  useArrowFocus(mainRef, tile);

  useEffect(() => {
    const listen = (e: KeyboardEvent) => onKey(e);

    document.addEventListener("keydown", listen);

    return () => document.removeEventListener("keydown", listen);
  }, []);
}

/**
 * The tile picked: the player's own pick while it is one of the courses (I
 * SPEAK may change them), else the chosen pack if it is one, else the first
 * (which follows a pack carried over from old storage after the first
 * render). None in the page's fallback, before the pack is read.
 */
function shownCourse(
  picked: string | null,
  chosen: string | null,
  courses: string[],
): string | null {
  if (chosen == null) {
    return null;
  }

  return (
    [picked, chosen].find((id) => id != null && courses.includes(id)) ??
    courses.at(0) ??
    null
  );
}

/**
 * The language step (boards LangPickC*, round 35): the first screen at `/`
 * until a language is chosen, and the only place to choose another one
 * (`/language`, from the hub's logo, with `< BACK` to the hub; board
 * LangPickCBack*). One flag tile per course for the player language (ADR
 * 0037), in its words; the chosen course picked at first if it is one of
 * them, else the first. CONTINUE remembers the picked pack in its cookie and
 * opens the hub. `playerLang` is I SPEAK, signed in only, in the corner
 * opposite BACK (#1219). The
 * Privacy, Terms and Credits links sit under CONTINUE: this is what `/`
 * renders for a first visit, so a signed-out visitor and Google's OAuth check
 * find them in its HTML. `brand` and `legalLinks` are the server's `Brand`
 * and `LegalLinks`. `shell` is the page's fallback, before the player
 * language is known: its words hold their place unseen, and it has no tiles.
 */
export function LanguageStep({
  withBack = false,
  shell = false,
  courses,
  brand,
  playerLang,
  legalLinks,
}: {
  withBack?: boolean;
  shell?: boolean;
  /** The courses for the player language, by pack id (`coursesFor`). */
  courses: string[];
  brand: ReactNode;
  playerLang?: ReactNode;
  legalLinks: ReactNode;
}) {
  const t = useTranslations();

  // Null in the page's fallback, before the pack is read: no tile is picked yet.
  const chosen = useChosenPackId();
  // Only the player's own pick is state.
  const [picked, setPicked] = useState<string | null>(null);
  const value = shownCourse(picked, chosen, courses);
  const [entering, startEntering] = useTransition();
  const mainRef = useRef<HTMLElement>(null);
  const router = useRouter();

  const go = () => {
    if (entering || value == null) {
      return;
    }

    // The pack already chosen: back to the hub the router keeps, with no
    // server call, since setting the cookie in an action would clear it (#471).
    // Only on `/language`: at `/` no pack is chosen yet, and the one picked at
    // first is only the default, so CONTINUE must set the cookie (#769).
    if (withBack && value === chosen) {
      router.push("/");

      return;
    }

    startEntering(async () => {
      // A reset link opened before a language was chosen opens the panel on the hub.
      await enterHub(value, window.location.search);
    });
  };

  useTileKeys(mainRef, go);

  return (
    <PortalRoot
      className={`${styles.page} ${n.menuScale} ${shell ? n.shellText : ""}`}
      style={chosen == null ? undefined : packVars(getPackShell(chosen))}
    >
      <main ref={mainRef} className={n.languageStep}>
        {withBack && (
          <Link
            href="/"
            className={`${n.back} ${n.languageBack}`}
            aria-label={t("nav.backAria")}
          >
            &lt;<span className={n.backLabel}> {t("nav.back")}</span>
          </Link>
        )}
        {playerLang}
        {brand}
        <h1 className={n.languageTitle}>{t("nav.languageHeading")}</h1>
        <TileRoom>
          {!shell && (
            <ToggleGroup
              label={t("nav.languagesLabel")}
              options={courses}
              value={value ?? ""}
              onValueChange={setPicked}
              className={`${n.tiles} ${courses.length > TILES_FULL_SIZE ? n.tilesMany : ""}`}
              optionClassName={() => n.tile}
              renderOption={(id) => <PackTile id={id} />}
            />
          )}
        </TileRoom>
        <Button
          variant="primary"
          size="menu"
          className={n.continue}
          aria-disabled={entering || value == null}
          onClick={go}
        >
          {t("nav.continue")}
        </Button>
        {legalLinks}
      </main>
    </PortalRoot>
  );
}
