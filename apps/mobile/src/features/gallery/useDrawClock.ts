import { DRAW_MS } from "@fluency-arcade/core/features/gallery/pictureShapes";
import { useEffect, useState } from "react";

/** How often the pictures draw their next new pixels, as many as have come due. */
const TICK_MS = 50;

/** The one clock every picture's new pixels draw in by: ms since the gallery's frames came, up to `DRAW_MS`; at its end from the start when `still`. */
export function useDrawClock(still: boolean): number {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (still) {
      return;
    }

    const start = Date.now();
    const id = setInterval(() => {
      const now = Math.min(DRAW_MS, Date.now() - start);

      setElapsed(now);

      if (now === DRAW_MS) {
        clearInterval(id);
      }
    }, TICK_MS);

    return () => clearInterval(id);
  }, [still]);

  return still ? DRAW_MS : elapsed;
}
