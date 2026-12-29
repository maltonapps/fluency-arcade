# Fluency Arcade

Fluency Arcade (`GAME_NAME` in `packages/core/src/config/game.ts`; the repo and code keep the old name, Word Duel) is a pixel-art vocabulary game in which the player fights a rival by answering prompts in a language they are learning.

## The duel

**Duel**:
One game from START to game over, made of rounds.
A code word only: players never see it; the game's text says "game" (#913).
_Avoid_: Match, session

**Ready screen**:
The board before the first round: hearts and score are shown, the prompt is hidden, START sits with the game's **settings chips** under it (in an arcade game, in one spot a fifth of the way down the scene, the same in all five games, #859, and in the phone app's, #881), and the game's answer row shows greyed out and disabled (Avalanche run's text as grey word blocks), with no description. Shown when a game is opened from the ARCADE page, and again when BACK is pressed in a round or at game over, to change the settings (#1175); BACK on it leaves to ARCADE. Play again after game over skips it. A practice duel or the daily challenge shows START alone, and its BACK always leaves.
_Avoid_: Lobby, start screen

**Countdown**:
The 3, 2, 1, GO! after START and before the first round. It runs once per duel, not after a stage clear.

**Rival**:
The opponent whose hearts the player breaks: the CPU, whose hearts are drawn as stage progress rather than as hearts.
_Avoid_: Enemy, opponent, mascot

**Stik**:
The joystick character (a red ball head with a visor face on a teal base). In solo games Stik stands on the board's top edge beside the sound button: idling during a round, cheering when the rival's heart breaks and wincing when the player's does. At game over Stik leaves the ledge for the coach row. Elsewhere Stik is the stats coach, and appears only where it coaches (see Coach) and above the message on error pages. Never the rival.
_Avoid_: Mascot, avatar

**Coach**:
Stik's speech bubble holding one tip worked out from the player's stats (on the hub, for example "You've missed 이기다 4 times this week."; at game over and on the daily result, one tip about the game just played, such as "이기다 tripped you up again.") and at most one button into what the tip suggests. It loads like a chat message: dots, the bubble opens, the tip types in, then the button. A guest keeps no stats, so on the web's hub the coach has two lines for them (#1343): with no **word lesson** done in the chosen course on this browser, "Learn your first five words." and LESSONS, which opens the topics screen; after their first lesson, "Sign in and I'll keep your stats." and SIGN IN.
_Avoid_: Hint, advice, mascot message

**Heart**:
One unit of life in the player's heart row. A wrong answer or timeout breaks one; a right answer fills the stage progress instead.
_Avoid_: Life, HP

**Stage progress**:
How many right answers are left before the next stage, drawn in solo play as a thin bar of chunks under the header, one chunk per right answer still needed. The duel reducer still counts these as the rival's hearts (ADR 0005); players never see a rival.
_Avoid_: Level bar, XP

**Round**:
One prompt and its outcome.
_Avoid_: Question, turn

**Outcome**:
The result of a round, expressed as whose heart broke and why (correct, wrong or timeout).

**Fuse**:
The time limit on a round, shown as a shrinking bar. Each minigame has its own, fitted to how long its rounds take to answer (Sentence building's is the longest, Multiple choice's the shortest): a solo duel starts at its game's fuse and loses a second each stage down to the game's floor. The values are one table, `FUSE` in `packages/core/src/config/game.ts`. A code term only: interface text never says "fuse", it says time.
_Avoid_: Timer, countdown (the countdown is the 3, 2, 1 before the first round)

