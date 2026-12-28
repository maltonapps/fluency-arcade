# Offline play keeps the account's progress on the phone

Every word, sentence and story is inside the mobile app, but an account's own progress was only in memory, so after a full close with no connection the Wordbook, the Progress page, best scores, cleared scenes and **premium** itself were unknown. Premium players can now turn on **offline play** (#1472, Matt, 2026-12-28): the app opens without a connection and shows their progress as last saved.

**TanStack Query's own persistence.** The app already kept account reads in TanStack Query, so `PersistQueryClientProvider` saves and restores that, with no cache or sync code of our own. It is stored in `expo-sqlite/kv-store`, Expo's drop-in for AsyncStorage, as a big Wordbook can pass AsyncStorage's size limits on Android. The remembered settings, with who has the switch on, stay in AsyncStorage.

**What is saved.** `savedReads.ts` lists the reads, each with the check its server's answer goes through. A saved answer goes through it again on the way back, which makes its days dates and leaves out one an older app saved in another shape. There is no `buster`: the games kept to send later (#1477) will share the store, and a buster would throw them away. A best score, otherwise read once per run of the app, is read again after a restore. Saved answers never expire (`maxAge` and `gcTime` are `Infinity`). Progress shows as last saved; the phone doesn't work it out again.

**One account's own.** The reads' keys don't name the account, so the store does: one entry per account, restored only for the one signed in (the provider's `key`). When the session ends the app drops what it read, so the next account neither sees it nor saves it as its own. Turning the switch off, signing out and deleting the account remove the entry; signing out leaves the switch on, so signing in again saves afresh. Signing out removes it before asking the server, as Better Auth ends the session on the phone first. It removes without looking at the switch, which also clears a copy an interrupted save left, so a player who never turned it on gets an empty database file at their first sign-out.

**On means ready.** Turning it on reads everything first and writes it at once, and only then does the switch show on. TanStack Query's persister writes later and says nothing when a write fails, so that first write goes straight to the storage.

**A read with no connection is paused, not failed.** `onlineManager` listens to `expo-network`, for every player. A paused read stays pending with no failure, so nothing may wait for a failure alone: screens ask `unanswered`, games ask `awaitingRead`, and a read that something waits for with `await`, or that comes from the app itself, has `networkMode: "always"`.

**Rejected.** AsyncStorage for the reads: its size limits. A store of our own: TanStack Query has one. Offline play on the website: Matt chose the app only.
