"use client";

import { practiseLink } from "@fluency-arcade/core/features/wordbook/practise";
import Link from "next/link";

import type { PractiseProps } from "@fluency-arcade/web-ui/features/wordbook/wordbookSite.ts";

import { studyBoth } from "../study/studyChoices";
import { studyDirection } from "../study/studyDirection";

/**
 * PRACTISE (round 79, option A): opens study mode's options board, on DUE
 * with anything due, else on NEW WORDS (`practiseLink`).
 */
export function PractiseLink({
  pack,
  due,
  className,
  children,
}: PractiseProps) {
  const { deck, handOff } = practiseLink(pack, due);

  return (
    <Link
      href={`/study/session?deck=${deck}`}
      onNavigate={() => {
        if (handOff) {
          if (handOff.direction) {
            studyDirection.set(handOff.direction);
          }

          studyBoth.set(handOff.both);
        }
      }}
      className={className}
    >
      {children}
    </Link>
  );
}
