"use client";

import {
  CONFIRMED_PATH,
  RESET_PATH,
} from "@fluency-arcade/core/features/account/emailPanel";
import type { LanguagePack, PackShell } from "@fluency-arcade/core/packs/types";
import Link from "next/link";
import { createContext, type ReactNode, use, useState } from "react";

import { type Account, useAccount } from "@/features/account/useAccount";
import { usePackContent } from "@/features/language/usePackContent";

import { packVars } from "@fluency-arcade/web-ui/components/packVars.ts";
import { PortalRoot } from "@fluency-arcade/web-ui/components/ui/PortalRoot.tsx";
import type { SignInReturns } from "@fluency-arcade/web-ui/features/account/accountSite.ts";
import type { ResetReturn } from "@fluency-arcade/web-ui/features/account/resetReturn.ts";
import { SignInDialog } from "@fluency-arcade/web-ui/features/account/SignInDialog.tsx";
import { signInReturn } from "@fluency-arcade/web-ui/features/account/signInReturn.ts";

import {
  forgetResetReturn,
  useResetReturn,
} from "../features/account/useResetReturn";
import { useChosenPack } from "../features/language/ChosenPack";
import { useScreenAccount } from "./ScreenAccount";

import styles from "../features/duel/game.module.css";
import n from "./nav.module.css";

/** What the parts of a menu screen read from the screen around them. */
export interface MenuScreenValue {
  pack: PackShell;
  /** The pack with its words and gaps; null until they have loaded. */
  content: LanguagePack | null;
  account: Account;
  openSignIn: () => void;
}

const MenuScreenContext = createContext<
  | (MenuScreenValue & {
      signInOpen: boolean;
      closeSignIn: () => void;
      reset: ResetReturn | null;
    })
  | null
>(null);

/**
 * The chosen pack, its content once loaded, the account and SIGN IN, for
 * every client part of a menu screen (the hub, an area screen, the
 * Wordbook, an arcade game's screen). The screen's layout stays on the
 * server and passes its parts as `children`; each client part reads this
 * with `useMenuScreen`. `MenuSignIn` shows the sign-in dialog, which also
 * opens by itself from FORGOT PASSWORD?'s link.
 */
export function MenuScreenProvider({ children }: { children: ReactNode }) {
  const pack = useChosenPack();
  const content = usePackContent(pack.meta.id);
  const account = useAccount();
  const reset = useResetReturn();
  // Null until SIGN IN is opened or closed: open only when the page came from the reset link.
  const [signInOpen, setSignInOpen] = useState<boolean | null>(null);

  return (
    <MenuScreenContext
      value={{
        pack,
        content,
        account,
        openSignIn: () => setSignInOpen(true),
        signInOpen: signInOpen ?? reset != null,
        closeSignIn: () => {
          setSignInOpen(false);
          forgetResetReturn();
        },
        reset,
      }}
    >
      {children}
    </MenuScreenContext>
  );
}

/** The menu screen around this part. Only under a `MenuScreenProvider`. */
export function useMenuScreen(): MenuScreenValue {
  const value = use(MenuScreenContext);

  if (!value) {
    throw new Error("useMenuScreen needs a MenuScreenProvider");
  }

  return value;
}

/** A provider comes back to the page the player signed in from, query and all (a scene's deck); the emails' links lead to the hub. */
const returns = (): SignInReturns => ({
  provider: signInReturn(new URL(window.location.href)),
  confirmed: CONFIRMED_PATH,
  reset: RESET_PATH,
});

/** The sign-in dialog, while SIGN IN is open; inside the screen's `PortalRoot`, so it keeps the pack's fonts. */
export function MenuSignIn() {
  const value = use(MenuScreenContext);
  const { shownProviders } = useScreenAccount();

  if (!value?.signInOpen) {
    return null;
  }

  return (
    <SignInDialog
      site={{ Link, providers: shownProviders, returns }}
      reset={value.reset}
      onClose={value.closeSignIn}
      onEmailSignIn={value.account.renderAgain}
    />
  );
}

/**
 * A menu screen that plays no solo duel (the hub, the area screens, the
 * Wordbook): loads the chosen pack's content, and frames `children`, its
 * top bar and contents, rendered on the server.
 */
export function MenuScreen({
  frameClassName,
  children,
}: {
  /** A narrower page frame, such as the Wordbook's. */
  frameClassName?: string;
  children: ReactNode;
}) {
  return (
    <MenuScreenProvider>
      <MenuFrame frameClassName={frameClassName}>{children}</MenuFrame>
    </MenuScreenProvider>
  );
}

/** The menu screen's page, in its pack's fonts, with the sign-in dialog inside it. */
function MenuFrame({
  frameClassName,
  children,
}: {
  frameClassName?: string;
  children: ReactNode;
}) {
  const { pack } = useMenuScreen();

  return (
    <PortalRoot
      className={`${styles.page} ${n.menuScale}`}
      style={packVars(pack)}
    >
      <div className={`${n.screen} ${frameClassName ?? ""}`}>{children}</div>
      <MenuSignIn />
    </PortalRoot>
  );
}
