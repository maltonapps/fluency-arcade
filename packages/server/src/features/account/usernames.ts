/** Usernames: the one an account is first given, and the rules for one a player picks. */
import { USERNAME } from "@fluency-arcade/core/config/game";
import { z } from "zod";

/** The rules a username can break, each one's error in the schema below. */
const RULE_PROBLEMS = [
  "short",
  "long",
  "characters",
  "spaces",
  "blocked",
] as const;

type RuleProblem = (typeof RULE_PROBLEMS)[number];

/**
 * Offensive words a username may not hold as a whole word, ignoring case:
 * words are split at spaces, `-`, `_` and between letters and digits, and
 * the name with its separators squashed out counts as one more. Whole words
 * only, so real names that contain one (Nazir, Ashith, Scunthorpe) pass.
 */
const BLOCKLIST = new Set([
  "fuck",
  "fucker",
  "fucking",
  "shit",
  "shithead",
  "cunt",
  "nigger",
  "nigga",
  "faggot",
  "whore",
  "slut",
  "bitch",
  "retard",
  "rapist",
  "nazi",
  "hitler",
  "wanker",
  "twat",
  "asshole",
  "dickhead",
  "pussy",
]);

function isBlocked(name: string): boolean {
  const lower = name.toLowerCase();
  const words = lower.split(/[\s_-]+|(?<=[a-z])(?=\d)|(?<=\d)(?=[a-z])/);

  return [...words, lower.replace(/[\s_-]/g, "")].some((word) =>
    BLOCKLIST.has(word),
  );
}

const usernameSchema = z
  .string({ error: "characters" })
  .min(USERNAME.min, { error: "short" })
  .max(USERNAME.max, { error: "long" })
  .regex(/^[A-Za-z0-9 _-]*$/, { error: "characters" })
  .refine((name) => name.trim() === name, { error: "spaces" })
  .refine((name) => !isBlocked(name), { error: "blocked" });

/** A username a player typed, checked against every rule but `taken`; the first rule it breaks wins. */
export function checkUsername(
  input: unknown,
): { ok: true; username: string } | { ok: false; problem: RuleProblem } {
  const parsed = usernameSchema.safeParse(input);

  if (parsed.success) {
    return { ok: true, username: parsed.data };
  }

  const message = parsed.error.issues[0]?.message;

  return {
    ok: false,
    problem: RULE_PROBLEMS.find((p) => p === message) ?? "characters",
  };
}

/** Every generated username fits within `USERNAME.max`: 12 + 4 digits, or 11 + 5. */
const BASE_MAX = 12;
/** Tries with 4 digits before moving to 5, and with 5 before giving up. */
const TRIES = 5;
const FALLBACK_BASE = "Player";
/** Latin letters that don't split into a letter and an accent. */
const LATIN_LETTERS: Record<string, string> = {
  ł: "l",
  ø: "o",
  æ: "ae",
  œ: "oe",
  ß: "ss",
  đ: "d",
  ð: "d",
  þ: "th",
  ı: "i",
};

/**
 * The name's first word in Latin letters and digits (accents stripped,
 * other scripts dropped), capitalised and cut to fit; Player if nothing is left.
 */
function usernameBase(name: string): string {
  const word = (name.trim().split(/\s+/)[0] ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/./gu, (c) => LATIN_LETTERS[c] ?? c)
    .replace(/[^a-z0-9]/g, "")
    .slice(0, BASE_MAX);

  return word && !isBlocked(word)
    ? word.charAt(0).toUpperCase() + word.slice(1)
    : FALLBACK_BASE;
}

/** `digits` random digits, zero-padded. */
function randomDigits(digits: number, random: () => number): string {
  return String(Math.floor(random() * 10 ** digits)).padStart(digits, "0");
}

/**
 * A username made from the account's name: its first word, then 4 random
 * digits (`Matt4821`). `claim` says whether a candidate is free, or takes it;
 * on a clash new digits are drawn, a few times with 4, then with 5.
 */
export async function generateUsername(
  name: string,
  claim: (candidate: string) => Promise<boolean>,
  random: () => number = Math.random,
): Promise<string> {
  const base = usernameBase(name);

  for (const digits of [4, 5]) {
    for (let i = 0; i < TRIES; i++) {
      const candidate =
        base.slice(0, BASE_MAX + 4 - digits) + randomDigits(digits, random);

      if (await claim(candidate)) {
        return candidate;
      }
    }
  }

  throw new Error(`No free username for ${base} after ${2 * TRIES} tries.`);
}
