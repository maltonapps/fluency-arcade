import type { ReactNode } from "react";

import { SoundButton } from "../features/sound/SoundButton";

import n from "./nav.module.css";

/**
 * The bar on top of the hub and the area screens (board LayoutSet): the brand,
 * or BACK and an area's title strip, on the left, and the corner on the
 * right (round 54, option B): from tablet up the sound button and the
 * account (or SIGN IN) share one frame; on a phone the account's one button
 * opens a menu that holds SOUND.
 */
export function TopBar({
  lead,
  title,
  status,
  account,
}: {
  lead: ReactNode;
  /** An area screen's coloured title strip, beside `lead` at every width; with `titleOwnRow`, for a title too long for that, it drops under the bar on a phone. */
  title?: ReactNode;
  /** Shown just before the corner, such as a flashcard session's card count. */
  status?: ReactNode;
  /**
   * The `AccountCorner`. Undefined in a page's fallback, before the account
   * is read: the corner is then held empty, so the sound button and the
   * account appear together and nothing in the bar moves. Null on a page
   * that reads no account (a legal page): the sound button alone, at every
   * width.
   */
  account?: ReactNode;
}) {
  const joined = account !== null;

  return (
    <header className={n.bar}>
      <div className={n.barLead}>{lead}</div>
      {title}
      <div
        className={`${n.barCorner} ${account === undefined ? n.barCornerWaiting : ""}`}
      >
        {status}
        <div className={`${n.cornerFrame} ${joined ? n.cornerJoined : ""}`}>
          <SoundButton className={n.cornerSound} />
          {joined && <span className={n.cornerDivider} aria-hidden="true" />}
          {account}
        </div>
      </div>
    </header>
  );
}
