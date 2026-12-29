import {
  type ProviderId,
  PROVIDERS,
} from "@fluency-arcade/core/features/account/providers";
import { useEffect, useState, useSyncExternalStore } from "react";

import { isSignedInAs } from "./accountCalls.ts";
import { authClient } from "./authClient.ts";

/** How a provider link went, read from the URL the link redirect returns to. */
export type LinkResult = {
  provider: ProviderId;
  error: "taken" | "failed" | null;
};

/** Query parameter the link redirect returns with; Better Auth adds `error` on failure. */
const LINK_PARAM = "link";

const isProvider = (id: string | null): id is ProviderId =>
  id != null && (PROVIDERS as readonly string[]).includes(id);

let linkReturn: LinkResult | null | undefined;

/**
 * The link result in the address bar, read once per page load. Null when
 * there is none.
 */
function readLinkResult(): LinkResult | null {
  if (typeof window === "undefined") {
    return null;
  }

  if (linkReturn !== undefined) {
    return linkReturn;
  }

  const params = new URLSearchParams(window.location.search);
  const provider = params.get(LINK_PARAM);
  const error = params.get("error");

  linkReturn = !isProvider(provider)
    ? null
    : {
        provider,
        error: !error
          ? null
          : error === "account_already_linked_to_different_user"
            ? "taken"
            : "failed",
      };

  return linkReturn;
}

/** The address bar doesn't change while a page is open. */
const noSubscribe = () => () => {};
const noLink = () => null;

/** Take the link result's parameters out of the address bar. */
function stripLinkParams() {
  const url = new URL(window.location.href);

  if (!url.searchParams.has(LINK_PARAM)) {
    return;
  }

  for (const key of [LINK_PARAM, "error", "error_description"]) {
    url.searchParams.delete(key);
  }

  window.history.replaceState(window.history.state, "", url);
}

/**
 * Linking another provider to the account `id`, from `page`, the
 * account page's address: the browser leaves for the provider and comes back
 * there, and `result` says how it went until the next link.
 */
export function useLink(id: string, page: string) {
  // The server has no address bar, so the line shows once hydrated.
  const returned = useSyncExternalStore(noSubscribe, readLinkResult, noLink);
  // Undefined until a link starts here: until then the result is the URL's.
  const [changed, setResult] = useState<LinkResult | null | undefined>(
    undefined,
  );

  useEffect(stripLinkParams, []);

  /** Redirects away on success; false when it couldn't. */
  const link = async (provider: ProviderId) => {
    setResult(null);
    const back = `${page}${page.includes("?") ? "&" : "?"}${LINK_PARAM}=${provider}`;

    try {
      // Never to another account than the one the player was shown.
      if (!(await isSignedInAs(id))) {
        setResult({ provider, error: "failed" });

        return false;
      }

      const { error } = await authClient.linkSocial({
        provider,
        callbackURL: back,
        errorCallbackURL: back,
      });

      if (error) {
        setResult({ provider, error: "failed" });
      }

      return !error;
    } catch {
      // Network failure: the same line as a refused link.
      setResult({ provider, error: "failed" });

      return false;
    }
  };

  return { result: changed === undefined ? returned : changed, link };
}
