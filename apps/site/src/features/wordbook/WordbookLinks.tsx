import { practiseLink } from "@fluency-arcade/core/features/wordbook/practise";
import type { ComponentProps } from "react";
import { Link, useLocation } from "react-router";

import { buttonClass } from "@fluency-arcade/web-ui/components/ui/Button.tsx";
import { playPressSound } from "@fluency-arcade/web-ui/features/sound/sound.ts";
import type { PractiseProps } from "@fluency-arcade/web-ui/features/wordbook/wordbookSite.ts";

import { practiseUrl } from "../account/gameApp";
import { useWordbookParts } from "./wordbookParts";

/** A link to another page, or with a `#` to a group of this one, on this list or the other kind's. */
export function PageLink({
  href,
  ...props
}: ComponentProps<"a"> & { href: string }) {
  const { search } = useLocation();

  if (!href.includes("#")) {
    return (
      <a {...props} href={href}>
        {props.children}
      </a>
    );
  }

  return (
    <Link
      {...props}
      to={href.startsWith("#") ? { search, hash: href } : href}
    />
  );
}

/** A link to another place in the Wordbook, in a button's look: the page stays where it is scrolled. */
export function PlaceLink({
  href,
  className,
  onClick,
  ...props
}: ComponentProps<"a"> & { href: string }) {
  const off =
    props["aria-disabled"] === true || props["aria-disabled"] === "true";

  return (
    <Link
      {...props}
      to={href}
      preventScrollReset
      className={buttonClass(className)}
      onClick={(e) => {
        if (off) {
          e.preventDefault();

          return;
        }

        onClick?.(e);
        playPressSound("click");
      }}
    />
  );
}

/** PRACTISE: opens the game app's study mode on the same words. */
export function PractiseLink({ pack, due, ...props }: PractiseProps) {
  const { app } = useWordbookParts();

  return (
    <a {...props} href={practiseUrl(app, practiseLink(pack, due))}>
      {props.children}
    </a>
  );
}
