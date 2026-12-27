"use client";

import type { DueItem } from "@fluency-arcade/core/features/wordbook/dueToday";
import { practiseLink } from "@fluency-arcade/core/features/wordbook/practise";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { studyBoth } from "../study/studyChoices";
import { studyDirection } from "../study/studyDirection";
import { useBook } from "./useBook";

import b from "./boards.module.css";

/**
 * PRACTISE (round 79, option A): opens study mode's options board, on DUE
 * with anything due, else on NEW WORDS (`practiseLink`).
 */
function Practise({ due }: { due: readonly DueItem[] }) {
  const t = useTranslations();
  const { pack } = useBook();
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
      className={b.practise}
    >
      {t("wordbook.focus.practise")}
    </Link>
  );
}

/** PROGRESS's DUE tile: its count (`children`, a link to the DUE group while it has items) with PRACTISE beside it. */
export function DueCount({
  className,
  due,
  children,
}: {
  /** The tile's own classes, its label's colour among them. */
  className: string;
  /** Every DUE item, whatever the search and filters show. */
  due: readonly DueItem[];
  children: ReactNode;
}) {
  return (
    <div className={`${className} ${b.dueTile}`}>
      {children}
      <Practise due={due} />
    </div>
  );
}
