"use server";

import { ARCADE_GAMES } from "@fluency-arcade/core/features/arcade/arcadeGames";
import { PACK_COOKIE } from "@fluency-arcade/core/features/language/packCookie";
import { gameHref } from "@fluency-arcade/core/game/gamePaths";
import { listPacks } from "@fluency-arcade/core/packs/index";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { hubPath } from "@fluency-arcade/web-ui/features/account/resetReturn.ts";

import { grammarEntry } from "./grammarEntry";

/** How long the choice is kept: a year, renewed each time the player picks a language. */
const YEAR_S = 365 * 24 * 60 * 60;

const packIdSchema = z
  .string()
  .refine((id) => listPacks().some((p) => p.id === id), "Unknown pack");

/**
 * Remembers the language pack the player picked in the `wd-pack` cookie
 * (ADR 0011). Setting it re-renders the page, now in that pack. The browser
 * never reads it, so it is HttpOnly.
 */
export async function choosePack(id: unknown): Promise<void> {
  (await cookies()).set(PACK_COOKIE, packIdSchema.parse(id), {
    maxAge: YEAR_S,
    path: "/",
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
}

/**
 * The language step's CONTINUE and a language page's PLAY: choose the pack
 * and open the hub, keeping a reset link's return from `search`, the
 * browser's query (only those parameters pass, `hubPath`).
 */
export async function enterHub(id: unknown, search?: unknown): Promise<never> {
  await choosePack(id);
  redirect(hubPath(search));
}

/**
 * A language game page's PLAY (#895): choose the pack and open the game at
 * its ready screen.
 */
export async function enterGame(id: unknown, game: unknown): Promise<never> {
  const arcadeGame = z.enum(ARCADE_GAMES).parse(game);

  await choosePack(id);
  redirect(gameHref(arcadeGame));
}

/**
 * A Learn page grammar point's press (#1031): choose the pack and open
 * Avalanche run's ready screen with only that point's gap
 * sentences (`grammarEntry` checks both ids).
 */
export async function enterGrammar(
  id: unknown,
  grammarId: unknown,
): Promise<never> {
  const entry = await grammarEntry(id, grammarId);

  await choosePack(entry.packId);
  redirect(entry.href);
}
