"use client";

import { loadPack } from "@fluency-arcade/core/packs/index";
import { type ReactNode, use } from "react";

import { GuestPrompt } from "@fluency-arcade/web-ui/features/wordbook/Messages.tsx";

import { useMenuScreen } from "../../components/MenuScreen";
import { BookContext } from "./useBook";

import m from "@fluency-arcade/web-ui/features/wordbook/parts.module.css";

/**
 * The Wordbook (board Wb52List): an account's word history one item at a
 * time, grouped by label in one panel. For an account it
 * suspends until the pack's words have loaded (`WordbookScreen` shows the
 * skeleton meanwhile); a guest is asked to sign in at once.
 */
export function WordbookContents({ children }: { children: ReactNode }) {
  const { pack: shell, account, openSignIn } = useMenuScreen();
  const userId = account.user?.id ?? null;

  if (!userId) {
    return (
      <div className={m.panel}>
        <GuestPrompt onSignIn={openSignIn} />
      </div>
    );
  }

  // One promise per pack (`loadPack` shares it), so `use` waits once.
  const pack = use(loadPack(shell.meta.id));

  return (
    <BookContext key={`${userId}:${pack.meta.id}`} value={{ pack, userId }}>
      {children}
    </BookContext>
  );
}
