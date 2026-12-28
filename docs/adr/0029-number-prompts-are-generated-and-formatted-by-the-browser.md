# Number prompts are generated and formatted by the browser, not pack content

Amended by ADR 0034: a pack with a number spelling module writes its prompts out in words (#878).

#772, 2026-12-14. **Numbers** trains hearing numbers in the pack's language: a time or a date is said, and the player types its digits. Writing number words for every pack (세 시 사십오 분, las tres y cuarenta y cinco) would be a set of spelling rules per language, the kind of language specifics ADR 0001 keeps out of code and that packs would have to carry by hand.

**The rules.** A **number prompt** is generated, not stored. `packages/core/src/game/minigames/numbers/numberPrompts.ts` draws one at random (a time, hour 0–23, a quarter hour before stage 3 and any minute from it; or a real day of this year), works out its answer digits (a time's hour on either clock), and deals rounds from it. It never touches `Intl`: core runs on Hermes, which lacks parts of it (the Wordbies crash). The app says each prompt with the platform's own `Intl.DateTimeFormat` in the pack's language (`numberSayer` in `packages/web-ui/src/game/minigames/numbers/sayNumber.ts`) and hands the words back to core, which builds the round. The device voice reads them, as in Listening.

**Sums and prices** (#775). A sum is digits and the pack's own words for plus and minus (`numbers: { plus, minus }` in `meta.json`, 더하기 and 빼기): two words of pack content, not spelling rules, so core says it with no `Intl`. A price is a whole amount the app formats with `Intl.NumberFormat` in the pack's `currency` (₩3,000); the amounts each currency asks are sized in core (`PRICE_AMOUNTS`). A pack without the words deals no sums, one without a currency no prices.

**Counts** (#776). A count is a pack word, a number in digits and its counter, placed by the pack (`counters: { said, items }` in `meta.json`: `said` is "{word} {count}" in Korean, "{word}{count}" in Japanese, "{count}{word}" in Chinese, and each item names a word and its counter). Core says it with no `Intl`; the digits are left to the device voice, which reads them in the counter's number system (사과 3개 as 세 개, 1人 as ひとり, 2个 as 两个), checked on the Mac voices. A pack without counters deals no counts.

**What it keeps.** A number prompt has no pack id, no tier and no history: Numbers has no prompt kinds (`MINIGAME_PROMPT_KINDS`), so `keepsHistory` is false and a Numbers duel sends nothing to the round log, the Wordbook or stats, and reads no due or missed items. Its best score is kept like any minigame's, under `numbers`. The Gauntlet, versus, Arena and the daily challenge never deal it (`dealsInRuns`). No schema change.

## Considered options

- **Number words in each pack's JSON.** Rejected (Matt): hand-written spelling rules per language, and only what we wrote would ever be asked.
- **Type the number as words, or pick the spoken form.** Rejected (Matt): hearing it and typing the digits tests understanding without testing spelling.
- **Format in core with `Intl`.** Rejected: Hermes lacks parts of `Intl`, so core stays free of it and each app formats.
- **Number prompts as pack items with ids, kept in word history.** Rejected for now: they are endless and generated, so a per-item history means nothing; a later PR can add stats per kind if wanted.
