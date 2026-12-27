# A daily training is dealt at START and kept as one row

Daily training (#1436, 2026-12-27) works out up to four sets from what the player gets wrong, the last of them new words when the others leave time. Every answer changes that history, so a mix worked out again after each set would change under the player: words just answered would leave it and others come in. The sets are therefore worked out once, at START, and kept.

**The table.** `training` holds one row per account, language pack and UTC day (the daily challenge's day): its sets in order, each with its reason, game, direction, item ids and expected time, and the words right once it is finished. The start screen before START writes nothing. It is deleted with the account.

**What it answers.** Whether today's is done (every set has its words right), what is left after leaving part way (the sets with none), and whether the account ever started one: the first is free, in any pack, and START uses it up.

**Finishing a set.** The drill that plays a set is recorded as any duel, naming the training's day and the set's place in it. The same transaction as its rounds writes the words right, worked out by the server from those rounds with the rule the client uses (`setResult`). A set keeps its first result, and a training started before midnight finishes under its own day.

**Rejected.** Keeping nothing and working the sets out from the round log: which words were asked for which reason isn't in it, and DONE would be a guess. A column on `duel`: a set not yet played has no duel to hold it. A streak: the daily challenge has the one streak (#1436).
