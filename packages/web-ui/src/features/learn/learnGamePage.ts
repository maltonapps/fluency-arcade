import {
  LETTER_SOUP_ID,
  RED_PEN_ID,
  ROAD_SIGNS_ID,
  WORDBIES_ID,
} from "@fluency-arcade/core/config/game";
import { LETTER_SOUP } from "@fluency-arcade/core/config/letterSoup";
import {
  ARCADE_GAMES,
  type ArcadeGame,
  arcadeMinigamesDealt,
} from "@fluency-arcade/core/features/arcade/arcadeGames";
import { potWords } from "@fluency-arcade/core/features/letter-soup/soupWords";
import { samplePenRound } from "@fluency-arcade/core/features/red-pen/redPenRounds";
import { sampleSign } from "@fluency-arcade/core/features/road-signs/signRounds";
import { GAME_SLUGS } from "@fluency-arcade/core/game/gamePaths";
import { startNumberDraw } from "@fluency-arcade/core/game/minigames/numbers/numberPrompts";
import { buildRound } from "@fluency-arcade/core/game/minigames/word-strike/wordStrikeRounds";
import type {
  LangText,
  PenSentence,
  Round,
} from "@fluency-arcade/core/game/types";
import { withoutClarifier } from "@fluency-arcade/core/lib/matching";
import { seededRandom } from "@fluency-arcade/core/lib/random";
import { askableWords, loadPack } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";

import { numberSayer } from "../../game/minigames/numbers/sayNumber.ts";
import {
  type DifficultySample,
  learnAlternates,
  learnContent,
  type LearnCourse,
  learnCourses,
  learnPath,
  learnSlug,
  packIdForSlug,
} from "./learnPage.ts";

/**
 * The language game pages (`/learn/korean/dance-off`, #895): one public
 * page per ARCADE game a pack deals, at the language page's path and the
 * game's slug, so it matches the game's own `/arcade/<slug>`.
 */

/** The ARCADE games a pack has a page for, in the ARCADE page's order: Wordbies, every minigame it deals, Letter soup, Red pen and Road signs. */
export function learnGames(pack: LanguagePack): ArcadeGame[] {
  const dealt: readonly string[] = arcadeMinigamesDealt(pack);

  return ARCADE_GAMES.filter(
    (g) =>
      g === WORDBIES_ID ||
      g === LETTER_SOUP_ID ||
      g === RED_PEN_ID ||
      g === ROAD_SIGNS_ID ||
      dealt.includes(g),
  );
}

export const learnGamePath = (course: LearnCourse, game: ArcadeGame) =>
  `${learnPath(course)}/${GAME_SLUGS[game]}`;

/** Every language game page's slugs, pack by pack in registry order. */
export async function learnGameParams() {
  const packs = await Promise.all(learnCourses().map((p) => loadPack(p.id)));

  return packs.flatMap((pack) =>
    learnGames(pack).map((game) => ({
      language: learnSlug(pack.meta),
      game: GAME_SLUGS[game],
    })),
  );
}

/** Every language game page, for the sitemap. */
export const learnGamePaths = async () =>
  (await learnGameParams()).map((p) => `/learn/${p.language}/${p.game}`);

/** The game pages of the courses teaching this one's target language that deal `game`, by base language, as `learnAlternates`. */
export async function learnGameAlternates(
  course: LearnCourse,
  game: ArcadeGame,
) {
  const same = learnCourses().filter(
    (c) => c.target.code === course.target.code,
  );
  const dealing = await Promise.all(
    same.map(async (c) => learnGames(await loadPack(c.id)).includes(game)),
  );

  return learnAlternates(
    course,
    same.filter((_, i) => dealing[i]),
    (c) => learnGamePath(c, game),
  );
}

/** The pack and game a page's slugs name, or null for a pair with no page. */
export async function learnGameFor(
  languageSlug: string,
  gameSlug: string,
): Promise<{ pack: LanguagePack; game: ArcadeGame } | null> {
  const id = packIdForSlug(languageSlug);

  if (!id) {
    return null;
  }

  const pack = await loadPack(id);
  const game = learnGames(pack).find((g) => GAME_SLUGS[g] === gameSlug);

  return game ? { pack, game } : null;
}

