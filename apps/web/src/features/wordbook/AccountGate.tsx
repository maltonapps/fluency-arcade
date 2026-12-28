"use client";

import type { ReactNode } from "react";

import { GuestPrompt } from "@fluency-arcade/web-ui/features/wordbook/Messages.tsx";

import { useMenuScreen } from "../../components/MenuScreen";

import m from "@fluency-arcade/web-ui/features/wordbook/parts.module.css";

/** A Wordbook page that is an account's (the Progress page, a word stats page): a guest is asked to sign in, as on the Wordbook. */
export function AccountGate({ children }: { children: ReactNode }) {
  const { account, openSignIn } = useMenuScreen();

  return account.user ? (
    children
  ) : (
    <div className={m.panel}>
      <GuestPrompt onSignIn={openSignIn} />
    </div>
  );
}
