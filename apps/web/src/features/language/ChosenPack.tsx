"use client";

import { shownPackId } from "@fluency-arcade/core/features/language/packCookie";
import { getPackShell } from "@fluency-arcade/core/packs/index";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { createContext, type ReactNode, use } from "react";

import { PackMigration } from "./PackMigration";

const ChosenPackContext = createContext<string | null>(null);

/**
 * The language pack the server read from the `wd-pack` cookie, for every
 * screen under it (ADR 0011). Null `packId` is a browser that hasn't picked
 * one: the screens show the default pack, and an older choice still in this
 * browser's storage is carried over to the cookie.
 */
export function ChosenPackProvider({
  packId,
  children,
}: {
  packId: string | null;
  children: ReactNode;
}) {
  return (
    <ChosenPackContext value={shownPackId(packId)}>
      {children}
      {packId == null && <PackMigration />}
    </ChosenPackContext>
  );
}

/** The chosen pack's id; null outside a `ChosenPackProvider`, in a page's fallback before the pack is read. */
export function useChosenPackId(): string | null {
  return use(ChosenPackContext);
}

/** The chosen pack's shell. Only under a `ChosenPackProvider`, inside a page's Suspense hole. */
export function useChosenPack(): PackShell {
  const id = use(ChosenPackContext);

  if (id == null) {
    throw new Error("useChosenPack needs a ChosenPackProvider");
  }

  return getPackShell(id);
}
