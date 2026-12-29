import { randomInt } from "node:crypto";

import { PACK_COOKIE } from "@fluency-arcade/core/features/language/packCookie";
import { test as base } from "@playwright/test";

import { LEVEL_CHECK_COOKIE } from "../../src/features/level-check/levelCheckCookie";

/** The language pack the guest has picked: typed in Latin letters, so no keyboard tip. */
export const PACK = "es-en";

/** The voice Listening finds for PACK's language. */
const VOICE_LANG = "es-ES";

/**
 * Speech in the page, faked: one voice for the pack's language, so Listening
 * shows on every browser, and each word "said" at once and kept in
 * `window.e2eSpoken` (its rate in `window.e2eRates`, its language and voice
 * in `window.e2eVoices`), so a test knows the word and no sound plays.
 */
export function fakeSpeech(lang: string) {
  const spoken: string[] = [];
  const rates: number[] = [];
  const voices: { lang: string; voice: unknown }[] = [];

  class Utterance extends EventTarget {
    lang = "";
    voice: unknown = null;
    rate = 1;
    pitch = 1;
    volume = 1;

    constructor(readonly text: string) {
      super();
    }
  }

  const voice = {
    name: "E2E",
    lang,
    voiceURI: "e2e",
    localService: true,
    default: true,
  };
  const synth = Object.assign(new EventTarget(), {
    speaking: false,
    pending: false,
    paused: false,
    getVoices: () => [voice],
    speak(utterance: Utterance) {
      spoken.push(utterance.text);
      rates.push(utterance.rate);
      voices.push({ lang: utterance.lang, voice: utterance.voice });
      setTimeout(() => utterance.dispatchEvent(new Event("end")));
    },
    cancel() {},
    pause() {},
    resume() {},
  });

  Object.assign(window, {
    e2eSpoken: spoken,
    e2eRates: rates,
    e2eVoices: voices,
  });
  // Configurable, so a test's own voice can replace a whole file's.
  Object.defineProperty(window, "speechSynthesis", {
    value: synth,
    configurable: true,
  });
  Object.defineProperty(window, "SpeechSynthesisUtterance", {
    value: Utterance,
    configurable: true,
  });
}

/**
 * A guest who has already picked PACK (or `guestPack`, with a voice for
 * `voiceLang`), so `/` is the hub, with speech faked and Playwright's clock
 * installed: time runs as usual until a test fast forwards it to run a fuse
 * down. The browser has seen the level check, so a test that signs in gets the
 * hub at `/`; `seenLevelCheck: false` leaves the check to show. Each test has
 * its own address, as players do: Better Auth counts requests by IP (100
 * session reads or 3 sign-ins in a row), and the tests run on one machine.
 */
export const test = base.extend<{
  guest: undefined;
  guestPack: string;
  voiceLang: string;
  seenLevelCheck: boolean;
}>({
  guestPack: [PACK, { option: true }],
  voiceLang: [VOICE_LANG, { option: true }],
  seenLevelCheck: [true, { option: true }],
  // Named `provide`, not `use`: the React hooks lint would take it for React's `use`.
  extraHTTPHeaders: async ({ extraHTTPHeaders }, provide) => {
    await provide({
      ...extraHTTPHeaders,
      "x-forwarded-for": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`,
    });
  },
  guest: [
    async (
      { context, page, baseURL, guestPack, voiceLang, seenLevelCheck },
      use,
    ) => {
      await context.addCookies([
        { name: PACK_COOKIE, value: guestPack, url: baseURL },
        ...(seenLevelCheck
          ? [{ name: LEVEL_CHECK_COOKIE, value: "1", url: baseURL }]
          : []),
      ]);
      await context.addInitScript(fakeSpeech, voiceLang);
      await page.clock.install();
      await use(undefined);
    },
    { auto: true },
  ],
});
