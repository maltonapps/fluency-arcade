import { afterConfirmLink } from "@fluency-arcade/core/features/account/emailPanel";
import { PROVIDERS } from "@fluency-arcade/core/features/account/providers";
import { createContext, type ReactNode, use, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";

import type { ResetReturn } from "@fluency-arcade/web-ui/features/account/resetReturn.ts";
import { SignInDialog } from "@fluency-arcade/web-ui/features/account/SignInDialog.tsx";
import { signInReturn } from "@fluency-arcade/web-ui/features/account/signInReturn.ts";
import { useInBrowser } from "@fluency-arcade/web-ui/lib/useInBrowser.ts";

import { landingPath } from "./landing";
import { siteReturns } from "./siteReturns";
import { useFrame } from "./useFrame";

const OpenSignIn = createContext<(() => void) | null>(null);

/** Opens the sign-in panel over the page. Only under a `SignIn`. */
export function useOpenSignIn() {
  const open = use(OpenSignIn);

  if (!open) {
    throw new Error("useOpenSignIn needs a SignIn around it");
  }

  return open;
}

/**
 * Signed in, the browser loads the page again, or `landing` in place of the
 * reset link's, so BACK doesn't open that again: the panel stays busy until
 * it leaves.
 */
const leaving = (landing: string | undefined) =>
  new Promise<void>((resolve) => {
    window.addEventListener("pagehide", () => resolve(), { once: true });

    if (landing) {
      window.location.replace(landing);
    }
  });

/**
 * The sign-in panel over a page: opened by SIGN IN, by the reset link's
 * address (`reset`), or because a provider, or a confirm link that ran out,
 * sent the visitor back with an `error`.
 */
export function SignIn({
  guest,
  reset,
  children,
}: {
  /** Nobody is signed in. */
  guest: boolean;
  reset: ResetReturn | null;
  children: ReactNode;
}) {
  const { asked } = useFrame();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const inBrowser = useInBrowser();
  const [pressed, setPressed] = useState(false);

  const error = guest && !reset ? params.get("error") : null;
  const deadLink = afterConfirmLink(error);
  // The return of the emailed link that opened the panel.
  const emailed = reset ?? (deadLink && { token: null, panel: deadLink });
  const landing = reset ? landingPath(asked) : undefined;

  const close = () => {
    setPressed(false);

    if (reset || error !== null) {
      void navigate(landing ?? signInReturn(new URL(window.location.href)), {
        replace: true,
        preventScrollReset: true,
      });
    }
  };

  return (
    <OpenSignIn value={() => setPressed(true)}>
      {children}
      {inBrowser && (pressed || emailed || error !== null) && (
        <SignInDialog
          site={{
            Link: "a",
            providers: PROVIDERS,
            returns: () => siteReturns(new URL(window.location.href), landing),
          }}
          reset={emailed}
          refused={error !== null && !deadLink}
          onClose={close}
          onEmailSignIn={() => leaving(landing)}
        />
      )}
    </OpenSignIn>
  );
}
