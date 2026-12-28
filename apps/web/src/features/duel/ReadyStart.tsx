import { useTranslations } from "next-intl";
import {
  createContext,
  type ReactNode,
  use,
  useEffect,
  useEffectEvent,
  useRef,
} from "react";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import styles from "./game.module.css";

/**
 * True while START must wait: an account's game whose word mix draws on
 * the Wordbook, before the Wordbook is read (#1247). START shows
 * but can't be pressed, by click or by Enter.
 */
export const StartHeld = createContext(false);

/**
 * Puts focus on START: for a control in the ready screen's `settings` that
 * removes itself (the grammar point's ×, #1031), so focus isn't left on
 * the page.
 */
export const FocusStart = createContext<() => void>(() => undefined);

/** A control's key on a small ink tag at its top left, on a desktop only (#859, boards Rd65AU*). */
export function KeyTag({ name }: { name: string }) {
  return (
    <b className={styles.keyTag} aria-hidden="true">
      {name}
    </b>
  );
}

/**
 * An arcade game's ready screen (#859, boards Rd65AU*): START and its row in
 * one layer over the board, inset by the tallest HUD band and the tallest
 * answer area of the six games, so START sits in the same spot in each and
 * nothing in the scene moves it.
 */
export function ReadyLayer(props: {
  onStart: () => void;
  /** The game's row under START (`ReadyChips`). */
  settings: ReactNode;
}) {
  return (
    <div className={styles.readyLayer}>
      <ReadyStart hintClassName={styles.sceneHint} {...props} />
    </div>
  );
}

/**
 * The ready screen: one START button, pressed by click, Enter or Space,
 * over OR PRESS ENTER, or over an arcade game's `settings` (`ReadyChips`),
 * when START carries its ENTER key tag instead.
 */
export function ReadyStart({
  onStart,
  hintClassName = "",
  settings,
}: {
  onStart: () => void;
  /** The OR PRESS ENTER line's look over a game's own scene. */
  hintClassName?: string;
  settings?: ReactNode;
}) {
  const t = useTranslations();
  const held = use(StartHeld);

  const ref = useRef<HTMLButtonElement>(null);
  const startFromEffect = useEffectEvent(() => {
    if (!held) {
      onStart();
    }
  });

  // START takes focus as it shows, and again once it stops waiting.
  useEffect(() => {
    if (!held) {
      ref.current?.focus({ preventScroll: true });
    }
  }, [held]);

  useEffect(() => {
    // Enter also works when focus has wandered off the button.
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Enter" || e.repeat) {
        return;
      }

      if (
        e.target instanceof HTMLElement &&
        e.target.closest("button, input, a, textarea, select")
      ) {
        return;
      }

      e.preventDefault();
      startFromEffect();
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className={`${styles.ready} ${settings ? styles.readyChips : ""}`}>
      <Button
        ref={ref}
        variant="primary"
        className={`${styles.goldButton} ${styles.startButton}`}
        disabled={held}
        onClick={onStart}
        aria-keyshortcuts="Enter"
      >
        {settings && <KeyTag name={t("readyChips.enterKey")} />}
        {t("start")}
      </Button>
      {settings ? (
        <FocusStart value={() => ref.current?.focus({ preventScroll: true })}>
          {settings}
        </FocusStart>
      ) : (
        <span className={`${styles.readyHint} ${hintClassName}`}>
          {t("pressEnter")}
        </span>
      )}
    </div>
  );
}