const TICKET_SAMPLES = 6;

/**
 * The year Ticket office's samples are dated in: a fixed one, so the page
 * is the same on every build. Only the day and month are said.
 */
const SAMPLE_YEAR = 2026;

/** A prompt as the traveller says it, and the ticket's answer. */
export interface TicketSample {
  id: string;
  prompt: LangText;
  answer: string;
}

/**
 * Ticket office's samples: its first prompts from a fixed seed, as a game
 * deals them at NORMAL, so every build shows the same ones. Repeats are
 * skipped.
 */
export function ticketSamples(pack: LanguagePack): TicketSample[] {
  const draw = startNumberDraw(
    pack,
    numberSayer(pack.meta.target.code, SAMPLE_YEAR, pack.meta.currency),
    { year: SAMPLE_YEAR, random: seededRandom("learn") },
  );
  const samples = new Map<string, TicketSample>();

  while (samples.size < TICKET_SAMPLES) {
    const round = draw.next();

    samples.set(round.promptId, {
      id: round.promptId,
      prompt: round.prompt,
      answer: round.reveal.text,
    });
  }

  return [...samples.values()];
}

const SOUP_SAMPLES = 3;

/** A Letter soup clue: a word's meaning, and the word as the pot hides it found. */
export interface SoupSample {
  id: string;
  meaning: LangText;
  word: LangText;
}

/**
 * Letter soup's samples: the clues of the pack's first words EASY's pot can
 * hide, in pack order, so every build shows the same ones.
 */
export function soupSamples(pack: LanguagePack): SoupSample[] {
  return potWords(pack, askableWords(pack), LETTER_SOUP.pots.easy.side)
    .slice(0, SOUP_SAMPLES)
    .map(({ item }) => {
      const { prompt, reveal } = buildRound(
        pack,
        { direction: "toTarget", difficulty: "easy" },
        item,
      );

      return {
        id: item.id,
        meaning: prompt,
        word: { ...reveal, text: withoutClarifier(reveal.text) },
      };
    });
}

/** A Red pen sentence with its wrong word, and what the sentence means. */
export interface PenSample {
  /** The sentence as chalked, wrong word and all. */
  sentence: LangText;
  pen: PenSentence & { wrong: NonNullable<PenSentence["wrong"]> };
  meaning: LangText;
}

/** Red pen's sample: the pack's first sentence that fits the board, chalked wrong, so every build shows the same one. */
export function penSample(pack: LanguagePack): PenSample | null {
  const { prompt, pen, translation } = samplePenRound(pack, "normal");

  return pen?.wrong && translation
    ? {
        sentence: prompt,
        pen: { ...pen, wrong: pen.wrong },
        meaning: translation,
      }
    : null;
}

/** What a language game page shows of the pack, by how it is drawn. */
export type PageSample =
  | { kind: "tickets"; samples: TicketSample[] }
  | { kind: "soup"; samples: SoupSample[] }
  | { kind: "pen"; sample: PenSample }
  | { kind: "signs"; sample: Round }
  | { kind: "words"; difficulties: DifficultySample[] };

/** The page's real items: its game's own where it has any to show, else the pack's words by difficulty. */
export function pageSample(pack: LanguagePack, game: ArcadeGame): PageSample {
  const pen = game === RED_PEN_ID ? penSample(pack) : null;

  if (pen) {
    return { kind: "pen", sample: pen };
  }

  switch (game) {
    case "numbers":
      return { kind: "tickets", samples: ticketSamples(pack) };
    case LETTER_SOUP_ID:
      return { kind: "soup", samples: soupSamples(pack) };
    case ROAD_SIGNS_ID:
      return { kind: "signs", sample: sampleSign(pack) };
    default:
      return { kind: "words", difficulties: learnContent(pack).difficulties };
  }
}
