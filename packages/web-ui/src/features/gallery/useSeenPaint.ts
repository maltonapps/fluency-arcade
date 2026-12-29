import {
  parseSeen,
  seenKey,
  type SeenPaint,
} from "@fluency-arcade/core/features/gallery/seenPaint";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { storedSeen, writeSeen } from "./storedSeen.ts";

/** Nothing to listen for: the stored paint is read once a visit, and another tab's visit doesn't change this one. */
const never = () => () => undefined;

/**
 * What was stored when this visit opened; `draws` is false when it was first
 * read after hydration, as the server's HTML has every pixel painted by then.
 */
type Visit = { key: string; raw: string | null; draws: boolean };

/**
 * The paint the account saw at its last visit to the pack's gallery in this
 * browser (#1292), and this visit's (`now`, as `seenText` writes it) stored
 * in its place. What was stored when the visit opened is held while the page
 * is on show, so the pixels new since then keep their `+n` until it is left;
 * leaving forgets it, as Next keeps the page and its state for the next
 * visit. `seen` is empty on the server, on a first visit and where storage
 * is blocked; `draws` says whether the new pixels draw in or only count.
 */
export function useSeenPaint(
  userId: string,
  packId: string,
  now: string,
): { seen: SeenPaint; draws: boolean } {
  const key = seenKey(userId, packId);
  // Undefined on the server and while hydrating: not read yet, told apart from nothing stored (null).
  const stored = useSyncExternalStore(
    never,
    () => storedSeen(key),
    () => undefined,
  );
  const [visit, setVisit] = useState<Visit | "hydrating" | null>(null);

  if (stored === undefined) {
    if (visit !== "hydrating") {
      setVisit("hydrating");
    }
  } else if (visit === null || visit === "hydrating" || visit.key !== key) {
    setVisit({ key, raw: stored, draws: visit !== "hydrating" });
  }

  const open = visit !== null && visit !== "hydrating" && visit.key === key;
  const shown = useRef(false);

  // The page was left (Next hides it and keeps its state): the next visit
  // reads what this one stored. Strict Mode's rehearsed unmount shows the
  // page again in the same task, so only a page still hidden was left.
  useLayoutEffect(() => {
    shown.current = true;

    return () => {
      shown.current = false;
      queueMicrotask(() => {
        if (!shown.current) {
          setVisit(null);
        }
      });
    };
  }, []);

  // The same for a page the browser kept whole and shows again on Back.
  useEffect(() => {
    const shownAgain = ({ persisted }: PageTransitionEvent) => {
      if (persisted) {
        setVisit(null);
      }
    };

    window.addEventListener("pageshow", shownAgain);

    return () => window.removeEventListener("pageshow", shownAgain);
  }, []);

  useEffect(() => {
    // Only once the last visit's is held, so this visit's never replaces it unread.
    if (open) {
      writeSeen(key, now);
    }
  }, [open, key, now]);

  return open
    ? { seen: parseSeen(visit.raw), draws: visit.draws }
    : { seen: {}, draws: false };
}