**Stage**:
A level of the duel. Filling the stage progress advances the stage and shortens the fuse.
_Avoid_: Level, wave (a wave is Wordbies')

**Combo**:
The number of right answers in a row; it multiplies points up to a cap.

**Difficulty**:
Easy, Normal or Hard, picked with a chip on an arcade game's ready screen. Each arcade game keeps its own, remembered in this browser (on the device in the phone app), starting from the shared difficulty the first time; the level check sets the shared one, which practice and study use (#823), so every game whose difficulty the player never changed starts on the level found, and a game they changed keeps its own (#1344; from #1247 until then the check pinned each such game to the difficulty it played at, and a device that finished a check then keeps those). TOO EASY? and TOUGH ONE? move the game's own. Outside the arcade it decides which tiers the duel draws items from: Easy tier 1, Normal tiers 1–2, Hard every tier. A gap sentence counts as the tier of the item it tests. Wordbies, Dance-off and Avalanche run deal their **word mix** at every difficulty instead (#1247), Avalanche run's from the difficulty's third of the pack's sentences by length (#1249), and there, Dance-off and Avalanche run it sets time too (#858): Easy gets 1.35× Normal's, Hard 0.75×, on the start, the per-stage step and the floor alike; other games' fuses don't change with it.
_Avoid_: Level (a stage is a level of the duel), mode

**Word mix**:
What a run of Wordbies, Dance-off or Avalanche run deals, the same at every difficulty but Avalanche run's sentence length (#1247, ADR 0033): up to 30 of the account's Wordbook items in `recallOrder` (items answered at least once outside Typing race, any tier, lowest recall chance first: DUE by recall chance, then the rest soonest due first), then 10 it never answered, lowest tier first from its **word level** up, wrapping round to the tiers below, shuffled within a tier. A short Wordbook side is not filled with more new items, so a new account's run is its 10 new words again and again; fewer than 10 new ones left, the Wordbook side fills the gap. Sentences (Avalanche run, Dance-off's SENTENCES) go by the item each tests, Avalanche run's from its difficulty's length group (#1249); a Learn page's grammar point still deals only its own. A Wordbies run keeps one mix for three waves, then draws the next without the words it has dealt, until none are left. A guest, who has no Wordbook, deals the pack's tier 1; START waits for the Wordbook, and a failed read deals as a guest's. A plain function in core (`arcadeWords`, `arcadeGaps`). It replaced WORDS FROM's five steps and TOPIC in these games (#771, #593, both gone since #1247).
_Avoid_: word source

**Word level**:
1, 2 or 3, a tier: where an account's new words in the **word mix** start (#1247). Remembered in this browser (on the device in the app), 1 until the level check sets it: no band passed gives 1, the first 2 (its words are known), the second or third 3. Not stored on the account, so a new device starts from the most common again, skipping those already answered.
_Avoid_: Level (the level check's result), difficulty

**Topic**:
A subject (a theme such as FOOD AND DRINK) a pack word or gap sentence can be tagged with, from one list every pack shares (`packages/core/src/packs/topics.ts`): FOOD AND DRINK, HOME, PEOPLE AND FAMILY, BODY AND HEALTH, TRAVEL AND TRANSPORT, AROUND TOWN, SCHOOL AND WORK, SHOPPING AND MONEY, NATURE AND WEATHER and FREE TIME. A word has one or two topics, or none if it fits none ("big", "to lose"); a gap sentence has them by what the whole sentence is about, not its tested item (#1004). A topic is offered once the pack has at least 20 askable words for it, or with SENTENCES 20 askable gap sentences (#593, #1004, ADR 0035). A grammar point (the object particle 을/를) is not a topic: it runs through every topic, so it is practised from its Learn page (#1099). The arcade games had a TOPIC setting until #1247, when their **word mix** took its place. Study mode's TOPIC row on the **options board** (#1245), on the web and in the app: ALL or one topic the pack offers with WORDS, narrowing the chosen DECK to the topic's words.
_Avoid_: Category, theme, subject

**Level check**:
A new account's first screen after the language step or signing in, at `/` in place of the hub (ADR 0032), on a pack with made-up words: on a pack not written in latin letters (Korean, Japanese, Chinese) first CAN YOU READ HANGUL? (HIRAGANA, CHINESE CHARACTERS; YES or NOT YET, which does what BRAND NEW does and then opens the pack's **script lesson** where it has one (Korean and Japanese so far), asked on every take and never stored), then WHERE ARE YOU? (four tiles; BRAND NEW sets Easy at once), then bands of words to tap as known, a five-word quick check of words tapped, and the result, which sets the shared difficulty (level 0 Easy, 1 Normal, 2 or 3 Hard), which study uses, and the **word level** (0 gives 1, 1 gives 2, 2 or 3 give 3), and says where new words start (#1247). The level is the highest band passed, one lower at two or more quick check misses. Shown once per browser (SKIP or the end sets the `wd-level-check` cookie) and only to an account with no game yet; FIND MY LEVEL in an arcade game's HOW TO PLAY retakes it at `/level`. The next five solo game overs after it may offer TOO EASY? or TOUGH ONE?, a move up or down a difficulty. On a pack with offered topics, TOPICS YOU KNOW? follows the result as the check's last step (#996): on the web and in the app the step text counts it from the first screen (STEP 1 OF 4, of 5 where the script is asked), the result keeps the step before it (the web's DONE shows only where no topics follow), and its button reads CONTINUE, START PLAYING being the last screen's (#1339). It has up to three topic tiles, a **topic band** of each picked, and a topic quick check; the real words tapped in passed topic bands, less the quick check's misses (none at two or more), are saved to the account as known, one flashcards duel rated EASY, so they are in the Wordbook. SKIP saves nothing.
_Avoid_: Placement test, onboarding quiz

**Script lesson**:
The screen at `/read` that teaches a pack's script before its games (#995; Hangul, hiragana (#1044) and Chinese (#1045)), opened by NOT YET on the level check, after it sets Easy, and by the first tile of the **word lessons**' topics screen (#1343). The whole chart sits as a strip above it (finished groups teal, this group's letters with a gold edge, later ones faint). The letters come in groups of five in chart order (8 for Hangul's 40; hiragana's 46 kana a group per row of the chart, the や and わ rows 3 each, 10 groups), each opening on MEET 5 LETTERS (the letters as tiles on one row with their romanisation, said in the pack's voice on tap: a Hangul consonant with ㅏ, a vowel after ㅇ, each kana as itself; romanised in Hepburn, so お and を are both o) and then an 8-round drill: one letter big, its sound picked from four (tap or keys 1 to 4), wrong ones from this and earlier groups. After the last group, HANGUL DONE (HIRAGANA DONE) offers AGAIN or PLAY. BACK, SKIP and PLAY go where the level check would have gone; opened from the topics screen, BACK and SKIP go back there, and the last button reads LESSONS and does too. Chinese (#1045) has no chart strip, since characters aren't a closed set: LEARN CHINESE opens on TONES (FOUR TONES as tiles with their pitch lines, mā má mǎ mà, said on tap; PRACTISE plays an 8-round tone drill, a syllable from the pack's tier-1 one-character words that a voice reads one way only (the `drill` list in `tones.json`) picked by its pitch line, skipped on a device with no Chinese voice), then the pack's 100 most frequent characters in its tier-1 and tier-2 words, 20 groups of 5, each tile with its pinyin and meaning, drilled by meaning (the pinyin shows once picked), and CHINESE DONE (4 TONES · 100 CHARACTERS over a row of the first eight). Nothing is saved: every visit starts at its first step. Its letters are the pack's optional `script.json`, and its tones an optional `tones.json`; `/read` on a pack without letters goes to `/`. The mobile app has it too, at its own `read` screen (#1046): the same Hangul, hiragana (#1052) and Chinese (#1053) lessons, answered by tapping (no number keys), and BACK, SKIP and PLAY go back to the hub, the ARCADE list or the topics screen (where PLAY reads LESSONS, #1342) under it.
_Avoid_: Alphabet course, script course

**Band**:
One screen of the level check's words: 10 words of one tier (band 1 is tier 1) and 5 made-up words, shuffled. Its score is real words tapped minus two for each made-up word tapped; 8 or more passes. After a pass the band above is checked, after a first fail the band below.
_Avoid_: Level, tier (a band is shown, a tier is set in the pack)
_Avoid_: Streak

**Topic band**:
A band of one topic picked on the level check's TOPICS YOU KNOW? (#996): 10 of the topic's words from the tiers the difficulty set draws (topped up from its higher tiers when they have fewer) and 5 made-up words, scored and passed as a band is. Its real words tapped, if it passes and the topic quick check doesn't drop them, are saved as known.

**Sound effects**:
The duel's short chiptune sounds (the countdown beeps, a right answer, a heart breaking, the last ticks of the fuse, a stage clear, a comeback, winning or losing), synthesised in code when they play (the mobile app plays files rendered from the same notes). On by default, switched by the sound button and remembered in this browser or on the device. No music. The shared controls' quieter UI sounds are a separate term.
_Avoid_: SFX, audio, music

**UI sounds**:
The click, toggle, open and close sounds of the shared controls: a button press or menu pick clicks, switching a toggle group or tab toggles, and a dialog opening or closing plays open or close. Shorter and quieter than every sound effect; switched by the sound button.
_Avoid_: SFX, button sounds

**Sound button**:
The speaker button that turns sound effects and UI sounds on or off: in the top bar's corner from tablet up, and at the end of every game bar, drawn there as a frameless lilac glyph. On a phone the top bar has none: the account menu's SOUND row switches the same setting.
_Avoid_: Mute button, volume

**Best score**:
The highest score reached, kept per language pack and per minigame. Only an account has one; a guest has no best score, even for the page.
_Avoid_: High score

## Arcade

**Arcade**:
The ARCADE page at `/arcade`, opened from the hub's ARCADE card, guests and accounts alike: one list of seven equal **arcade cards**, Wordbies, Avalanche run, Dance-off, Ticket office, Letter soup, Red pen and Road signs, numbered 1 to 7 (#1318), as tiles that all fit one screen (round 76, #1328): four across on a desktop and a tablet on its side, three on a portrait tablet and two on a phone, a last row that isn't full centred. 1–7 open a game, the arrow keys move between cards, into and out of the centred last row, and Enter opens one; BACK goes to the hub, as Escape does. Each game's settings are on its own ready screen, not here. It replaced Single player's doors page, its MINIGAMES door and the minigame screen at `/play` (#823); `/single-player` and `/play` with no or an unknown game lead here. Each game opens at `/arcade/<slug>`, its English name (`/arcade/dance-off`, #894); old `/wordbies` and `/play?game=<id>` links redirect there. The phone app's list has six games (Wordbies, Avalanche run, Dance-off, Ticket office, Red pen, #1453, and Road signs, #1452) as the same tiles, two across on a phone and three from 600dp (#1331).
_Avoid_: Single player, solo menu, minigames screen

**Arcade card**:
One game's tile on the ARCADE page (round 76, #1328): its whole picture over its name, then its difficulty and an account's BEST in the pack (for Avalanche run its words a minute, labelled with the unit alone: WPM), with the headphones of a game that needs a voice as a badge on its top right corner and, on a desktop and a tablet on its side, its number key on the top left. Its one line is read to screen readers only, and Wordbies' answer language is on its ready screen, not here. A name breaks only between words; a name whose longest word is too long for its tile (BUCHSTABENSUPPE on a narrow phone) shrinks to fit, alone, and never under 11px, where it is hyphenated instead. On a tile too narrow for the longest difficulty beside BEST (under 140px of room: a phone narrower than about 365px, or one held sideways) BEST sits on a line of its own under the difficulty, its number then its label. A guest's card keeps BEST's room empty, so nothing moves when bests load. On a device with no voice for the pack's language, Dance-off's and Ticket office's cards stay in place, dimmed, with no BEST, tell a screen reader why, and open nothing. The phone app's tile is the same, without the number key; its picture is drawn at the biggest size where every art pixel is a whole number of device pixels, in the middle of a dark screen, and BEST also goes under the difficulty when the phone's text is large (#1331).
_Avoid_: Door, minigame card

**Language game page**:
A public page for one arcade game in one language, `/learn/<language>/<game>` (`/learn/korean/dance-off`, #895), for search: the language page's look, with the game's name, what it is in that language, its arcade card's picture, sample items from the pack (Ticket office: a few of the prompts travellers ask; Letter soup: three clues its EASY pot hides; Red pen: one wrong sentence with its ring; Road signs: one sign and its four answers) and PLAY, which picks the language and opens the game's ready screen. One for each arcade game a pack deals, built at build time; its language page links to it.
_Avoid_: Landing page, game landing page

**Answer by**:
How an arcade game's rounds are answered: TYPE, PICK or BUILD. Wordbies' setting in the web's SETTINGS pop-up from #839 until its difficulty set it (#1252): now every web arcade game is answered by its difficulty (Wordbies picks at EASY and types at NORMAL and HARD; Dance-off and Ticket office, #1250, #1248) and Avalanche run is typed only, so no game has the setting or its stored key; the phone app's games are typed but for Wordbies and Dance-off, answered by their difficulty as on the web (#1253, #1251). PICK shows four answers on the answer row, picked by tap or keys 1 to 4: the right one and three wrong ones of the same kind from the pack and level (words, Dance-off's EASY meanings, or Ticket office's EASY time, date, sum, price or count drawn at the stage), never one the round also takes, as **close wrong options**; Wordbies' four are for the Wordbie closest to Stik. A wrong pick is a miss, as a wrong typed answer is; in Wordbies it shows struck while the row locks, breaks a heart and clears that Wordbie without a point, and the next closest gets a fresh four, and no Wordbie's tag shows letters or its answer (#977). BUILD, Dance-off's NORMAL and HARD, deals the sentence's shuffled **tiles**, placed by tap or their number keys, UNDO (or Backspace) taking the last back, and CHECK (or Enter) checks the order as Sentence building does. Rounds count in word history and best scores the same whichever way they are answered, but a right answer picked from four counts as FSRS's Hard, so the word comes back sooner than a typed one (#1246). An account's saved game keeps how it was answered (#1210): Wordbies' by its difficulty (PICK at EASY, TYPE at NORMAL and HARD; the phone app's typed before #1253), Dance-off's by its difficulty (PICK at EASY, BUILD at NORMAL and HARD, PICK for a pack without its sentences), TYPE for Word Strike, PICK for Multiple choice, BUILD for Sentence building, and none for the other games or games from before. Ticket office had one (and the phone app's, #1038) until its difficulty set how it is answered (#1248), and Dance-off until its did (#1250).
_Avoid_: Answer mode, input mode

**Answer in**:
Dance-off's setting for WORDS from #839 until its difficulty set how it is played (#1250): the target language or the base language. Its base-language words live on as EASY's: four meanings in the base language, any meaning of a word said the same right, matched as Word Strike matches meanings.

**Settings chips**:
The row under START on an arcade game's ready screen (round 65 option A, #859): the DIFFICULTY chip (key 1), which a tap steps from EASY to NORMAL to HARD and round, as wide as its widest value; in Wordbies the **language chip** (key 2); and ?, which opens HOW TO PLAY: the game's steps and rules, and FIND MY LEVEL for an account. Ticket office has the DIFFICULTY chip too (#867); every web game's difficulty sets how it is played (#1250, #1248, #1252), so no web game has SETTINGS. Nothing in the row changes size as a chip steps. On a desktop START and each chip carry their key on a small ink tag. The phone app has the same row (#881, #1253), without key tags, and no SETTINGS either.

**Language chip**:
Wordbies' chip beside the DIFFICULTY chip, on the web and the phone app (round 75 option C, #1252, #1253; key 2 on a desktop): the language answered in, by its name in capitals in the course's base language (KOREAN, ENGLISH), with the speech icon and two dots, as wide as the wider name. A tap steps it, setting Word Strike's direction, and the "Type it in Korean" line follows it. The ARCADE card's line reads the difficulty and it: NORMAL · KOREAN.
_Avoid_: Direction chip, answer-in chip

**SETTINGS pop-up**:
The phone app's dialog of an arcade game's settings other than its difficulty, opened from SETTINGS on its ready screen (#859, #881): one row per setting, each with every value in place and the chosen one gold; Wordbies has direction. A value that doesn't apply stays in place, greyed, so the pop-up keeps its height. Settings apply as they're chosen. The web had one until every arcade game there was played by its difficulty (#1252), and the phone app until its Wordbies was (#1253); neither has one now.
_Avoid_: Settings dialog, options

**Wordbies**:
The solo action minigame at `/arcade/wordbies` (design round 53, option A, Graveyard at night): Wordbies walk in from the right of a pixel graveyard towards Stik, each carrying a Word Strike word on a paper tag, several on screen at once, and the player types one answer under the scene and presses Enter. From half its walk a Wordbie's tag fills in its answer under the prompt, one letter (grapheme) at a time and evenly, a `_` for each letter still hidden, never the whole word (#663). Where a word has several answers the tag fills in one only, so its line stays readable (#1329): the first with two or more letters (みず of 水 / みず), as a one-letter answer has no letter to show, else the first; any of them still knocks it out, and the tag after a miss lists them all. An answer Word Strike would accept for a Wordbie on screen knocks it out for 1 point, or 0 (`+0`) once its tag shows a letter (the closest to Stik when several would take it); one that matches none shakes the input and locks it for half a second, costing nothing. On the web the difficulty sets how it is played (#1252): EASY picks the answer from four (**answer by** PICK) at EASY's pace, its tags showing only the word (#977); NORMAL types, its tags filling in from half the walk; HARD types with no letters ever, at NORMAL's pace, not faster, so every knockout scores 1, the answer still showing on the red tag at Stik. HOW TO PLAY's steps follow it. The phone app plays it the same way (#1253), EASY's four two by two under the scene with the keyboard closed, and its HOW TO PLAY's steps, in words, follow it too. A Wordbie that reaches Stik breaks one of the player's 3 hearts and stays there 1.5 s with its answer on a red tag, and the run ends at none. Endless **waves**; the tab being hidden pauses the run. It uses its own difficulty and Word Strike's direction, set with its **settings chips** (the direction by the **language chip**), deals the **word mix** (#1247), and two Wordbies on screen never share an answer. Game over shows the score, the wave reached, an account's NEW BEST GOT THROUGH (the words that reached Stik or were picked wrong, with their answers, each beside a miss mark) and, folded until opened, KNOCKED OUT (the words knocked out this run, hidden when there are none). A word tag close to a neighbour's sits one tag height above it, up to two steps, never above the scene. An account keeps its best per pack under `wordbies`, and its word history as Word Strike rounds: a knockout right, a Wordbie that reached Stik too slow, a wrong pick wrong; wrong typed answers and Wordbies still walking at the end aren't recorded. No practice duel or daily.
_Avoid_: Zombie mode, monsters

**Wordbie**:
One word monster in Wordbies, carrying one item's prompt.
_Avoid_: Zombie, enemy, monster

**Letter soup**:
The solo word-search minigame at `/arcade/letter-soup` (#1290), on the web only: a soup stall where Stik cooks, and under it a pot of letters seen from above, with words from the pack hidden in it and a clue for each (the word's meaning). The player finds a word by pressing its first letter and then its last, either end first; the arrow keys move between letters, Enter or Space presses one, and Escape lets go of a held letter. A found word's letters turn teal, and its clue is ticked and shows the word. A pick that isn't a hidden word shakes its letters and costs nothing. Words read across or down, and on HARD diagonally down too, never backwards; a word is hidden without its article and spaces, is at least 2 letters long (3 in a pack written with fewer than 50 different letters) and reads exactly once in the pot, and a word that holds a shorter word of the same meaning (부모 in 부모님, both "parents") is never hidden. Its difficulty, its only setting, sets the pot: EASY 5 by 5 with 4 words, each shown beside its meaning; NORMAL 6 by 6 with 5; HARD 7 by 7 with 6. Each **bowl** has one time bar, a row of flames along the pot's rim: when the last goes out, TIME UP shows the words left in red for 4 s (#1326) and breaks one of the player's 3 hearts, and the run ends at none. A found word scores 10 times its tier and a cleared bowl 50; the tab being hidden pauses the run. A screen too short for the stall (a phone under 760px tall, which is every iPhone in Safari, a tablet held upright under 840px, or any screen under 650px) shows the pot and clues alone, with the BOWL and TIME UP bands on the pot's top rim, over the flames; on a phone and a tablet held upright the clues are an **order slip** under the pot (#1377): one white slip with a full-width row a clue, all the same height, the meaning on the left (its bracket note smaller) and a dotted line to where its word shows on the right. Every run deals random pots from the **word mix**: it has no daily bowl, streak or SHARE (#1327). Game over shows the score, the bowls cleared, the pack's game-over phrase, LEFT IN THE POT (the words left at each TIME UP, with no tick, #1326) and, folded until opened, FOUND. An account keeps its best per pack under `letter-soup`, and its word history as Word Strike rounds answered by PICK: a found word right with no answer time (a bowl's clues all show at once, so none is timed), a word left at TIME UP too slow, and nothing at EASY, where the clue shows the word. No practice duel or daily challenge.
_Avoid_: Word search, word soup

**Bowl**:
One pot of letters with its clues in a Letter soup run (a duel has stages, Wordbies waves). When every word is found the BOWL band names the next and it is dealt, with 5 s less time, down to a floor (`LETTER_SOUP` in `packages/core/src/config/letterSoup.ts`); after TIME UP the next is dealt with the same time. A bowl never holds two words with the same clue.
_Avoid_: Stage, level, round, grid

**Red pen**:
The solo spot-the-mistake minigame at `/arcade/red-pen` (#1308), on the web and in the phone app (#1453), the same in both: a classroom where Stik stands with a red pen, and a chalkboard with one of the pack's gap sentences on it as word tiles, its meaning on a paper note pinned above. The gap is filled with one of its two wrong options, so the sentence has one **wrong tile**, or with its answer, so it has none. The player taps the wrong tile, or presses ALL GOOD under the board when nothing is wrong. The red ring goes round the wrong tile with its right form in teal over it; a tile tapped that wasn't the mistake gets a red cross, and a right sentence a teal tick. A wrong tap, ALL GOOD on a wrong sentence and running out of time (a chalk line under the sentence, rubbed out from the right) each break one of the player's 3 hearts; hearts, stages, the combo, points, the STAGE band and game over are a solo duel's. Its difficulty, its only setting: EASY, every sentence is wrong, ALL GOOD is greyed and the time is 1.35× as long; NORMAL, one sentence in four is right, never two running; HARD, as NORMAL, and once the wrong tile is tapped the gap's three options take ALL GOOD's place and the player picks the right one while the time keeps running, a wrong pick being a miss; the option ringed on the board is greyed in its place and can't be picked, by tap or by its key (#1326). The time is 18 s at stage 1, 1 s less each stage, down to 10 s (`RED_PEN_FUSE`). Sentences have 3 to 8 tiles (`RULES.sentenceWords`), split as Sentence building splits them, a filling of several words being one tile; it deals the **word mix**, and no sentence comes twice until all were dealt. A wrong option whose tile would read the same as another tile of the sentence (French `Je ne suis ne fatigué.`) is never chalked, so the mistake is never a guess between two tiles alike. Keys 1 to 8 tap a tile, 0 presses ALL GOOD, 1 to 3 pick the fix; Enter presses whatever has the focus, as everywhere. A phone's board fills the scene under a strip of wall for the clock and the window, with the tiles in up to three rows in the middle of it and Stik in front of its corner; a screen too short for the floor shows the board without Stik. During HARD's fix the wrong word is red on paper inside its ring, unstruck; TO REVIEW strikes what the player tapped, or ALL GOOD, as every game's does (round 68), and marks the corrected word in the right sentence as Gap Guard's marks the missing piece, a sentence that was all good staying plain (#1326). A miss holds the corrected sentence on the board for 2.5 s (`RED_PEN.missHoldMs`), a solo duel's 1.5 s being a word's. Game over lists each miss with its right sentence, its meaning and what the player tapped. An account keeps its best per pack under `red-pen`, and the run as a Gap Guard duel answered by PICK: what was given is the tapped tile's text, `ALL GOOD`, or a wrong fix's option. No practice duel or daily challenge.
_Avoid_: Proofreading, error hunt, spot the mistake

**Wrong tile**:
The one tile of a Red pen sentence that holds the gap's wrong filling, with the rest of its word: the tile the player is to tap. A right sentence has none. Its right form is the same tile with the gap's answer.
_Avoid_: Error, mistake tile, typo

**Road signs**:
The solo read-at-a-glance minigame at `/arcade/road-signs` (#1318), on the web and in the phone app (#1452), the same in both: Stik rides a scooter along a seaside road, and a word of the pack rides past on a road sign, without its clarifier and with its reading under it in Japanese and Chinese. The sign stands for the **sign time**, then is gone, and only then do the four answer buttons under the scene, blank until now, fill with meanings: the word's own and three close wrong ones, picked by tap or by 1 to 4 within 6 seconds (8 on EASY). A wrong pick and running out of time each break one of the player's 3 hearts; hearts, the combo, points and game over are a solo duel's, a stage is 5 right answers, and each stage makes the sign time shorter. On HARD two signs pass and are answered in the order they passed, under a 1ST and a 2ND tag; the two never share a sign or a meaning, and a round costs one heart at most. Its words are the arcade's word mix. Game over names the FASTEST SIGN answered right. An account keeps its best under `road-signs` and the run as a Word Strike duel, the meaning asked for, answered by PICK.
_Avoid_: Flash cards, speed reading, billboard

**Sign time**:
How long a Road signs sign stands still between riding in and being whisked off, shown on a chip in the scene's corner (`1.6 S`): 1.6 seconds on NORMAL and HARD and 2.2 on EASY at stage 1, 15% shorter each stage, down to 0.4 (EASY 0.55) (`ROAD_SIGNS`, `signTime`).
_Avoid_: Flash time, exposure, display time

**Wave**:
One batch of Wordbies in a Wordbies run (a duel has stages instead). Each wave sends more Wordbies than the last, walking faster and setting off closer together, down to a floor (`WORDBIES` in `packages/core/src/config/game.ts`); the walk and the gap are scaled by the difficulty and are 0.75× TYPE's with PICK (#858); when the last one of a wave is gone, the WAVE band names the next and it sets off.
_Avoid_: Stage, level, round

## Content

**Language pack**:
A self-contained set of data for one target language learned from one base language: words, gap sentences, fonts, feedback phrases and matching settings.
_Avoid_: Language, course, deck

**Shared course**:
One target language's side of every language pack that teaches it, with no base-language text: its words, gap sentences, scenes and the rest, written once. Only English has one for now (`packages/core/src/packs/en/`, ADR 0036); it is not a pack a player can choose.
_Avoid_: Base pack, master pack

**Translation layer**:
What one base language adds to a shared course to make a language pack: meanings, accepted answers, gap and scene translations, notes and feedback phrases, keyed by the shared course's ids (`packages/core/src/packs/en-<base>/`). It must translate every entry the shared course has.
_Avoid_: Overlay, locale pack

**Language step**:
The screen for choosing a language: WHAT ARE YOU LEARNING?, one tile per language pack learned from the **player language** (one tile, centred, for a Korean speaker), in the player language, and CONTINUE, which remembers the language on this device and opens the hub. It is the first screen at `/` until a language is chosen, and the only place to choose another one: the hub's logo links to it (`/language`, with `< BACK` to the hub). In the mobile app, signed out, it comes before sign-in (at `/start`) and CONTINUE opens sign-in, which has BACK to it (#1341). There is no language chip in the top bar.
_Avoid_: Onboarding, language picker, language chip, language switcher

**Target language**:
The language being learned.
_Avoid_: Foreign language, L2

**Base language**:
The language the player already knows, used for translations and answers in the reverse direction.
_Avoid_: Native language, L1

**Player language**:
The language the player speaks: the account's saved I SPEAK (a button on the language step, in the corner opposite BACK, on the web and in the mobile app), else the highest-ranked language in the browser's languages (the device's, in the mobile app) that has interface text, else English. It picks which courses the language step offers and the language the step is in. A guest has no I SPEAK and always follows the browser (ADR 0037). In code `playerLang`.
_Avoid_: Native language, user language, mother tongue

**Interface language**:
The language the game's own text (buttons, titles, the coach, dates) is shown in: the chosen course's base language, English or Korean. Pages outside a course (privacy, terms, credits, error pages) are English, and each `/learn` page is in its course's base language; a course's pages are in it from the first paint, as each interface language has its own static shell (ADR 0037). There is no setting of its own: choosing a course chooses it. In code it is next-intl's **locale**; say interface language everywhere else.
_Avoid_: UI language, app language

**Direction**:
Which way a Word Strike round is translated: base → target or target → base.

**Item**:
One thing the player learns in a language pack: a word, a phrase, or a grammar point such as the object particle 을/를. Word history is kept per item, whichever minigame asked it.
_Avoid_: Card, entry, vocab

**Phrase**:
An item that is a short, useful sentence or set expression to say whole, such as 계산서 주세요 ("The bill, please"), kept in a pack's `phrases.json` beside its words (ADR 0031). It has a target, accepted meanings and a tier like a word, and is asked target to base; the daily challenge teaches 3 a day, and the web Wordbook lists them under PHRASES, apart from the words (#1047; the mobile app's Wordbook still lists them with the words).
_Avoid_: Sentence, expression, chunk

**Everyday word**:
A word item marked `everyday: true`: one a traveller or newcomer needs in the first weeks (receipt, exit, water). The daily challenge picks its 2 words from them.
_Avoid_: Common word, core word

**Word type**:
What kind of word a word item is in the target language, in the meaning its `base` names, from one list every pack shares (`packages/core/src/packs/wordTypes.ts`): `noun`, `verb`, `adjective` or `other` (adverbs, pronouns, numbers, question words, prepositions, conjunctions and interjections). A Korean descriptive verb (젊다 "young") is an adjective, and a noun stays a noun where 하다 can follow it. Set by hand as pack data, the word's `wordType` (#1204, ADR 0038); every word in every pack has one, and the pack schema requires it (#604). Players see it in the Progress page's **Skill** rows.
_Avoid_: Part of speech, word class

**Grammar group**:
Which kind of grammar a grammar point is, from one list every pack shares, in this order (`packages/core/src/packs/grammarGroups.ts`): `particles`, `verb-forms`, `noun-forms`, `pronouns`, `prepositions`, `counters` and `patterns`. Every grammar point has one, its `group` (#1204, ADR 0038); a pack simply has no points in a group it doesn't need. Players see it in the Progress page's **Skill** rows (#604).
_Avoid_: Grammar category, grammar type

**Skill**:
A part of the language the Progress page's BREAKDOWN counts on its own (#604), its default view: a **word type** (NOUNS, VERBS, ADJECTIVES, OTHER WORDS), a way of using it (LISTENING, Dance-off's rounds; SENTENCE ORDER, Sentence building's) or a **grammar group** with at least one grammar point GRAMMAR offers (PARTICLES, VERB FORMS, ARTICLES AND ENDINGS for `noun-forms`, PRONOUNS, PREPOSITIONS, COUNTERS, SENTENCE PATTERNS), in that order, so the first six rows are in every pack. A word or grammar row counts every round of its items outside Typing race, in any game, its SOLID out of all of them as a topic row's; LISTENING and SENTENCE ORDER count as those games' rows did, an item from its first round there. A round can count in two rows (a noun heard in Dance-off). Worked out on read in `packages/core/src/features/progress-page/`; nothing is stored.
_Avoid_: Category, area

**Reading**:
How a word written in characters learners may not read yet is pronounced: the kana under a Japanese word's kanji (食べる, たべる), the pinyin under a Chinese word (猫, māo). Shown in small text under the word wherever it appears. A reading in the script learners type (kana) is accepted as an answer like the written form; pinyin isn't, since Chinese is typed as characters. Words already written in that script have none.
_Avoid_: Furigana, romanisation, pronunciation

**Tier**:
How hard an item is, from 1 (easiest) to 3, set in the language pack: a word's comes from its grade or frequency band in the source list, a grammar point's is set by hand in the order a course teaches it. A right answer is worth more points the higher its item's tier.
_Avoid_: Grade (that is the source list's word for it), level

**Made-up word**:
A word that looks and sounds like the target language's but isn't one, listed in a pack's optional `madeUp.json` (at least 30, none an item's target) and mixed into the level check's bands, so tapping every tile doesn't pass. A pack without them has no level check.
_Avoid_: Fake word, pseudo-word, distractor (that is a wrong option)

**Prompt**:
One way of asking about an item, which the player must answer: a word to translate or a gap sentence. Each prompt tests exactly one item.
_Avoid_: Card, question

**Prompt kind**:
How a prompt asks about its item: translate to the target language, translate to the base language, fill a gap, pair it on a board (Matching pairs), or type it as shown (Typing race's `typing` kind, kept apart so copying shown text never counts as a recall miss in another game's stats). An item's stats are kept separately for each prompt kind.
_Avoid_: Mode (that word is avoided for minigames), skill

**Accepted answer**:
Any answer that counts as right for a prompt. Matching is strictly right or wrong.
_Avoid_: Correct answer (when more than one form is valid)

**Feedback band**:
The strip shown over the bottom of the prompt after an outcome: one short label and one target-language word (the feedback phrase or the answer).
_Avoid_: Toast, message bar

**Stage band**:
The feedback band shown instead of CORRECT on the right answer that clears a stage: STAGE and the new stage number, with the pack's stage-clear phrase.

**Comeback**:
A right answer, by an account, to an item whose last outcome in this prompt kind was a miss before the duel began. It shows the comeback band in place of CORRECT (the stage band still wins), sparks burst off the prompt and the breaking stage chunk glints. Each item makes one comeback per duel; guests never see one.
_Avoid_: Redemption, revenge, fixed

**Missed item**:
An item whose last outcome in a prompt kind, for an account, was a miss (wrong or too slow). Comebacks, practice duels and Typing race's draw order use it; every other draw order works in due cards instead, and a missed card is always due (ADR 0010, ADR 0027).
_Avoid_: Weak word, mistake

**Card**:
One item in one prompt kind an account has answered it in, as in Anki: Korean to English and English to Korean are separate cards, and Gap Guard and Matching pairs answers make their own (Listening's words count under English to Korean, in both apps since #1107, and its sentences under the gap kind, flashcards under their direction's kind, sharing Word Strike's cards). `typing` answers never make a card. Its state is worked out on read by replaying its answers from the round log through FSRS (`cardOf` in `packages/core/src/game/fsrs/cardOf.ts`), a flashcard's by its rating; nothing is stored (ADR 0027, ADR 0029).
_Avoid_: Review item

**Rating**:
How well the player knew a flashcard, given after it flips: AGAIN, HARD, GOOD or EASY (keys 1 to 4), as in Anki. Kept on the flashcard's `round_result` row; AGAIN counts as a miss, the rest as right. Each rating button shows when the card would come back after it (ADR 0029).
_Avoid_: Grade, score

**Recall chance**:
How likely, from 0 to 1, an account is to remember a card now, from FSRS. FSRS also gives the card's stability: how many days the memory lasts.
_Avoid_: Retrievability, strength

**Due**:
A card whose recall chance is under 90%, or whose last answer was a miss. An account's due cards are worked in early in its solo duels, about one round in three, lowest recall chance first (a missed card counts as lowest; ADR 0027).
_Avoid_: Overdue, scheduled

**Due tomorrow**:
An item not DUE now whose soonest card comes due (its recall chance falls under 90%) within the next 24 hours (no time zones). PROGRESS shows how many under its DUE count as "+12 TOMORROW", following the Wordbook's search and filters and left out at 0 (#603).
_Avoid_: Upcoming, due soon

**FSRS**:
Free Spaced Repetition Scheduler, the algorithm Anki uses, through the `ts-fsrs` library with its default parameters and 90% desired retention: a right answer is Good (Hard when it was picked from four, #1246, ADR 0039), a miss is Again, and every answer is a review (ADR 0027).

**Comeback band**:
The feedback band shown on a comeback: COMEBACK and the pack's comeback phrase.

**Practice duel**:
A duel, for an account, that asks only the items it is handed, any tier: a study deck's words, started from a **study exercise** in study mode (its BACK goes back to `/study/session`), or its missed items for one prompt kind, started from PRACTISE MISSED WORDS in Stik's hub tip (a prompt kind there needs at least 5). Its rounds go into word history, but it never keeps a best score; the HUD and game over show PRACTICE instead. Play again leaves out the items answered right since (ADR 0010).
_Avoid_: Training, review mode, missed mode

**Due today**:
Every DUE item of an account: the DUE count in PROGRESS, first on the Wordbook, whatever the search and filters say. Beside the count, a small white PRACTISE (round 79, option A; #1414) opens study mode, always: at `/study/session?deck=due` with anything due, DECK on DUE (#1090) and DIRECTION on BOTH (#1329), so the board holds the cards due either way and not only those last missed one way (a drill, which has no BOTH, plays in the way most were last missed in); at `?deck=new` with nothing due, DECK on NEW WORDS. The mobile app has the same (#1414).
_Avoid_: Focus items, review list

**Trouble words**:
A card on the Progress page, under its rings (#1414): up to 5 items the account keeps missing over all time, every game and tier (the window switch doesn't change them): 4 or more answers outside Typing race with half or fewer right, the worst share right first, then the latest miss. Each row shows the target word, its main meaning and "2 OF 9 RIGHT", with "MISSED THE LAST 3" when its latest 2 or more answers were misses. With none, the card is left out.
_Avoid_: Weak words, problem words

**Weakest topic**:
The first part of WEAK SPOTS (**weak spots card**): of the offered **topics** with at least one of their words answered outside Typing race, the one with the lowest share of its askable words SOLID (the Progress page's TOPIC rows' figure), ties going to the lower share of answers right, then to the topics' order. It shows the topic's name over "31 OF 44 SOLID" and a STUDY that opens study mode on that topic (`/study/session?topic=food`, #1245), on the web and in the app. Like the trouble words it is all time, whatever the window switch says. A topic never played or with every word SOLID is never the weakest; with none, the part is left out (#1033), as it is while one offered topic holds every answered topic word (#1339): one topic played has nothing to be weaker than, even when some of its words are in a second topic too (병원 is BODY and TOWN). A word only another topic has ends that, and an all-SOLID topic's words count.
_Avoid_: Weak topic, worst topic

**Weak way**:
The way of answering an account is weakest at, shown as TRIPS YOU UP in WEAK SPOTS (**weak spots card**), under the **weakest topic** (#592). Worked out from the last 30 days of the round log on read, outside Typing race and flashcards, by each round's game and **answer by**: to the target language, to the base language and gap sentences (each outside Dance-off), Listening (every Dance-off round), and typing. Each of the first four needs 20 answers, and so do the other three together, and is weak when its share right trails theirs by 10 points or more. Typing is compared with picking on the same words only: the items answered both typed and picked, at least 10, weak when the typed share trails the picked by 20 points or more (Multiple choice counts as picked, from before #1210 too; a Word Strike duel with no answer by is left out). The way with the biggest gap shows, ties in that order, its name in capitals over "48% RIGHT · 71% IN THE REST" (typing's "48% RIGHT · 82% WHEN PICKED") and a PLAY: Wordbies in that direction (`?direction=toTarget`) or on NORMAL (`?difficulty=normal`), Dance-off, or study mode on GAP GUARD (`/study/session?type=gap-guard`), each value saved as the player's setting and dropped from the address. In a pack without Gap Guard's sentences, gap sentences are never the weak way. With no weak way, the part is left out.
_Avoid_: Weak skill, weakest direction

**Mix-up**:
A wrong answer (not a timeout) to a word or phrase that is an accepted answer of another askable word in the pack, on the side answered in (a target word typed for a target word, a meaning for a meaning), matched as the game matches answers (the pack's matching settings: case, accents, a dropped "to" or article, a meaning's bracket); an answer several words accept counts for the first other one in pack order. Both ways round count towards one pair of words. WEAK SPOTS' MIXED UP, under the **weak way**, shows the pair mixed up most in the last 30 days (2 or more times; most times first, then the latest, then item id), each its target word and main meaning, over "4 TIMES", and a STUDY that opens study mode on every mixed-up word, worst pair first (`/study/session?deck=mixed`). Under it, RIGHT BUT SLOW counts the words (not phrases) known but slow in those days: 3 or more timed right answers, 80% or more of their answers right, and a typical time (the median of the timed right answers) over the 3 seconds the word stats page calls SLOW. It shows "12 WORDS" over the slowest and its typical time, and a STUDY that opens study mode on them, slowest first (`/study/session?deck=slow`). Both read the round log on read, outside Typing race, flashcards and gap sentences, keep to what a flashcard shows, and are left out with nothing to show (#1212).
_Avoid_: Confusion, confused pair, MIXED UP WITH (the opened row's old list)

**Daily challenge**:
A short lesson, for an account, over today's 5 items per language pack: 3 phrases, then 2 everyday words (Normal tiers), the same for every player on a UTC day and in the same order. A pack with too few of them makes up the 5 from its Normal-tier words. It opens on the learn screen at `/daily`, which lists the 5 with their meanings and a speaker on each (and PLAY ALL) where a voice for the pack's language is known; START QUIZ then plays them as a duel, one round each, in which the player picks what the item means from four (target to base). It has no hearts of the player's: every run is one go at all 5 items, a miss (wrong or out of time) marks that item's square red and the run carries on, and it always ends on DAILY DONE with the streak, never GAME OVER. It counts as done once all 5 have been asked; leaving before the last item doesn't count, and the day can be started again. Its rounds go into word history, but it never keeps a best score; the HUD shows DAILY, the item count and 5 squares, one per item, in place of the stage bar. Started from the DAILY card on the hub, which shows the streak's day as a DAY n badge on its corner; guests see the card muted, and it opens nothing.
_Avoid_: Daily duel, daily quiz

**Daily training**:
About ten minutes, for an account, on what it gets wrong in a language pack: up to four **training sets** played one after another with no menu between them. Worked out at START and kept for the UTC day (the daily challenge's), so leaving part way keeps every answer and the same day goes on with the sets not finished. It ends on TRAINING DONE: the total right, each set's result and RIGHT AT LAST, the trouble words right this time. Started from the TRAINING card on the hub at `/training`, which shares DAILY's place and is muted once today's is done. Part of premium, but an account's first is free; after that a free account sees its own sets with GET PREMIUM in START's place and a padlock on the card, and a guest's card asks to sign in. Nothing of it shows while premium isn't on sale (ADR 0040, ADR 0041). The same training on the website and in the app: one started on either goes on where it was left (#1436, #1463).
_Avoid_: Workout, daily practice, PRACTISE (study mode)

**Training set**:
One reason's words in a **daily training**, each asked once in one game, with no hearts and no stages: DUE (due cards, most at risk first, in Multiple choice), TROUBLE WORDS (in Matching pairs), the **weakest topic**'s words not SOLID yet (in Gap Guard) and the weakest way of answering (the **weak way**, or the next one a drill can ask, in its game). A word is in the first set that takes it. A set needs 5 words its game can ask; with too few it takes another game or is left out, and its time goes to the others. When there are fewer than four and time left for at least 5 more words, NEW WORDS (in Multiple choice) fills it: words never answered and in no other set, from the player's word level up. With nothing in any of the others it is the only set.
_Avoid_: Round, block, exercise

**Streak**:
The run of consecutive UTC days an account has completed the daily challenge in one language pack, kept per pack in the `daily_streak` table. Completing the day after the last one adds 1, a missed day starts again at 1, and a second completion the same day changes nothing. A day sent late (played offline) adds 1 when it is the day just before the run began, and otherwise never changes a run that ends later.
_Avoid_: Daily count

**Daily reminder**:
The mobile app's one local notification at 19:00, "Today's daily is waiting", for a signed-in player who turned NOTIFICATIONS on on the account page (#521). The phone schedules one for each of the next 7 days and schedules them again whenever the app comes to the front and after a daily run, leaving out one whose own UTC day's daily is done; tapping it opens the daily. No server or push: turning it off or the session ending cancels them all, and a daily played only on the web stops its reminder only once the app is opened. After a time zone change the reminders keep the old zone's 19:00 until the app restarts.
_Avoid_: Push notification, streak reminder

**Review list**:
The rounds the player lost in a duel, each with its accepted answer and what they gave (or "too slow"), shown at game over as one list on the board, under the score and START. Kept in memory for the duel only.
_Avoid_: Missed-words list, mistakes

**Feedback phrase**:
A short target-language exclamation shown by effects, so feedback also teaches.

## Minigames

**Minigame**:
A way of producing rounds and taking answers that shares the duel's hearts, scoring and effects.
_Avoid_: Mode, game type

**Word Strike**:
The minigame in which the player types the translation of a word.

**Hub**:
The home screen at `/` once a language is chosen: the top bar over its cards: STORY (only for a pack with scenes, see Story mode), ARCADE (to the ARCADE page) and DAILY, three full cards, then LESSONS (to the topics screen of **word lessons**) and WORDBOOK (to the **Wordbook**), a pair of half-size teal cards, side by side on a phone and an upright tablet and one over the other in the last column on a wide screen (#1416); each with its icon and name, and no line under it (#823). DAILY, in the flame's orange, shows the streak's day as a DAY n badge on its corner. A guest's DAILY card is locked: muted, and it opens nothing; a guest can open the rest. The hub starts no duel itself.
_Avoid_: Title screen, menu, home page

**Area**:
A screen the hub opens, such as the ARCADE page, headed by BACK (`< BACK`, on a phone just `<`), which goes back to the hub as Escape does, and a title strip in its colour beside it (on a phone a short title stays there, and a longer one, such as a scene's name, takes its own row under the top bar).
_Avoid_: Mode, section, tab

**Word lesson**:
Five of a topic's words to learn together, on the web (#1299), open to guests, and in the mobile app (#1342). The hub's LESSONS card opens the topics screen at `/study/lessons`: a tile per topic with its name, its **lesson squares** and its lessons done of its lessons (`3 / 17`); a tile opens the topic's next lesson not done. A course with a **script lesson** has that lesson's tile first, across the whole row above the topics (#1343): its own name (LEARN HANGUL) over its first five letters, with no count, as nothing is kept of it; the page's static shell, drawn before the course is known, has the ten topics only. An account with no game in the course is sent there first (#1325), and so is a guest with no lesson done in it (#1343, see Coach): Stik's welcome tip on the hub and an empty Wordbook's NO WORDS YET each have a LESSONS button that opens the topics screen. A lesson, at `/study/lessons/<topic>?n=3`, is three steps under one bar (BACK to the topics, the topic's name, LESSON 3 OF 17): MEET 5 WORDS (each word with its reading, up to three meanings, its pack note and a speaker; PLAY ALL; START), a ten-round drill (rounds 1 to 5 show a word and ask its meaning, 6 to 10 a meaning and ask its word; the four options are the lesson's own words; a missed round comes back once after the tenth; no hearts, time or score), and LESSON DONE (the five words, a cross by any that was missed, NEXT LESSON or ALL TOPICS on the last, AGAIN). A topic's lessons are its askable words in tier order, then pack order, in fives (`topicLessons`): a word whose answer another word in the lesson would also take waits for the next lesson, and a last short lesson is filled with the topic's last words, so every pack word of the topic is in a lesson. Done lessons belong to the account (#1480, ADR 0042), so a player sees the same squares wherever they sign in, on the web and in the mobile app (#1481); a guest's are kept in the browser, and are added to the account, and taken off the browser, the first time they open the topics screen or finish a lesson signed in. An account's lesson that couldn't be sent waits in that browser, or on that phone, for the same account, and no other sees it. An account's drill answers go to its word history as a solo Multiple choice record with no score; a drill left before its end keeps nothing. The mobile app's lessons are the same ones, answered by tapping, with the device's own voice; its topics screen is two across, its empty Wordbook's FOCUS TODAY has the same LESSONS button, and with no connection it shows the lessons that phone holds, with the account's too while OFFLINE PLAY is on.
_Avoid_: Course, unit, lesson plan, word course

**Lesson square**:
One small square per **word lesson** on a topic's tile, twelve to a row: teal for a lesson done (by the account, or in this browser for a guest), gold for the next one not done, faint for the rest.
_Avoid_: Progress dot, lesson pip

**Study mode**:
The screen at `/study/session` (accounts only; a guest sees the **options board**'s rows greyed, with the sign-in ask and SIGN IN, which opens sign-in, in place of the first card and START, #1255, #1415: from a scene's STUDY step or a game over's STUDY MISSED (N), both muted with the locked scenes' padlock for a guest (#1339), DECK shows its deck with its count): the options board and YOUR SESSION under the top bar, titled PRACTISE like the Wordbook's button that opens it (#1344, #1414), whose corner holds the **Anki export** (#1090) and whose BACK goes to the **Wordbook**, or to the scene that opened it (#1416); then a flashcard session, where each card's prompt is on its front, a click, Space or Enter flips it to the target word, its meanings and its pack note, and the player gives a rating. A card rated AGAIN comes back after 3 others; the session ends once every card was rated without AGAIN, and is kept as a solo duel of `flashcards` (#764, ADR 0029). TYPE can play a **study exercise** other than Flashcards instead (#786). The mobile app has it too, from its Wordbook's PRACTISE (#780, #1414), with the same options board, whose rows open their list in a pop-up (#1415), START at the bottom on a phone, YOUR SESSION under or beside the board on a tablet (#1094): a scene's STUDY step or WORDS' NEXT: STUDY opens it on the scene's deck, and STUDY MISSED (N) on its Wordbies, Typing race, Listening and practice game overs and DAILY DONE on LAST GAME (#966), with no guest state as the app has no guests.
_Avoid_: Review mode, Anki mode

**Study exercise**:
A way a study set is studied, picked with the options board's TYPE (#1090): FLASHCARDS, or a drill, WORD STRIKE, MULTIPLE CHOICE, MATCHING PAIRS, GAP GUARD or SENTENCE BUILDING, remembered in this browser, starting as Flashcards; SIZE counts the words that exercise deals. A drill deals the deck's words, never its phrases (#1394), into that game's **practice duel** on the game page (Word Strike in the study direction), kept as a practice duel of that game; Gap Guard and Sentence building deal, the same way, from the deck's words that have a sentence they can ask, before the session's size cuts them (#882), and a pack with no content for one leaves it out of the list. A drill the deck deals fewer than 5 words it can ask is greyed in TYPE's list, and START plays Flashcards until it has enough. The mobile app has them all too (#883, #1094), TYPE remembered on the device under the web's name, and a drill's BACK returning to its options board.
_Avoid_: Study mode game, study drill type

**Study set**:
A list of pack items study mode deals a session from, with a name and a count: DUE (the account's due cards in the direction's prompt kind, most at risk first, up to 20 a session), NEW WORDS (word items at the shared difficulty the account never answered, shuffled, 10 a session), TROUBLE WORDS (every **trouble word**, with no top-5 cap, worst first, up to 20 a session), LEARNING (every item the Wordbook labels LEARNING, soonest due first, up to 20 a session), JUST MET (every item the Wordbook labels NEW, answered once or twice, most recently answered first, up to 20 a session; named apart from NEW WORDS, which were never answered) and SOLID (every item the Wordbook labels SOLID, most recently answered first, up to 20 a session), these four kept to words and phrases and asked in either direction (#778, #1040), SCENE (a scene's words, all of them, shuffled), whose deck shows only when study mode is opened from a scene's STUDY step (`/study/session?scene=<id>`), and LAST GAME (the words and phrases missed in the account's most recent game, all of them, shuffled; any game but a flashcard session counts, practice duels and drills too, as the tables can't tell them apart, and its line doesn't name the game, as a Wordbies or daily run is kept under another minigame's id, #1090). Opened from a game over's STUDY MISSED (N) (`/study/session?missed=<item ids>&from=<game's slug or daily>`, #925), LAST GAME holds that game over's missed words, with SIZE at all of them, named for the game from the address, as "Missed in Avalanche run"; the mobile app has it only so. MIXED UP and RIGHT BUT SLOW (WEAK SPOTS' **mix-ups** and slow words, worst first, at most 100, #1212) show, like SCENE, only when opened from their STUDY (`/study/session?deck=mixed`, `?deck=slow`), whose words the server works out. Each is a value of the options board's DECK.
_Avoid_: MISSED (LAST GAME's old name), deck shelf, list

**Options board**:
Study mode's settings (#1090; #1415, round 79, option A), one line each, the label on the left and the chosen value on the right: DECK (the **study set**: LAST GAME, DUE, NEW WORDS, TROUBLE WORDS, LEARNING, JUST MET, SOLID, with SCENE, MIXED UP or RIGHT BUT SLOW first when opened from one, the chosen one with its count), TOPIC (#1245: ALL, then the **topics** the pack offers with WORDS, at least 20 words each; none in a pack with none; a topic narrows every deck to its words, so the decks' counts, SIZE and the TYPEs that can be played follow, and START deals only them), DIRECTION (the study direction as language codes, KO → EN or EN → KO, or BOTH, Flashcards only: each card asked in the way it is due, once, or a random way on a deck that isn't DUE, the session kept as a flashcard duel with no direction), SIZE (a slider of how many cards, "10 / 12": 10 to start, or all of LAST GAME's from a game over, up to the 1,000 rounds a session keeps), the **study exercise** as TYPE, and LEVEL (NEW WORDS' difficulty, last and only while DECK is NEW WORDS). Pressing a row opens its list of choices (the browser's own menu on the web, a pop-up in the app), all but SIZE; what can't be picked now is greyed in it (an empty deck, a drill with too few words, BOTH under a drill, which puts DIRECTION back on its last single way). DIRECTION and TYPE are remembered in this browser, TOPIC per pack (on the device in the app); a link's `?topic=` (the **weakest topic**'s STUDY) picks a topic the pack offers and leaves the address, as `?type=` does. DECK opens on DUE when anything (in the topic) is due, else NEW WORDS, unless a link asks for a deck (`?scene=`, `?missed=`, `?deck=mixed`, `?deck=slow`, and `?deck=due` with anything due), which holds TOPIC on ALL for that visit and leaves the remembered one. Beside it, YOUR SESSION shows the first card's front (both its sides under BOTH, whose way is dealt at START), ABOUT N MIN and START as STUDY N; on a phone the card fills the room between the board and START, which stays at the bottom, and is left out where there is no room (320×568).
_Avoid_: Deck shelf, settings, filters

**Story mode**:
The STORY card first on the hub (only for a pack with scenes, and only once the browser's voices are known and one speaks the target language) opens it at `/story`: the scene list, then a scene's page with four steps. 1 LISTEN plays the scene line by line in the browser's speech, in the device's voice for the language (the phone app gives STAFF and YOU each their own voice), with PAUSE, REPLAY, PREVIOUS and NEXT, and BREAKDOWN (on the web, #783, and in the phone app, #877), a fold under the line's English showing its breakdown: each part with its meaning, and under a part with grammar the pack's grammar point and the part's note. It starts closed and stays open from line to line, without pausing or replaying the line, and opening it moves nothing else on the screen. 2 WORDS lists the scene's words with their pack notes and a speaker each. 3 STUDY opens study mode on them. LISTEN and WORDS tick once opened in the browser session; nothing is kept for them. 4 PLAY THE SCENE picks EASY, MEDIUM or HARD (remembered in this browser) and starts a **story game**: the duel board with your 3 hearts, the score and a square per YOU line, each round the line before it and a YOU line's English. Easy builds the line from its words as Sentence building does, Medium picks one of its tagged words for a gap from 4 options as Gap Guard does (a different word each play), Hard types the whole line, spaces and full stops not counting. A miss breaks a heart and shows the line; the game goes on to the next line. A scene is **cleared** when its last YOU line is answered with a heart left; out of hearts it is lost. Game over shows SCENE CLEARED or OUT OF HEARTS, the lines right and TO REVIEW, the lines missed. An account keeps each game as a duel of mode `story` with its scene (`story-easy`, `story-medium` or `story-hard`) and its word history (Easy and Medium as gap prompts, Hard as to target), but no best score; a guest plays only the first scene, and nothing is kept. Every scene is open to an account, in any order (#594), but the premium stories only with premium (#1471).
_Avoid_: Campaign, adventure mode

**Scene**:
A short conversation in a language pack's `scenes.json` (Korean's, Spanish's, French's, Polish's, Japanese's, Chinese's and German's, so every listed pack has them: every place Korean's has, in its order, and any of its own): an id, an English and a target-language name, an icon, a mark if it is a **premium story**, and its lines, each said by STAFF or YOU, in the target language and English, with the pack items it uses (and the form it says them in), any other accepted answers, its tiles where it is written without spaces (#875), and its **breakdown**: the line's parts in order (a word or a chunk such as 주세요), each with its meaning in this line and, optionally, the id of the pack's grammar point it uses and a short note on its grammar or usage (#783). `pnpm check:packs` requires a breakdown on every line. A scene's **words** are its lines' items, in order of first use. Its YOU lines are the rounds of its story game. A premium story is a scene only an account with **premium** can open: it comes after the free ones in the list, a free account sees it there greyed with a lock that opens the premium screen, and nobody sees it until premium goes on sale (#1471, ADR 0040). Its words are ordinary pack words, free everywhere else.
_Avoid_: Level, chapter, dialogue

**Top bar**:
The row on top of the hub, the area screens and the Wordbook: the brand, or BACK and an area's (or the Wordbook's) title strip, on the left; the corner on the right. From tablet up the corner is the sound button and SIGN IN (or the account chip with the name) in one frame; on a phone it is one square button, a person icon for a guest or the account's initial, opening a menu that holds SOUND (a guest's: SOUND, LANGUAGE, SIGN IN).

**How-to panel**:
The illustrated steps and the rules for one game, in the HOW TO PLAY dialog its ready screen's ? chip opens, with FIND MY LEVEL under them for an account.
_Avoid_: Help, tutorial

**Gap Guard**:
The minigame in which the player picks the missing piece of a target-language sentence from three options.

**Close wrong options**:
The three wrong options of a pick-from-four (PICK, Multiple choice, the daily challenge's phrases and words), chosen to be close to the right answer so it can't be spotted without knowing it (#963), by rules over the pack, never a list made for the purpose. A word's (or a phrase's) are the pack's items whose target forms look or sound most like it: fewest letters apart, by its reading where it has one (kana, pinyin) and without clarifiers, a Hangul syllable counting as its letters (사다 deals 서다 and 살다), ties by the nearest tier and then at random; a pack too small gives what it has, nearest tier first. A verb's are only verbs and any other word's are no verbs, by the words' word type, so a verb among nouns doesn't give it away (#1215); nouns, adjectives and other words still mix, the rest are filled from the other words when too few fit, and a word or phrase with no word type takes any. A number's (Ticket office) are variants of the right answer of its kind, valid at the stage: a price with one digit changed or two swapped (1,250 → 1,350, 1,520), a time an hour or one or two minute steps off, a date a day or two or a month off, a sum 1 or 10 off, its digits swapped or the other operation's result, a count 1 or 2 off; only a kind that can't give three at the stage (a count of 1) is filled with other prompts of its kind.
_Avoid_: Distractor, decoy

**Multiple choice**:
The minigame in which the player is shown a word (or its meaning) and picks the right answer from four options, by tap or the keys 1 to 4. Which way round it asks is random per round, so it has no direction switch; the wrong options are **close wrong options** from the pack's other words, never another accepted answer of the same item or a second option with the same meaning. Rounds count in word history under the existing prompt kinds (to target, to base).

**Listening**:
The minigame in which the browser speaks a target-language word or sentence (its own built-in speech, in the voice the device has chosen for the target language where the browser marks one, as Safari does, #838, else the best installed voice, as in Chrome, #926; the phone app still picks the best female or male voice the pack names) and the player picks what the word means from four, or builds the sentence from its **tiles**. It is played as **Dance-off** on the web and in the mobile app (#1251), whose difficulty sets which; what was heard was typed back until then (#804, #1107). A word's round takes any meaning of a word said the same, and counts in word history under the to-target prompt kind, as when it was typed. A sentence is a gap sentence with its gap filled in, from the difficulty's tiers (a sentence is the tier of the item it tests), right as said or in any of its other word orders; it plays longer than a word (Dance-off's sentence times, #858), and its rounds count under the gap prompt kind of the item the sentence tests, as Sentence building's do. Nothing is written until the round is over, when the outcome shows the word or sentence with its meaning, and the answer turns green, or red with a wrong sentence struck through. REPLAY says it again, SLOWER says it again at 0.7 of the voice's rate, both as often as the player likes (not at HARD); on the web Space and S do the same. The fuse waits until it has been said once: on Dance-off's floor the note waits on Boom. No direction switch: always hear the target language. One best score per pack, whichever difficulty was played. Its card on the ARCADE page is dimmed, with a note, once the browser's voices are known and none speaks the language. No practice duel or daily challenge yet.

**Dance-off**:
Listening as the web and the phone app play it (#827, the app's #1118; design round 62, option A, boards `Dn62F*`): an arcade game on a pastel disco floor, with no name plate and no stage bar. **Boom** calls the word or sentence, and a note hops along a lane of 8 beat pips from Boom to Stik: each round is 16 beats, so the BPM is 960 over the fuse's seconds (60 BPM at stage 1 for a sentence on Normal, faster each stage as the fuse shortens). The fuse is set by what is answered (#858): on Normal at stage 1 → floor, words picked 8 s → 4 s, sentences built 16 s → 9 s, each scaled by the difficulty, the note moving on a pip every two beats and bouncing on each. The difficulty sets how it is played (#1250, the phone app's #1251): EASY says a word and its meaning is picked from four (base-language meanings, as **close wrong options**), at EASY's time for a picked word; NORMAL says a sentence short enough to build and it is built from its **tiles** (BUILD), at NORMAL's time for a built sentence; HARD builds a sentence said only once, at NORMAL's time, not shorter, REPLAY and SLOWER staying in place, greyed, with the web's Space and S doing nothing. A pack without four sentences of different meanings, or a difficulty with none short enough to build, plays EASY's words, HARD's said once. Nothing is typed, so there is no ANSWER BY, ANSWER IN or WORDS / SENTENCES and no SETTINGS; the answer row under the floor follows the difficulty as it is stepped on the ready screen, the four keeping BUILD's rows so nothing else moves, and HOW TO PLAY's steps match it. The answer is given before the note reaches Stik. A right answer turns the lane teal and Stik dances; a miss or a late answer (the note got there) breaks a heart, Stik slips, Boom frowns and COMBO LOST shows; either way the word and its meaning show on a card. COMBO ×n shows from two right answers in a row. A short drum loop (rendered from the sound table, ADR 0016) plays on repeat while a round runs, at the stage's beat, pausing while Boom calls. Rules, scoring, hearts, stages, best scores and the id `listening` are Listening's. The phone app plays it on the same floor from the phone boards, UNDO beside CHECK on a phone narrower than 400dp so the longest sentence's tiles fit, and has no name plate: no game in the app has one (#1168).

**Boom**:
The boombox who calls the words in Dance-off, standing on the right of the floor: it bobs on the beat, calls, smiles at a right answer and frowns at a miss. Not the coach (Stik is) and not a rival.

**Numbers**:
The minigame in which the browser says a time, a date, a sum, a price or a count in the target language (the device voice, as Listening says its words) and the player types its digits: a time into four answer boxes as HH:MM, a date as DD/MM (day then month, the English base's order; month then day counts too, #926), the colon or slash drawn, and one typed after a single digit putting a 0 before it (3:30 is 03:30, #1392); a sum, a price or a count into one **open box**. TIME, DATE, SUM, PRICE and COUNT come in random order, in equal shares; a pack deals SUM only with its words for plus and minus (`numbers` in its `meta.json`), PRICE only with a currency (`currency`) and COUNT only with counters (`counters`, Korean, Japanese and Chinese: about 8 pack words, each with its counter). The words are the browser's own formatting (`Intl.DateTimeFormat`, `Intl.NumberFormat`): a time as hour and minute (오후 3:45, 15:45), a date as month and day of a real day this year (12월 14일, 14 de diciembre), a price as a whole amount in the pack's currency (₩3,000, 45 €; won in hundreds from 1,000 to 50,000, euros from 1 to 100). A sum is two whole numbers and the pack's word (7 더하기 5, 12 menos 5), said with the word and shown with + or − (7 + 5, 칠 + 오, #964), its result at most 20 on the easy rules and 100 on the harder ones, never below 0. A count is a pack word with a number in digits and its counter, in the pack's order (사과 3개, 猫3匹, 3个苹果), the device voice choosing the number system (세 개, ひとり); it asks 1 to 10 on the easy rules and up to 30 on the harder ones, and the answer is how many. A pack with a **number spelling** writes each prompt out in words instead, shows them in the speech bubble from the start of the round and says that text (Korean, #878: 오후 세 시 사십오 분, 십이월 십사일, 삼만 이천오백 원, 사과 세 개; Spanish, French, Polish, Japanese, Chinese and German too). A time takes the hour on either clock: 오후 3:45 is 15:45 or 03:45, and an afternoon time is shown on the 24-hour clock, 15:45 (#926). On the easy rules a time is a whole, half or quarter hour; on the harder ones, any minute. The difficulty sets how it is answered (#1248) and the rules (#867): EASY picks the answer from four, on the easy rules all run; NORMAL types it, with the prompt said and written, on the harder rules from stage 3; HARD types it by ear, the bubble only REPLAY and SLOWER until the round is over (the words stay on a device with no voice for the language), on the harder rules from stage 1. Prices and dates are the same at every difficulty. It also sets the fuse: 8s down to 3s picked at EASY's time (`DIFFICULTY_TIME`), 16s down to 8s typed at NORMAL's, and HARD at NORMAL's too, 1s less a stage. The ready screen's ticket shows the four (blank) or the boxes as the difficulty is stepped, and HOW TO PLAY's steps match it. The boxes, open or not, are one numeric input: digits fill left to right with the next box outlined, Backspace steps back, Enter answers. Played as **Ticket office**. A right answer turns the boxes green; a wrong one or an expired fuse turns them red with what was typed, and the ticket says what it was; there is no result line. REPLAY says it again and SLOWER says it at Dance-off's slower rate, as often as the player likes; Space says it again while the boxes are empty, and S always says it slower. The fuse waits until it has been said once. Hearts, stages, fuse, score and an account's best as in any solo duel; its prompts are **number prompts**, so nothing goes in word history, the Wordbook or stats. Its card is last on the ARCADE page and, like Dance-off's, is dimmed with a note when no voice speaks the language. No direction switch, practice duel or daily challenge, and one best per pack whatever the difficulty; not in the mobile app yet (ADR 0029).

**Open box**:
Numbers' answer box for a sum or a price: one box the same size whatever the answer, so it never shows how many digits it has. Digits only; commas and spaces typed are dropped. Green when right, red with the right answer in it when wrong, as the boxes of a time or a date.

**Number prompt**:
A time, a date, a sum, a price or a count Numbers asks: generated at random by plain rules in `packages/core`, said in the pack's language by the browser's own formatting, or written out by the pack's **number spelling** where it has one, and answered in digits. Not a pack item: it has no fixed id, no tier and no word history (ADR 0029).
_Avoid_: Number item, number word

**Number spelling**:
A pack's own module that writes a **number prompt** out in words from its fields (hour, minute, month, day, the amount, the sum's numbers, the count), never by parsing the browser's text: `numberWords.ts` in the pack's folder, plain Hermes-safe string code (ADR 0034). Korean has one (#878): native hours and counts in their form before a counter (세 시, 스무 개), Sino-Korean minutes, dates, sums and prices, 유월 and 시월, no 일 before 십, 백, 천 or 만, prices spaced by 만 units. Spanish, French, Polish, Japanese, Chinese and German have one too (#880, #988, #989, #990, #991, #1208: 午後三時四十五分, 三千五百円, 猫三匹; 下午三点四十五分, 一百零五元, 两只猫; fünfzehn Uhr fünfundvierzig, der vierzehnte Dezember, einundzwanzig Euro), so every pack has one. The voice says the spelled text, and Ticket office shows it.
_Avoid_: Number words, spell-out

**Sentence building**:
The minigame in which the player is shown a sentence in their own language and taps the shuffled words of its translation (**tiles**) into order to build the sentence on the board, then presses CHECK (Enter too). A placed tile leaves a dashed space where it was, and nothing on the board moves as the sentence is built. It reuses each pack's gap sentences of 3 to 8 words: the gap filled with its answer, split on spaces, or into the gap's hand-split **tiles** for a sentence written without spaces. Tiles show bare words so none gives itself away as the first or last: the sentence's opening and final punctuation (¿ ¡ . ? !) sit fixed on the board, and the first word's tile is lower-case unless its gap has `keepCapital` (a sentence starting with a name); the board capitalises whichever word is placed first. Punctuation inside the sentence stays on its word. Any order whose board sentence reads as the sentence or one of its listed orders is right, so identical words are interchangeable; a wrong order is a miss that shows the correct sentence. Tapping a placed tile returns it; by keyboard, Enter or Space places a tile, 1 to 9 place the word bank's tiles by position, and Backspace takes the last back. No direction switch (the base language is always the prompt); difficulty picks the tiers of the item each sentence tests. Rounds count in word history as gap prompts, under the item the sentence tests, so a missed sentence also feeds Gap Guard's practice.

**Ticket office**:
Numbers' name and look in the interface (#826, round 63; the Platform look since #844): a station platform, Stik in the ticket kiosk at its left, the travellers queueing in front of the yellow train under a canopy with bunting. Each round one of six travellers (a cat, a commuter and a frog kid, each in two colours, at random, never the same twice in a row) walks up to the kiosk's window and asks aloud, and the queue steps up; their speech bubble is REPLAY beside SLOWER, under the prompt written out for a pack with a **number spelling** (beside SLOWER when the scene is too short), and their patience under it is the fuse; at HARD the bubble is REPLAY and SLOWER alone (#1248). The answer boxes (four answers at EASY) are a ticket printed under the scene, its stub showing the kind; a right answer prints it PAID and the traveller hops off, a miss makes it VOID and the traveller goes cross. Each new stage is a RUSH HOUR and the queue grows (view only; on a phone it doubles back along a rope). On the ready screen the kiosk's shutter is down, the queue already waits and the ticket is greyed out. Its rules, scoring, best scores and id (`numbers`) are Numbers'. The first arcade game: no name plate or stage bar (#821).
_Avoid_: Numbers in the interface

**Tile**:
One word of a Sentence building sentence, tapped into order on the board. A gap sentence is split into tiles on its spaces, or, for a sentence written without spaces, by the `tiles` its gap lists, split by hand (`["私", "は", "学生", "です。"]`); those tiles join without spaces on the board. `pnpm check:packs` checks that a gap's tiles join to its filled sentence and that each of its orders is made of the same tiles. Matching pairs' words and meanings are tiles on its board too.
_Avoid_: Chip, block

**Typing race**:
The minigame in which the player types target-language text shown ahead of the caret, as fast and accurately as they can, as **Avalanche run**, until the snow catches Stik, in the duel frame with no hearts, stages or rival. The text is the pack's gap sentences with the gap filled in, the **word mix**'s (#1247) from the difficulty's length group (#1249): the pack's askable sentences split into three equal groups by length, counted in letters (graphemes) without spaces, EASY dealing the shortest third, NORMAL the middle and HARD the longest (a Learn page's grammar point deals all of its own at any difficulty), shuffled with missed items worked in early (its `typing` answers make no cards); a pack with no sentences deals the pack's words instead (each word item's target form). It plays sentences only: its WORDS choice went in #1218, and a stored one is ignored. Space or Enter finishes the current word, even with mistakes; a sentence written without spaces (Japanese, Chinese) is typed as one word, but its own words, the tiles Sentence building deals, count one by one: each as soon as it is typed right, the last on Space or Enter, and one still wrong then counts as wrong (#1375); Backspace works within it. A word is right only when it matches the shown word exactly, accents, capitals and punctuation included; a syllable the keyboard is still composing is shown but not judged. The score is the **WPM**: whole words typed right per minute (not characters / 5, so every pack scores alike); accuracy is words right of words finished. Game over shows the WPM, accuracy, words typed, an account's best, Stik's tip and the mistyped words to review. Rounds count in word history under the `typing` prompt kind: a word, or a whole sentence under the item it tests. Its card is second on the ARCADE page; no direction switch, practice duel or daily challenge.

**WPM**:
Typing race's score: words typed right per minute of the run, over the time it lasted. In a sentence written without spaces each of its own words counts (#1375).

**Avalanche run**:
Typing race's look and name, on the web (#828) and in the mobile app (#1187): Stik sledges down a snowy mountain with a snow wave behind him, over the text. The wave closes in at the **pace**, and each word typed right (in a sentence written without spaces, each of its own words as it is typed, #1375) pulls Stik a word ahead, up to his full lead of 6 words; when it reaches him he tumbles under CAUGHT! and the run is over (one life, #837): typing stops counting there. The run has no time limit (#923): it lasts until the wave catches Stik, the HUD's clock counts up the time survived, and WPM is the words typed right per minute survived. STEEPER! at each **checkpoint**, every 20 seconds for as long as the run lasts, raises the pace by a fifth of the starting pace each. Game over shows GAME OVER and CAUGHT beside the wave, with how long the run LASTED. WPM, accuracy, best scores and the minigame id are Typing race's; the catch is shown only, never kept.
_Avoid_: level, wave count (a wave is Wordbies')

**Pace**:
How fast Avalanche run's snow wave chases, in WPM: a share of the account's best for the pack when the run started by difficulty (Easy 70%, Normal 85%, Hard 100%, #858), or for a guest or a first run a set pace by difficulty (12, 15 or 22, #1375).

**Matching pairs**:
The minigame in which the player pairs words with their meanings on a **board** of 12 mixed, all white tiles: 6 pack words and their 6 meanings, tapped in either order. No two words on a board are the same answer (answer matching accepts a meaning or target form of one for the other), so every tile has exactly one partner; a word left off for that leads the next board. The whole board has one **fuse**, running edge to edge along its top from when the board is dealt; it does not refill when a pair locks in. A right pair leaves the board and scores; a wrong pair breaks one of the player's **hearts** and the miss is kept for the word tile of the pair made. Each pair is scored as it is made and animates on its own: only its two tiles wait, and every other tile can be picked straight away. A cleared board is one **stage** (STAGE band, next board); when the fuse runs out the board ends as TIME UP, a heart breaks, the miss is kept for the board's first pair still on it, and the next board is dealt. There are no rival hearts and no stage bar. The words are always in the base language and their meanings in the target language, so there is no **direction switch** (#323).

**Mobile app**:
The native app for iPhone and Android, built with Expo in `apps/mobile`, which plays with the same rules, language packs and interface text as the web app (`@fluency-arcade/core`). It has no guests: a signed-out player picks a language on the language step, then signs in (sign-in alone once a language is chosen on the device), and sees a hub with the ARCADE card, whose list (Wordbies, Avalanche run, Dance-off and Ticket office, Dance-off and Ticket office dimmed without a voice) opens each game's ready screen with its settings chips, played solo to game over and START AGAIN; the practice games play from the Wordbook and the daily challenge. A player signs in with the web's providers and uses the same account: their app games then count in word history and best scores, and game over shows the best score and Stik's tip. The hub also has the DAILY card, which plays the day's daily challenge to DAILY DONE: the same set, streak and done state as on the web, so a daily played in one counts in the other. The app remembers the language, each game's difficulty, Word Strike's direction and Typing race's and Listening's text on the device, and keeps the session in the device's secure store. It runs in the iOS Simulator and the Android emulator and isn't in the stores yet.
_Avoid_: Native app (when the web app could be meant), Expo app, phone app

## Accounts

**Guest**:
A player who has not signed in. Guests can play everything, but nothing they do is kept after the page closes.
_Avoid_: Anonymous user, logged-out user

**Account**:
A signed-in player's record, reached through one or more sign-in methods: OAuth providers, and an email and password (confirmed by email before the first sign-in; FORGOT PASSWORD? adds a password to an account that has none). Providers are linked, and methods unlinked, on the account page. Progress kept in an account follows the player across devices.
_Avoid_: Profile, user (in interface text)

**Username**:
The name an account goes by: 3 to 16 Latin letters, digits, spaces, `-` and `_`, unique ignoring case. Every account gets one at first, made from its sign-in name's first word and 4 digits (`Matt4821`), and changes it on the account page. Guests have none.
_Avoid_: Display name, nickname

**Account menu**:
The menu under the account chip in the top bar: the account's name, then shortcuts to WORDBOOK (with the missed count), DAILY (disabled and marked DONE once today's daily challenge is done), LANGUAGE (opening the language step), ACCOUNT and SEND FEEDBACK, then SIGN OUT. Guests see SIGN IN instead.

**Feedback**:
A message (a bug, an idea or something else, with a screenshot if the player adds one) that a signed-in player sends from the account menu's SEND FEEDBACK. It is kept in Sentry with the account id (ADR 0020). Guests can't send it.
_Avoid_: Bug report, support ticket

**Account page**:
The page at `/account` that holds an account's settings: its username with CHANGE, its sign-in methods (each LINKED with UNLINK, or LINK; EMAIL shows only once the account has a password; the last one linked can't be unlinked) and DELETE ACCOUNT. The mobile app's has NOTIFICATIONS (**daily reminder**) and, while premium is on sale, OFFLINE PLAY (**offline play**) too. Guests who open it land on the hub.

**Premium**:
What an account has while its subscription or free trial has not run out. A cancelled one counts until its paid time ends; a refunded one stops at once. It belongs to the account, so it is the same on the website and in the mobile app, and a guest never has it. It opens daily training after the first, the detailed stats and the premium stories (see **Scene**). Hidden on the live site until it goes on sale (`PREMIUM_ON_SALE`; ADR 0040).
_Avoid_: Pro, plus, membership; paid account

**Offline play**:
What **premium** opens in the mobile app (#1472): with OFFLINE PLAY on on the **account page**, the account's progress is saved on that phone, so the app opens without a connection and shows it as last saved. It is saved for one language as the switch is turned on, and for each other as it is chosen, and read again, at most once an hour, as the app comes to the front online. Turning it off, signing out, deleting the account or the end of premium removes it from the phone. The website has none (ADR 0043).
_Avoid_: Offline mode, download, sync

**Word history**:
An account's record of every round it played (solo, daily and practice), kept as the round log and item stats. Each recorded game has a mode: solo (or bot, for games against bots before they were removed in #525).
_Avoid_: Mistakes, missed words

**Round log**:
Every round an account played, in order: the item and prompt, the outcome, what the player gave and how long they took.
_Avoid_: Answer history, events

**Item stats**:
An account's running totals for one item and prompt kind: right, wrong and too slow, right answers in a row, and when it was last seen and last missed.
_Avoid_: Word score, mastery

**Challenge**:
One item asked one way: an item and prompt kind, the same key as item stats, in one language pack.
_Avoid_: Question, puzzle; the daily challenge is a different thing (a fixed daily duel)

**Challenge rating**:
How hard a challenge is in its language pack, as an Elo rating (ADR 0024), shared by every account and kept in the `challenge_rating` table. A challenge nobody has answered reads its seed: its item's tier, the pack's tiers spread evenly from 800 (easiest) to 1600 (hardest). Every round that goes into word history moves it, as one Elo game against a player rated 1200: a right answer brings it down, a miss (wrong or too slow) sends it up. K is 32 for its first 20 answers, 16 up to 100, then 8; ratings stay between 400 and 2400. Nothing shows it yet.
_Avoid_: Difficulty (that is the player's Easy, Normal or Hard), item rating, word rating

**Run**:
An item's misses in a row in one prompt kind: its most recent outcomes that were a miss (wrong or too slow), ending at its latest answer, counted from the round log. A right answer resets it to 0. Kept per item and prompt kind, as item stats are; the Wordbook's Run filter and opened rows read it.
_Avoid_: Streak (that is the daily challenge's days in a row), losing streak

**Wordbook**:
The page where an account reads its word history one item at a time: every item it has answered outside Typing race, in one list grouped by **label**, DUE, LEARNING, NEW then SOLID (board Wb52List). Each group's header shows its label's three-square meter and its count; an empty group is hidden. Each group shows its first 5 rows, then SHOW 20 MORE while it has more (a link that adds the group's shown count to the URL, for example `?learning=25`); the header folds the group. Each group has a fixed order: DUE by lowest recall chance (items with a missed card first, most recently missed first), LEARNING by soonest due, NEW and SOLID by most recently answered; ties fall back to the item id. Each row shows the target word, its meanings and its label's stat (a missed DUE item's MISSED and the day, another DUE item's recall chance, NEW's answers so far, LEARNING's and SOLID's right answers out of all), and opens like an accordion: a **WHY** line giving its label's reason, then its stats by prompt kind, its **run** (MISSED IN A ROW: the longest of its prompt kinds), right answers in a row, too slow count, average answer time, then two parts worked out from the round log: **HISTORY**, its last 20 answers as squares (right, wrong, too slow; oldest on the left, each named by day, game, direction and outcome) with a speed line once it has 6 timed right answers (its latest 3 right answers' average time against the 3 before: Getting faster or Getting slower at 15% or more, otherwise Steady); **WHERE**, right answers out of all in each game and direction it was answered in (from the round's duel), most answers first, with its **weak spot**. HISTORY follows the Game filter; WHERE always shows every game. Above the list sits one board, PROGRESS (round 52, option A; first and alone since round 79, #1414), with one count per label (each a link to its group) over two charts of rolling 7-day weeks since the account's first round, at most 6: SOLID ITEMS at the end of each week and the share of RIGHT ANSWERS in it, each with this week's value and its change; in the account's first week a line takes the charts' place. PRACTISE sits beside its DUE count (**due today**), and on the web GALLERY beside ALL PROGRESS. With no words yet, NO WORDS YET and its LESSONS come first and PROGRESS, at zero, under them. It is worked out on read from the round log with the label function. Reached from study mode's WORDBOOK, the account menu and game over; its BACK (and Escape) goes to the hub however it was opened. A guest who opens it is asked to sign in. Over the groups sit a **search** box, FILTER (which opens the **Game** filter, All, Word Strike, Gap Guard, Matching pairs, Typing race or Flashcards (items rated in study mode), and the **Difficulty** filter, All then the pack's tiers, in a dialog). Search matches the item's target word and any accepted answer or meaning, ignoring case and accents; a row stays when the item has history in the chosen game and sits in the chosen tier. While any is set every item is loaded and filtered in the browser, the groups show only the matches, each group's count reads `3/12` (matches of all), and no matches shows NO MATCHES with CLEAR FILTERS. The search and filters are remembered per language in this browser (`localStorage`, never on the account, no setting for it), and CLEAR FILTERS forgets them. Without usable storage the Wordbook starts fresh each time. On the web, a WORDS / PHRASES switch sits beside the search (above it on a phone; #1047), kept in the URL (`?kind=phrases`; none means WORDS): WORDS lists every item but phrases (words and grammar points), PHRASES only **phrases**; the groups, counts, search, filters and SHOW 20 MORE work within the chosen kind, and switching resets each group to its first rows. CLEAR FILTERS keeps the switch. A TOPIC filter lists WORDS and disables PHRASES, as only words carry topics. PROGRESS still covers both kinds. The mobile app has the same switch over its search and FILTER (#1048), starting at WORDS on each visit as its filters do. Old addresses (`?tab=best`, a page or ORDER) open the Wordbook as it is. PROGRESS ends in ALL PROGRESS, the only way to the **Progress page**. The mobile app's Wordbook still has the MISSED and BEST tabs until #600.
_Avoid_: Word history page (word history is the data), mistakes, review list (that is game over's list)

**Progress page**:
An account's page for one pack (the one the Wordbook shows) at `/wordbook/progress`, opened only from ALL PROGRESS in the Wordbook's PROGRESS box (round 53, option D; #596). A guest who opens it is asked to sign in. One window switch, kept in the URL (`?window=3m`): 4 WEEKS by day (the default), 3 MONTHS by week, ALL TIME by calendar month; only time since the account's first round in the pack is drawn. Four charts, each with its caption, what it means and an aria label giving its first and last values: SOLID ITEMS (items SOLID at each point, by replaying the **label** function over the round log, with the count now and its change over the window), RIGHT ANSWERS (share right per point outside Typing race, wrong or too slow being a miss, with the window's share and its change on the window before), SPEED (average time of right answers per point, plus the share of all answers too slow) and **Pack coverage**. Under 7 days since the first round, the charts give way to the first week's line. Worked out on read from the round log (`packages/core/src/features/progress-page/`); nothing is stored. Under the rings, TROUBLE WORDS (**trouble words**) and WEAK SPOTS (**weak spots card**), the same in every window (#1414). Under the charts, the BREAKDOWN table (#605) with a SKILL / DIFFICULTY / PROMPT / TOPIC / GRAMMAR switch, also kept in the URL (`?by=prompt`; SKILL the default, and for TOPIC or GRAMMAR in a pack that offers none, or an old `?by=game` link): one row for each **skill** (#604, in GAME's old place), each difficulty (the item's **tier**), each prompt kind (target to base; base to target, where Listening's words count; gap sentences, where its sentences count; matching pairs) each topic the TOPIC setting offers (#1003; no TOPIC in a pack that offers none) or each grammar point with at least 5 askable gap sentences, by tier then pack order and named by its form and meaning (`은/는 TOPIC PARTICLE`; #1032; no GRAMMAR in a pack with none), always all of them, one never played reading NOT PLAYED YET. Each row shows SOLID now with its change this week, the share RIGHT over the window with its change this week (the last 7 days against the 7 before), SPEED with the share too slow, and a small chart of its SOLID items; in its first week the changes are a dash. The breakdown route still answers GAME rows (one per minigame but Typing race, an item counted from its first round in that game) for app builds already installed, which ask for them. A prompt row counts SOLID **cards**. A topic row counts the topic's askable words, a word in two topics in both, and its SOLID reads out of all of them, played or not, with the share (`31 OF 44 · 70%`). A grammar row is one item, from its rounds in every game but Typing race: its SOLID shows its **label** with the label's meter, and in its change's place the label it had a week ago when different (`WAS NEW`); its small chart is its share right, and opened it has no SOLID ITEMS chart. Pressing a row opens its own SOLID ITEMS, RIGHT ANSWERS and SPEED charts under it, each captioned, and leaves the others as they are, so several can be open; a new breakdown or window closes them all, and a row never played doesn't open. Changing the breakdown keeps the switch where it is in the window (#1484). The mobile app has the page too (#606), from ALL PROGRESS in its Wordbook's PROGRESS board: the same window switch (kept in the screen's route params) and the four charts stacked, read from `GET /api/packs/[packId]/progress?window=`, so web and app show the same numbers; its BACK goes to the Wordbook. Its BREAKDOWN table (#1055) has the web's SKILL / DIFFICULTY / PROMPT / TOPIC / GRAMMAR switch (TOPIC from #1034, GRAMMAR from #1054), kept in the route params, with the web's rows, figures and charts.
_Avoid_: Stats page, dashboard

**Word stats page**:
An account's page for one Wordbook item in the pack the Wordbook shows, at `/wordbook/words/[itemId]`, opened from MORE › in the footer of its opened row (round 72 v2, option B; #647). A guest who opens it is asked to sign in; an item the account never answered, or only typed in Typing race (which the Wordbook leaves out), is not found. Its head shows the word, its meaning, its **label** and its all-time count (`61 OF 90 RIGHT · LAST SEEN TODAY`). A time range switch, kept in the URL (`?range=7d`): 7 DAYS by day, 30 DAYS by 3 days (the default), ALL TIME by week back to the item's first answer; then one compare chip per game and direction, each in its own colour and marker, kept in the URL (`?games=`; all on by default, one always stays on, so a word with only one game shows its one chip, on and fixed). TYPICAL SPEED draws the chosen games' **speed lanes** on one chart; BY GAME gives each game and direction its own row in the order of all its answers (its count in the range, the **weak spot** tripping the player up, its own speed lanes with its misses as ✕ under their time slot, and TYPICAL, the median of its right answers in the range), so no row moves or goes between ranges. Its BACK (`< WORDBOOK`) goes to the Wordbook. In the mobile app (#1049) it is a screen over the Wordbook, the pack, range and chosen games its route params.
_Avoid_: Word page, item page, word history page

**Speed lanes**:
A word stats page's chart of typical speed over time: one point per time slot (the median time of the slot's right answers; a slot with none is skipped), joined as a line, over three bands: FAST under 2s, OK from 2s to 3s, SLOW over 3s, times clamped to 1s and 4s; higher is slower.
_Avoid_: Speed chart (the Progress page's), dot chart (the opened row's)

**Pack coverage**:
How much of a pack an account has met, per difficulty (EASY, NORMAL, HARD, the tiers the Wordbook's filter names): the share of the tier's items still asked that were answered at least once outside Typing race (seen), and the share SOLID now. Always as of now; on the **Progress page** it doesn't follow the window.
_Avoid_: Completion, progress bar

**Gallery**:
An account's page for one pack (the one the Wordbook shows) at `/wordbook/gallery`, on the web and in the phone app (#1455), opened from the **Wordbook**'s GALLERY (#1292, #1414), where its BACK goes: one **frame** per offered **topic**, in the topics' order, each a 16 × 16 pixel picture that fills in as the account learns the topic's words. Of a picture's 256 pixels, in its **paint order**, the first `floor(256 × painted words ÷ all words)` are painted in their colour (at least 1 once a word is painted, all 256 only when every word is), the ones from there up to `floor(256 × met words ÷ all words)` are sketched in pencil grey (at least 1 while a **met** word isn't painted), and the rest are blank canvas. A word is painted while its **label** is SOLID, so a word that stops being SOLID turns its pixels back to pencil. Over the frames one line gives the language and how many pictures are finished. The browser or the phone remembers, per account, pack and topic, the painted and sketched pixels of the last visit (`localStorage`, the app's AsyncStorage; never on the account, so each shows its own `+n`): on the next visit the new pixels draw in over 1.2 seconds and the frame shows `+n` until the page is left (in the app, study mode opened from it only covers it); a first visit draws at once, with reduced motion nothing draws in, and on the web on a full page load, which arrives painted, the new pixels are only counted. A guest sees the blank frames dimmed under the Wordbook's sign-in ask, which lies under the first row of frames where they are two across. Nothing is stored on the server: it is worked out on read from the account's labels (`packages/core/src/features/gallery/`).
_Avoid_: Paint by words (the issue's working title), collection, album

**Frame**:
One topic's place in the **gallery**: its picture in a wooden border (a button that opens the picture big in a dialog, with the topic's words as three counts, PAINTED, SKETCHED and BLANK), the topic's name, its painted words out of all (`31 OF 44 PAINTED`) and an outlined STUDY (gold in the dialog) that opens study mode on the topic (`/study/session?topic=food`). Once every word is painted the border is gold and the line reads `44 OF 44 · DONE`.
_Avoid_: Card, tile (a frame here is never the screen's frame or an animation's)

**Met**:
A word the account has answered at least once outside Typing race, so it has a **label** in the Wordbook. The **gallery** sketches a topic's met words in pencil and paints the SOLID ones.
_Avoid_: Seen (pack coverage's word for the same count per difficulty), unlocked

**Paint order**:
The fixed order a **gallery** picture's 256 pixels fill in, the same for every player: the picture's colours in the order it lists them (outline first, the subject next, the background last) and, within a colour, a shuffle seeded by the topic's id and the colour (`paintOrder` in `packages/core/src/features/gallery/paintOrder.ts`).
_Avoid_: Fill order, reveal order

**Weak spots card**:
WEAK SPOTS on the Progress page, beside or under the **trouble words** (round 79, #1414): the **weakest topic**, the **weak way** as TRIPS YOU UP, and MIXED UP and RIGHT BUT SLOW (**mix-up**), each left out with nothing to show, and the card with none of them. The window switch doesn't change it. Not an item's **weak spot**.
_Avoid_: FOCUS TODAY (the Wordbook's old board of these)

**Weak spot**:
The game and direction an item does worst in, shown under WHERE in its opened row as "Trips you up: Word Strike to Korean": the lowest WHERE line whose right rate is at least 30 points below the item's best line, both lines with 3 answers or more; an item has at most one, and often none.
_Avoid_: Weak word, problem area

**Label**:
Where an item stands in the Wordbook, worked out on read from its cards (ADR 0028) by one function, `itemLabel` in `packages/core/src/features/wordbook/itemLabel.ts`, checked in this order: **DUE** when any of its cards is due; **NEW** when it has fewer than 3 answers in all; **SOLID** when every card's stability is 21 days or more; **LEARNING** otherwise. Every item an account has answered outside Typing race has exactly one label.
_Avoid_: Mastery, level, weak word, slipping

**Anki export**:
A ready-made Anki deck (`.apkg`) of every item in the Wordbook, in group order (no filter; the Wordbook's search and filters never change it), that opens straight into Anki (double-click, or File › Import) as the deck `<game name>::<target language>`. It carries its own two note types: one **item card** per item on `<game name>` (front the target, back every accepted answer or the grammar description) and, for any item answered in Gap Guard, one **gap card** per gap sentence testing it on `<game name> Cloze` (the sentence with its blank as a cloze, `{{c1::answer}}`, its translation on the front, and the tested item on the back). Ids are stable: a note's guid comes from the item or prompt id, and the note types and deck have fixed ids, so importing a later export updates the same notes (those from the old MISSED and BEST exports too) and keeps their review history. Made from the Anki icon in the top bar, before the account: study mode's on today's site, the Wordbook's on the new website (#779, #1550; aria-disabled, its label saying "no words yet", for an account with no Wordbook items; not shown to a guest). Built in the browser, for accounts only, with its deck writer loaded on tap (ADR 0015). Known limit: notes imported earlier from #73's text file sit on the player's own Basic note type, and Anki skips an incoming note whose guid matches but whose note type differs, so those stay as they were until the player deletes them and imports again.
_Avoid_: Deck, flashcard export, download

## Development

**E2E test**:
A browser test in `e2e/` that plays the app the way a player does, through the real pages, on a desktop (Chromium) and a phone (WebKit), against a production build and the throwaway test database (ADR 0021). It waits on what the page shows (roles, text, URLs), never on fixed delays. A PR that adds or changes a player-facing flow adds or updates its E2E test.
_Avoid_: Integration test, UI test, Playwright test (the tool, not the kind of test)

**API**:
The server every app asks for account data and signs in through, at `/api` (#1520, ADR 0046): `apps/api` on Cloudflare Workers once it is live, today's site until then, both running the code in `packages/server`. Its routes answer only for the account signed in.
_Avoid_: Backend, server (when today's site could be meant)

**Game app**:
The mobile app built for browsers (#1525, ADR 0045): the same screens and rules, signed in only, with the Wordbook, Progress and legal pages left to the website. A screen with no desktop layout yet shows at phone width in the middle of the window.
_Avoid_: Web version, web game, PWA
