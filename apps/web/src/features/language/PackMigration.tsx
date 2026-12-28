"use client";

import { knownPackId } from "@fluency-arcade/core/features/language/packCookie";
import { listPacks } from "@fluency-arcade/core/packs/index";
import { useEffect } from "react";

import { choosePack } from "@/features/language/server/packChoice";

/** Where the pack was kept before it moved to the `wd-pack` cookie (ADR 0011). */
const OLD_STORAGE_KEY = "word-duel:pack";

/**
 * A player who picked a language before it moved to a cookie keeps it: the
 * choice is copied from this browser's storage to the cookie once, and the
 * page re-renders in it, so nobody is asked to pick again.
 */
export function PackMigration() {
  useEffect(() => {
    void carryOver();
  }, []);

  return null;
}

async function carryOver() {
  try {
    const id = knownPackId(
      window.localStorage.getItem(OLD_STORAGE_KEY),
      listPacks().map((p) => p.id),
    );

    if (id == null) {
      return;
    }

    await choosePack(id);
    window.localStorage.removeItem(OLD_STORAGE_KEY);
  } catch {
    // Blocked storage or offline: the default pack shows, and the next page load tries again.
  }
}
