import Link from "next/link";
import type { ReactNode } from "react";

import n from "../../components/nav.module.css";

/** What a card shows: its icon, its name and a chevron; no line under the name (Matt, #823). */
export interface CardFace {
  name: string;
  icon: ReactNode;
  /** In the chevron's place: TRAINING's padlock. */
  mark?: ReactNode;
}

/** The chevron at a card's end. */
export function CardChevron() {
  return (
    <svg
      viewBox="0 0 3 5"
      className={n.cardChevron}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M0 0h1v1h-1zM1 1h1v1h-1zM2 2h1v1h-1zM1 3h1v1h-1zM0 4h1v1h-1z"
      />
    </svg>
  );
}

/** A card's insides, the same whether the card is a link, locked or waiting. */
export function HubCardFace({ icon, name, mark = <CardChevron /> }: CardFace) {
  return (
    <>
      {icon}
      <span className={n.cardName}>{name}</span>
      {mark}
    </>
  );
}

/** One area's card: its face, all one link. */
export function HubCard({
  href,
  className,
  ...face
}: CardFace & {
  href: string;
  className: string;
}) {
  return (
    <Link href={href} className={`${n.card} ${className}`}>
      <HubCardFace {...face} />
    </Link>
  );
}

/**
 * A card a guest can't play (the daily challenge is for accounts): muted, its chevron hidden but kept so the card keeps its size,
 * and no link, press or hover; announced as a link that is unavailable.
 */
export function LockedHubCard({
  className,
  ...face
}: CardFace & { className: string }) {
  return (
    <div
      role="link"
      aria-disabled="true"
      className={`${n.card} ${className} ${n.cardIdle} ${n.cardLocked}`}
    >
      <HubCardFace {...face} />
    </div>
  );
}
