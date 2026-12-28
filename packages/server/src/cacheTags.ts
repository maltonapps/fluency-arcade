/*
 * The tags on the pages' cached copies of an account's data that a duel can
 * change. `writeDuel` names the ones it did, and the server action expires
 * them.
 */

/** On every read of the word history: the Wordbook, Progress and study pages. */
export const WORDBOOK_TAG = "wordbook";

/** On an account's daily status; a daily run recorded updates it. */
export const DAILY_TAG = "daily";

/** On an account's story progress; a story game recorded updates it. */
export const STORY_TAG = "story";

/** On an account's training DONE; starting a training and finishing a set update it. */
export const TRAINING_TAG = "training";
