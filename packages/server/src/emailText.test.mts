/**
 * Unit tests for the emails' text, read from every interface language's own
 * messages.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { GAME_NAME } from "@fluency-arcade/core/config/game";
import { INTERFACE_LANG_CODES } from "@fluency-arcade/core/i18n/interfaceLangs";
import { MESSAGES } from "@fluency-arcade/core/i18n/messages";

import { EMAIL_KINDS, emailText } from "./emailText.ts";

const LINK =
  "https://example.org/api/auth/verify-email?token=a.b&callbackURL=/";

describe("emailText", () => {
  for (const lang of INTERFACE_LANG_CODES) {
    for (const kind of EMAIL_KINDS) {
      it(`writes the ${kind} email in ${lang} as its messages say`, async () => {
        const { subject, body } = (await MESSAGES[lang]()).emails[kind];

        assert.deepEqual(await emailText(lang, kind, LINK), {
          subject: subject.replaceAll("{game}", GAME_NAME),
          // ICU writes an apostrophe before a brace, or a doubled one, as one.
          text: body
            .replaceAll("''", "'")
            .replaceAll("{game}", GAME_NAME)
            .replaceAll("{link}", LINK),
        });
      });
    }
  }
});
