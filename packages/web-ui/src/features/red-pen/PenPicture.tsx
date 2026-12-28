import type { Round } from "@fluency-arcade/core/game/types";

import p from "./penPicture.module.css";

/** A Red pen sentence as small chalk tiles, for HOW TO PLAY and the Learn page: with `ringed`, its wrong tile in a red ring. */
export function PenPicture({
  round,
  ringed = false,
  className = "",
}: {
  round: Pick<Round, "pen" | "prompt">;
  ringed?: boolean;
  className?: string;
}) {
  const { pen, prompt } = round;

  return (
    <span
      className={`${p.boardColours} ${p.picture} ${className}`}
      lang={prompt.lang}
      dir={prompt.dir}
    >
      {/* Index keys: a sentence's tiles keep their order. */}
      {pen?.tiles.map((tile, i) => (
        <span
          key={i}
          className={`${p.pictureTile} ${ringed && pen.wrong?.index === i ? p.pictureRinged : ""}`}
        >
          {tile}
        </span>
      ))}
    </span>
  );
}
