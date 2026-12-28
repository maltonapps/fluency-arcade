import type { Label } from "../features/wordbook/itemLabel.ts";
import type { Lane, SpeedRange } from "../features/wordbook/speedLanes.ts";
import type { MinigameId } from "../game/minigames/shared/ids.ts";
import type { Reason } from "../game/types.ts";

/**
 * The English interface text: the default interface language, and the shape
 * every other language's messages are checked against (each declared
 * `satisfies InterfaceText` in its own file, `src/i18n/<code>.ts`), so a
 * missing or extra key fails the type check. Messages use ICU syntax
 * ({name} arguments). Read through next-intl (`useTranslations`,
 * `getTranslations`), never directly; `request.ts` loads only the current
 * interface language's set.
 */

export const en = {
  modes: {
    "word-strike": "Word Strike",
    "gap-guard": "Gap Guard",
    "multiple-choice": "Multiple choice",
    "sentence-building": "Sentence building",
    "matching-pairs": "Matching pairs",
    /** Typing race, played as an arcade game on the web (#828) and in the mobile app (#1187). */
    "typing-race": "Avalanche run",
    /** Listening, played as an arcade game on the web (#827) and in the phone app (#1118). */
    listening: "Dance-off",
    numbers: "Ticket office",
  } satisfies Record<MinigameId, string>,
  modesLabel: "Minigame",
  /** The direction switch's name; on means target → base. */
  /** Days as the Wordbook names them (`dayText` in `packages/core/src/lib/dayText.ts`). */
  days: {
    today: "TODAY",
    yesterday: "YESTERDAY",
    /** Two days or more ago. */
    ago: "{n} DAYS AGO",
  },
  difficulty: {
    label: "Difficulty",
    names: { easy: "EASY", normal: "NORMAL", hard: "HARD" },
  },
  /** TOPIC in study mode and the Wordbook's filters: ALL, or one topic's words only. */
  topics: {
    label: "Topic",
    all: "ALL",
    /** Each topic's name, by its id in `packs/topics.ts`. */
    names: {
      food: "FOOD AND DRINK",
      home: "HOME",
      people: "PEOPLE AND FAMILY",
      body: "BODY AND HEALTH",
      travel: "TRAVEL AND TRANSPORT",
      town: "AROUND TOWN",
      work: "SCHOOL AND WORK",
      shopping: "SHOPPING AND MONEY",
      nature: "NATURE AND WEATHER",
      "free-time": "FREE TIME",
    },
  },
  /** The level check (#769, round 59 option B): a new account finds its difficulty. */
  levelCheck: {
    title: "FIND YOUR LEVEL",
    pageTitle: "Find your level",
    loading: "Loading the level check",
    step: "STEP {n} OF {of}",
    stepShort: "{n}/{of}",
    done: "DONE",
    skip: "SKIP",
    /**
     * CAN YOU READ …?, the first step on a pack not written in latin
     * letters, by the pack's script: its name and a sample of it.
     */
    script: {
      hangul: {
        heading: "CAN YOU READ HANGUL?",
        label: "Can you read Hangul?",
        sample: "한글",
      },
      japanese: {
        heading: "CAN YOU READ HIRAGANA?",
        label: "Can you read hiragana?",
        sample: "ひらがな",
      },
      han: {
        heading: "CAN YOU READ CHINESE CHARACTERS?",
        label: "Can you read Chinese characters?",
        sample: "汉字",
      },
    },
    /** The two answers to CAN YOU READ …?; `<lang>` holds the script's sample. */
    scriptAnswers: {
      yes: { name: "YES", line: "I can read <lang>{sample}</lang>" },
      notYet: { name: "NOT YET", line: "Start at the very beginning" },
    },
    whereHeading: "WHERE ARE YOU WITH {language}?",
    whereLabel: "Where are you with {language}?",
    /** The four answers to WHERE ARE YOU?. */
    where: {
      brandNew: {
        name: "BRAND NEW",
        line: "I'm just starting. No test, start on EASY.",
      },
      basics: { name: "A FEW BASICS", line: "I know some words and phrases." },
      chats: {
        name: "SIMPLE CHATS",
        line: "I can order food and ask the way.",
      },
      advanced: {
        name: "ADVANCED",
        line: "I can follow most conversations.",
      },
    },
    continue: "CONTINUE",
    bandHeading: "TAP EVERY WORD YOU KNOW",
    bandLine: "A few aren't real words. Tapping one counts against you.",
    /** Each band's name: band 1 is the pack's most common words (tier 1). */
    bands: {
      "1": "BAND 1 · MOST COMMON",
      "2": "BAND 2 · COMMON",
      "3": "BAND 3 · LESS COMMON",
    },
    bandsShort: { "1": "BAND 1", "2": "BAND 2", "3": "BAND 3" },
    bandWords: "Band {n} words",
    tapped: "{n} TAPPED",
    next: "NEXT",
    quickHeading: "QUICK CHECK",
    quickCount: "{n} / {of}",
    quickProgress: "Check {n} of {of}",
    quickLine: "You tapped this one. What does it mean?",
    meanings: "Meanings",
    resultHeading: "YOUR LEVEL",
    resultSet: "Difficulty set to {difficulty}",
    /** Where new words in the arcade start, by the word level found (#1247). */
    resultLine: {
      level1: "New words in the arcade start from the most common ones.",
      level2:
        "You know the most common words, so new words in the arcade start from the next band.",
      level3:
        "You know the common words well, so new words in the arcade start from the less common ones.",
    },
    passed: "{n} OF {of} · PASSED",
    passedShort: "{n}/{of} PASSED",
    yourLevel: "{n} OF {of} · YOUR LEVEL",
    yourLevelShort: "{n}/{of} HERE",
    yourLevelUnchecked: "YOUR LEVEL",
    notPassed: "{n} OF {of}",
    notChecked: "NOT CHECKED",
    quickRight: "{n} OF {of} RIGHT",
    quickRightShort: "{n}/{of}",
    keepChecking:
      "Your first 5 games keep checking. Take it again any time with FIND MY LEVEL in a game's HOW TO PLAY.",
    start: "START PLAYING",
    /** TOPICS YOU KNOW? (#996), after START PLAYING: up to 3 topic tiles, each checked in a topic band. */
    topicsHeading: "TOPICS YOU KNOW?",
    check: "CHECK",
    topicWords: "{topic} words",
    topicsResultHeading: "YOUR TOPICS",
    saved: "{n, plural, one {# WORD SAVED} other {# WORDS SAVED}}",
    /** The link to take the check again. */
    findMyLevel: "FIND MY LEVEL",
  },
  /** The script lesson at `/read` (#995, round 71 option D), opened by NOT YET on the level check and by the topics screen's first tile (#1343). */
  script: {
    pageTitle: "Learn to read",
    group: "GROUP {n} OF {of}",
    groupShort: "{n}/{of}",
    /** The bar's step while the tones are taught (#1045). */
    tones: "TONES",
    skip: "SKIP",
    /** The chart strip's name for screen readers. */
    chart: "{done} of {total} letters learnt",
    meetLabel: "Letters to meet",
    /** A letter tile's or the drilled letter's name: the letter and its sound, and its meaning where it has one. */
    letter: "{letter}, {sound}",
    character: "{letter}, {sound}, {meaning}",
    sayLetter: "{letter}: hear it",
    practise: "PRACTISE",
    progress: "Round {n} of {of}",
    sounds: "Sounds",
    meanings: "Meanings",
    /** The tones step (#1045): its heading, a tile's label and name, and the tone drill's speaker. */
    tonesHeading: "{n, plural, =4 {FOUR TONES} other {# TONES}}",
    tone: "TONE {n}",
    toneLabel: "Tone {n}: {syllable}, {example}, {meaning}",
    tonePick: "Tone {n}",
    tonesLabel: "Tones",
    hearSyllable: "Hear the syllable",
    again: "AGAIN",
    play: "PLAY",
    /** By the pack's script: the bar's strip, MEET's heading, the end's heading and its count (`tones` is how many tones were taught first). */
    hangul: {
      title: "LEARN HANGUL",
      meet: "MEET {n} LETTERS",
      done: "HANGUL DONE",
      count: "{n} LETTERS",
    },
    japanese: {
      title: "LEARN HIRAGANA",
      meet: "MEET {n} LETTERS",
      done: "HIRAGANA DONE",
      count: "{n} LETTERS",
    },
    han: {
      title: "LEARN CHINESE",
      meet: "MEET {n} CHARACTERS",
      done: "CHINESE DONE",
      count: "{tones} TONES · {n} CHARACTERS",
    },
  },

  /** A solo game over's offer to move the difficulty, in the games after a level check (board Lv59Adjust). */
  levelNudge: {
    upTitle: "TOO EASY?",
    upLine:
      "You got {right} of {rounds} right on {difficulty}. {to} adds the less common words.",
    downTitle: "TOUGH ONE?",
    downLine:
      "You got {right} of {rounds} right on {difficulty}. {to} sticks to the more common words while you learn them.",
    moveUp: "MOVE UP TO {to}",
    tryLower: "TRY {to}",
    stay: "STAY ON {difficulty}",
  },
  /** The practice duel: only the account's missed items, no best score. */
  practice: {
    button: "PRACTISE MISSED WORDS",
    chooserTitle: "PRACTISE",
    chooserBody:
      "A game of only the words you last missed, from every difficulty. It keeps no best score.",
    waysLabel: "Which words to practise",
    wayAria: "{way}: {n} missed",
    /** A locked way, read out with why: {n} missed, under the {need} practice needs. */
    wayOffAria: "{way}: {n} missed, practice needs {need}",
    directionWay: "{from} to {to}",
    tag: "PRACTICE",
  },
  start: "START",
  /** Sentence building: submits the built sentence; the answer row and tile row name the two places a word can be. */
  sentence: {
    check: "CHECK",
    answerRow: "Your sentence",
    tileRow: "Words to place",
  },
  pressEnter: "OR PRESS ENTER",
  countdownGo: "GO!",
  go: "GO",
  you: "YOU",
  best: "BEST {score}",
  score: "Score",
  /** Word Strike's input placeholder: the language the answer is typed in. */
  hintTypeIn: "Type it in {language}",
  /** Word Strike's how-to card: the key that sends the answer, beside it. */
  enterKey: "ENTER",
  /** Listening's duel: the word or sentence is spoken, never written, until the round is over. */
  listening: {
    replay: "REPLAY",
    replayAria: "Hear it again",
    slower: "SLOWER",
    slowerAria: "Hear it again, slower",
    /** EASY's four meanings to pick from (#1250), and HOW TO PLAY's step for them. */
    meaningPicksLabel: "Pick what it means",
    /** BUILD (#839): the sentence as built so far, and the tile that takes the last word back. */
    builtLabel: "The sentence you built",
    undo: "UNDO",
    undoAria: "Take back the last word",
  },
  /** Dance-off, Listening as an arcade game (#827, the app's #1118): Boom the boombox calls, and a note hops along the lane to Stik on the beat. */
  danceOff: {
    /** HOW TO PLAY's steps by difficulty (#1250): what is said, only once at HARD, and building a sentence from its tiles. */
    howTo: {
      word: "A word is spoken",
      wordOnce: "A word is spoken, only once",
      sentence: "A sentence is spoken",
      sentenceOnce: "A sentence is spoken, only once",
      build: "Build it from its words",
    },
    combo: "COMBO ×{n}",
    comboLost: "COMBO LOST",
    /** The beat: the round's 16 beats fit its fuse. */
    bpm: "♪ {bpm} BPM",
    /** Over Stik's head after an answer. */
    point: "POINT!",
    miss: "MISS",
    late: "LATE",
    /** Under the answer after a right answer: its points, times the combo once there is one. */
    right: "RIGHT",
    points: "{combo, plural, =1 {+{base}} other {+{base} × {combo}}}",
    /** Under the answer after a miss, before what was said: "MISS · it was bailar". */
    itWas: "it was",
    /** The STAGE band's second line: the beat before and after. */
    fasterBeat: "FASTER BEAT · {from} → {to} BPM",
    /** The STAGE band's second line once the beat is at its fastest. */
    sameBeat: "{bpm} BPM",
    /** Game over's result, in place of the score. */
    result: "SCORE {score} · STAGE {stage}",
    resultBeat: "BEST COMBO ×{combo} · {bpm} BPM",
    /** The phone app's HOW TO PLAY rule, in place of `minigameInfo.listening.rule`: the same, with no keys. */
    appRule:
      "Press REPLAY to hear it again and SLOWER to hear it slower. At HARD it is said only once. The note sets off once it has been said and reaches Stik in 16 beats; each stage the beat gets faster.",
  },
  /** Numbers: a time, a date, a sum, a price or a count heard and typed in digits. */
  numbers: {
    kinds: {
      time: "TIME",
      date: "DATE",
      sum: "SUM",
      price: "PRICE",
      count: "COUNT",
    },
    /** The ticket's question for each kind (round 63, `Tk63Tickets`). */
    asks: {
      time: "WHICH TRAIN?",
      date: "WHICH DAY?",
      sum: "WHAT'S THE TOTAL?",
      price: "HOW MUCH DID THEY PAY?",
      count: "HOW MANY TICKETS?",
    },
    replayAria: {
      time: "Replay the time",
      date: "Replay the date",
      sum: "Replay the sum",
      price: "Replay the price",
      count: "Replay the count",
    },
    answerLabel: {
      time: "The time, hours then minutes",
      date: "The date, day then month",
      sum: "The answer",
      price: "The price",
      count: "How many",
    },
    right: "Right",
    wrong: "Wrong, it was {answer}",
    previewAria: "A time heard and typed in digits",
    /** Ticket office's scene and ticket (round 63). */
    ticket: "TICKET",
    ticketNo: "№ {n}",
    readyAsk: "ANSWER WHAT THEY ASK FOR",
    /** A COUNT's sign before its box: how many tickets. */
    times: "×",
    paid: "PAID ✓",
    void: "VOID",
    itWas: "IT WAS <b>{answer}</b>",
    rushHour: "RUSH HOUR",
    rushHourLine: "STAGE {stage} · LESS PATIENCE",
    result: "SCORE {score} · SERVED {served}",
    noTicket: "NO TICKET · {n}",
    served: "SERVED · {n}",
    /** HOW TO PLAY's second step at EASY, in place of `minigameInfo.numbers.steps.1`, as its answers are picked (#1248). */
    pickStep: "Pick its answer from the four on the ticket",
    /** HOW TO PLAY's first step at HARD, in place of `minigameInfo.numbers.steps.0`, as the traveller is only heard (#1248). */
    hardAskStep:
      "A traveller says a time, a date, a sum, a price or a count, with no words shown",
    /** The iPhone's key under the answer boxes, as its number pad has no return key: it answers. */
    appDone: "DONE",
    /** The phone app's HOW TO PLAY rule, in place of `minigameInfo.numbers.rule`: the same, with no keys. */
    appRule:
      "Times take either clock: 3:45 in the afternoon is 03:45 or 15:45. Dates take either order: 4 December is 04/12 or 12/04. A sum, a price or a count is one whole number. You can hear it again, or slower.",
  },
  /** An arcade game's HUD (#821): the stage over the score, in the stage bar's place, and Ticket office's combo beside it. */
  arcade: {
    stage: "STAGE {stage}",
    combo: "×{n}",
    comboAria: "Combo {n}",
  },
  /** Typing race, played as Avalanche run: the text typed until the snow catches Stik, and its run's result. */
  race: {
    textLabel: "Text to type",
    inputLabel: "Type the text",
    /** Avalanche run's HUD clock, counting up from GO (#923). */
    timeSurvivedAria:
      "Time survived {n, plural, one {# second} other {# seconds}}",
    wpm: "WPM",
    wpmAria: "{n, plural, one {# word} other {# words}} per minute",
    accuracy: "{n}%",
    accuracyAria: "Accuracy {n} percent",
    best: "BEST {n} WPM",
    result: "{wpm} WPM · {accuracy}%",
    words: "{n} WORDS",
    oneWord: "1 WORD",
    /** Avalanche run's game over: how long the run lasted before the snow caught Stik, as m:ss. */
    lasted: "LASTED {time}",
    previewAria: "Words typed against the clock",
    spaceKey: "SPACE",
    /** Game over when the snow wave caught Stik, which ends the run. */
    caught: "CAUGHT",
    /** Over the scene as the wave reaches Stik. */
    caughtPop: "CAUGHT!",
    /** The band at a checkpoint, every 20 seconds of the run. */
    steeper: "STEEPER!",
    checkpoint: "CHECKPOINT {n} · THE SNOW SPEEDS UP",
    /** Avalanche run's lead meter (#940): a pip for each word Stik is ahead of the snow. */
    leadAria: "Lead {n} of {max} words",
    /** Over Stik for each word typed right. */
    plusOne: "+1",
    /** The chip for 5, 10… words typed right in a row. */
    streak: "×{n} STREAK",
  },
  matchBoardLabel: "Tiles to pair",
  inputLabel: "Your answer",
  /** Under the answer input: the answer was typed with none of its language's letters, so it wasn't sent. */
  switchKeyboard: "Switch to your {language} keyboard",
  /** The one-time tip before the first game typed in a language with a keyboard of its own. */
  keyboardTip: {
    title: "{language} keyboard",
    lead: "Answers here are typed in {language}. Add its keyboard once:",
    iphone: "iPhone / iPad",
    iphoneSteps:
      "Settings > General > Keyboard > Keyboards > Add New Keyboard > {keyboard}",
    android: "Android",
    androidSteps: "Gboard > Settings > Languages > Add keyboard > {keyboard}",
    switchKeys: "Switch with the globe key.",
    close: "Close",
    done: "GOT IT",
  },
  correct: "CORRECT",
  wrong: "THE ANSWER WAS",
  tooSlow: "TOO SLOW · IT WAS",
  stageUp: "STAGE {stage}",
  comeback: "COMEBACK",
  gameOver: "GAME OVER",
  /** At game over, after a run with misses (#925): study mode on the {n} words missed. */
  studyMissed: "STUDY MISSED ({n})",
  finalScore: "SCORE {score}",
  newBest: "NEW BEST!",
  /** At game over, in place of NEW BEST!, when the account's game didn't reach the server; TRY AGAIN is beside it. */
  gameNotSaved: "This game wasn't saved.",
  toReview: "TO REVIEW",
  youAnswered: "You answered",
  tooSlowShort: "TOO SLOW",
  /** Matching pairs: the band when a board's fuse runs out. */
  timeUp: "TIME UP",
  pointsLabel: "+{points}",
  heartsAria: "{who}: {n} of {max} hearts",
  stageProgressAria:
    "Stage {stage}: {n} of {max} right answers to the next stage",
  timeLeftAria: "Time left",
  menuAria: "Back to the menu",
  /** An error or 404 page's way back to the hub. */
  backToMenu: "BACK TO MENU",
  /** The language step, the hub, the area screens and the top bar they share. */
  nav: {
    languageHeading: "WHAT ARE YOU LEARNING?",
    languagesLabel: "Language",
    continue: "CONTINUE",
    /** The `/language` page's title. */
    languagePageTitle: "Choose a language",
    /** The hub's logo link; starts with the visible name (WCAG 2.5.3). */
    logoAria: "{game}: choose another language",
    /** The top bar's back button, after a "<"; on a phone the "<" alone. */
    back: "BACK",
    backAria: "Back",
    /** A game's BACK during a round or at game over, which goes to its ready screen (#1175). */
    backToReadyAria: "Back to the ready screen",
    /** The hub's cards, one per area. */
    areasLabel: "Areas",
    arcade: "ARCADE",
    /** The ARCADE page's title. */
    arcadeTitle: "Arcade",
    story: "STORY",
    /** A page's skeleton, for screen readers while the page loads. */
    loading: "LOADING…",
  },
  /** The ARCADE page (`/arcade`, #823, round 64 option B): every game as an equal card. */
  arcadePage: {
    listLabel: "Arcade games",
    /** Each card's line, by game. */
    lines: {
      wordbies: "Knock out the word monsters before they reach Stik.",
      "typing-race": "Type fast to keep Stik ahead of the snow.",
      listening: "Answer what Boom calls before the beat reaches Stik.",
      numbers: "Give travellers the times, dates and fares they ask for.",
      "letter-soup": "Find the words hiding in the soup.",
      "red-pen": "Tap the wrong word in the sentence.",
      "road-signs": "Read the word on the sign before it's gone.",
    },
    /** The line of a spoken game's card when the device has no voice for the language; the card is dimmed. */
    noVoice: "No {language} voice on this device.",
    /** The headphones mark's name for screen readers, on a spoken game's card and ready screen (#1036). */
    needsSound: "Needs sound",
    best: "BEST",
    /** Avalanche run's best on its ARCADE tile, where the number stands where the other tiles have theirs: the unit alone. */
    bestUnit: "WPM",
    /** Under the cards on a desktop. */
    keys: "<k>1–{n}</k> open a game · <k>← → ↑ ↓</k> move · <k>ENTER</k> opens it.",
  },
  /** A game's settings on its ready screen (#823, round 64 look E): one chip per setting under START. */
  readyChips: {
    label: "Settings",
    /** The difficulty chip's name for screen readers: the setting, its value, and that a press changes it. */
    chipAria: "{label}: {value}. Press to change.",
    /** The chip that opens HOW TO PLAY. */
    howToAria: "How to play",
    /** START's key tag on a desktop (#859). */
    enterKey: "ENTER",
    /** Wordbies' language chip (#1252): the language answered in. */
    languageLabel: "Answer in",
    /** The × on Avalanche run's grammar point chip (#1031), which goes back to the player's own settings: the point's form and name. */
    grammarClear: "Stop playing only {form} {name}",
  },
  /** Wordbies (#595): word monsters walk at Stik; answer their words' translations to knock them out. */
  wordbies: {
    /** The page title. */
    title: "Wordbies",
    name: "WORDBIES",
    backAria: "Back to Arcade",
    /** HOW TO PLAY, from the ? chip on the ready screen (#823). */
    howTo: {
      steps: [
        "A Wordbie walks in with a word on its tag",
        "Answer with its translation before it reaches Stik",
        "Wait and its tag fills in, a letter at a time; then it scores nothing",
      ],
      /** Step 2 on EASY, which picks from four (#1252). */
      pickStep: "Pick its translation from four before it reaches Stik",
      rule: "A Wordbie that reaches Stik breaks a heart. Each wave is bigger and faster.",
    },
    wave: "WAVE {n}",
    /** The band as a wave sets off: how many it sends. */
    waveLine: "{n} WORDBIES · FASTER",
    waveBarAria: "{n} of {max} Wordbies in this wave knocked out",
    /** Beside the input while a wrong answer locks it. */
    locked: "LOCKED",
    picksLabel: "Pick the answer for the closest Wordbie",
    /** The button beside the input that sends the answer, as Enter does; its name for screen readers. */
    enterKey: "ENTER ↵",
    enterAria: "Send answer",
    result: "SCORE {score} · WAVE {wave}",
    gotThrough: "GOT THROUGH · {n}",
    /** Game over's folded list of the words the player knocked out this run. */
    knockedOut: "KNOCKED OUT · {n}",
    /** The scene, for screen readers: the words walking at Stik, closest first. */
    sceneAria: "Wordbies walking at Stik",
  },
  /** Letter soup (#1290): find the words hiding in a pot of letters. */
  letterSoup: {
    /** The page title. */
    title: "Letter soup",
    name: "LETTER SOUP",
    /** HOW TO PLAY, from the ? chip on the ready screen: step 1 by what the difficulty's clue shows, and how its words run. */
    howTo: {
      stepRead: "Read the clue and recall the word",
      stepReadEasy: "Read the clue: the word and what it means",
      stepFirst: "Press the word's first letter in the pot",
      stepLast: "Then its last letter: the word is found",
      rule: "Find every word before the flames go out, or a heart breaks. A wrong pick costs nothing.",
      ways: "Words read across or down.",
      waysHard: "Words read across, down or diagonally down.",
    },
    /** The HUD's bowl, and the band as a bowl is cleared. */
    bowl: "BOWL {n}",
    potAria: "Pot of letters, {side} by {side}",
    /** A letter of the pot for screen readers, by how it looks (`cellLook`). */
    cellAria:
      "{letter}, row {row}, column {column}{look, select, held {, held} found {, found} left {, not found} other {}}",
    timeAria: "Time left: {n} of {max} flames",
    cluesLabel: "Clues",
    /** A clue's tick and cross, for screen readers. */
    clueFound: "Found",
    clueLeft: "Not found",
    result: "SCORE {score} · {bowls, plural, one {# BOWL} other {# BOWLS}}",
    leftInPot: "LEFT IN THE POT · {n}",
    /** Game over's folded list of the words found this run. */
    found: "FOUND · {n}",
  },
  /** Red pen (#1308): a sentence with one wrong word is chalked on a classroom board, and the player taps it, or ALL GOOD when nothing is wrong. */
  redPen: {
    /** The page title. */
    title: "Red pen",
    /** HOW TO PLAY, from the ? chip on the ready screen: step 2 without ALL GOOD on EASY, step 3 on HARD only. */
    howTo: {
      stepRead: "Read the sentence and what it means",
      stepTap: "Tap the word that is wrong, or ALL GOOD if none is",
      stepTapEasy: "Tap the word that is wrong",
      stepFix: "Then pick the right one",
      rule: "A wrong tap, a wrong fix or running out of time breaks a heart.",
    },
    /** The button under the board: nothing in the sentence is wrong. Also what the player gave, struck, in TO REVIEW. */
    allGood: "ALL GOOD",
    /** The sentence's tiles, for screen readers. */
    sentenceAria: "The sentence, word by word",
    /** Before the right form over the ringed tile, for screen readers. */
    shouldBe: "should be",
    /** The cross on a tile tapped wrongly, for screen readers. */
    youTapped: "your tap, not the mistake",
    /** The tick stamped on a right sentence, for screen readers. */
    nothingWrong: "Nothing was wrong",
    /** HARD's three options under the board, for screen readers. */
    fixAria: "Pick the right one",
    /** Game over's result, in place of the score. */
    result: "SCORE {score} · STAGE {stage}",
  },
  /** Road signs (#1318): a word on a sign that is gone before its four meanings show. */
  roadSigns: {
    /** The page title. */
    title: "Road signs",
    /** HOW TO PLAY, from the ? chip on the ready screen: the HARD steps are for its two signs. */
    howTo: {
      stepRead: "Read the sign before it's gone",
      stepReadHard: "Read both signs before they're gone",
      stepPick: "Pick what it said",
      stepPickHard: "Pick what the first said, then the second",
      stepFaster: "The signs get faster each stage",
      rule: "A wrong pick or running out of time breaks a heart.",
      ruleHard:
        "A round with a wrong pick or a time-out breaks one heart, never two.",
    },
    /** The scene's chip: the sign time now, in seconds as the interface language writes them (1.36). */
    signTime: "{seconds} S",
    signTimeAria: "Each sign stands for {seconds} seconds",
    /** HARD: the tag over the answers, naming the sign they are for. */
    first: "1ST",
    second: "2ND",
    /** The four answers, for screen readers. */
    answersAria: "What the sign said",
    /** Game over's result, in place of the score. */
    result: "SCORE {score} · STAGE {stage}",
    /** Game over: the shortest sign time of a sign read right this run. */
    fastest: "FASTEST SIGN {seconds} S",
  },
  /** The daily challenge: its hub card, its duel and its game over. */
  daily: {
    /** The hub card's name, the duel's name and its tag in the HUD. */
    tag: "DAILY",
    /** The page title of `/daily`. */
    title: "Daily challenge",
    /** The quiz's top bar: the item on screen of the day's set. */
    itemCount: "{n} / {total}",
    itemAria: "Item {n} of {total}",
    /** The squares under the HUD: how many of the day's items were asked so far. */
    askedAria: "{n} of {total} asked",
    /** The end of a run, in place of GAME OVER. */
    done: "DAILY DONE",
    /** The end's small squares and their count: items right of the day's set. */
    rightAria: "{n} of {total} right",
    count: "{n}/{total}",
    /** The streak's day: at the end beside the flame, and the hub's DAILY badge (#823). */
    day: "DAY {n}",
    /** DAILY DONE's label under the count, and under it for all five right. */
    right: "RIGHT",
    perfect: "PERFECT!",
    /** The streak card offline, when the streak can't load (round 69). */
    dayNone: "DAY –",
    offline: "OFFLINE · NO STREAK THIS TIME",
    /** Under the streak card: the time left until the next UTC day's daily. */
    nextIn: "NEXT DAILY IN {hours}H {minutes}M",
    /** In TO REVIEW's place when every item was right. */
    allRight: "ALL {n} RIGHT · NOTHING TO REVIEW",
    /** A run that asked every item but ended after the day changed. */
    dayChanged:
      "The day changed before you finished, so this run didn't count.",
    /** The learn screen (round 60, option A): today's items before the quiz. */
    learn: {
      title: "TODAY'S {n}",
      /** How many of each kind are in today's set, joined with " · " and then the day. */
      phrases: "{n, plural, one {# phrase} other {# phrases}}",
      words: "{n, plural, one {# word} other {# words}}",
      /** The streak in the top bar; on a phone just its number. */
      streak: "{n} DAY STREAK",
      streakAria: "{n} day streak",
      playAll: "PLAY ALL",
      listAria: "Today's phrases and words",
      /** A row's speaker button. */
      sayAria: "Say {text}",
      then: "Then a quick quiz: pick what each one means.",
      startQuiz: "START QUIZ",
      date: "{weekday} {day} {month}",
    },
    /** The tag on a learn screen row and over a quiz round's prompt. */
    kind: { phrase: "PHRASE", word: "WORD" },
    /** The quiz round's speaker beside the prompt. */
    hearAgain: "Hear it again",
    /** The quiz's four meanings. */
    choicesAria: "Pick what it means",
  },
  /** Daily training (#1436): ten minutes on what the player gets wrong. */
  training: {
    /** The browser tab's title. */
    pageTitle: "Training",
    /** The hub's card and the screen's title strip. */
    title: "TRAINING",
    /** The hub card's padlock, for screen readers. */
    locked: "Locked",
    done: "TRAINING DONE",
    /** After the big number of words right: {n} is how many were asked. */
    ofRight: "OF {n, number} RIGHT",
    /** Before the trouble words the player got right this time. */
    rightAtLast: "RIGHT AT LAST",
  },
  /**
   * Stik the stats coach: the hub and game over tips and their buttons.
   * {word} is a pack word, {n} a count, {game} a minigame's name.
   */
  coach: {
    guest: "Sign in and I'll keep your stats.",
    signIn: "SIGN IN",
    welcome: "Learn a few words and I'll start your stats.",
    /** To a guest with no lesson done in the course (#1343): no stats promised, as a guest keeps none. */
    firstWords: "Learn your first five words.",
    play: "PLAY",
    missed: "You've missed {word} {n} times this week.",
    missedOnce: "You've missed {word} once this week.",
    streak: "Keep your {n}-day streak: play today's daily.",
    streakOne: "Keep your streak going: play today's daily.",
    playDaily: "PLAY DAILY",
    best: "Your best in {game} is {n}. Can you beat it?",
    nudge: "Play a few rounds and I'll find you something to work on.",
    /** Got it down: {n} is how many words came off the missed list this week. */
    gotDown:
      "You've got {word} down. {n} words off your missed list this week!",
    gotDownOne:
      "You've got {word} down. That's off your missed list this week!",
    untried: "You haven't tried {game} yet.",
    tryIt: "TRY IT",
    /** Weaker direction: {language} is the pack's target language. */
    weakerToTarget:
      "You read {language} well, but recalling it is harder. Try meaning → word.",
    weakerToBase:
      "You recall {language} well, but reading it is harder. Try word → meaning.",
    /** Slow word: {n} is the median seconds the player takes to answer it right. */
    slow: "You know {word}, but it takes you {n} seconds. Quick rounds will speed it up.",
    /** Game over: {n} is the most right answers in a row this game. */
    overBest: "Your best game yet, with {n} right in a row.",
    overBestShort: "Your best game yet!",
    /** A daily challenge that counted: {right} of {total} right, day {n} of the streak. */
    overDaily: "{right} out of {total}. That's day {n} of your streak.",
    overMissedAgain: "{word} tripped you up again. It's in your practice list.",
    overMissed: "{word} got away this time. It's in your practice list now.",
    overGeneral: "Every round you play is saved in your Wordbook.",
    /** A game that keeps no word history (Ticket office): nothing goes to the Wordbook. */
    overUnkept: "Play again to beat your best.",
    overGuestMissed:
      "{word} got away this time. Sign in and I'll keep it in your practice list.",
  },
  /** The error page, when a page or an action fails (offline, or the server broke). */
  error: {
    title: "Something went wrong",
    body: "Check your connection and try again.",
  },
  /** The 404 page, for a URL that isn't one of the game's pages. */
  notFound: {
    title: "404",
    body: "This page could not be found.",
    /** The browser tab's title; the screen itself says `title`. */
    pageTitle: "Page not found",
  },
  title: {
    close: "Close",
    howTo: "HOW TO PLAY",
  },
  minigameInfo: {
    "word-strike": {
      steps: [
        "A word appears",
        "Type it in {language} and press Enter before time runs out",
        "A right answer fills the stage bar. Wrong or too slow breaks a heart",
      ],
      rule: "Switch the direction to practise both ways.",
    },
    "gap-guard": {
      steps: [
        "A sentence is missing one piece",
        "Pick the missing piece, or press 1, 2 or 3",
        "A right answer fills the stage bar. Wrong or too slow breaks a heart",
      ],
      rule: "",
    },
    "multiple-choice": {
      steps: [
        "A word or its meaning appears",
        "Pick the right answer, or press 1, 2, 3 or 4",
        "A right answer fills the stage bar. Wrong or too slow breaks a heart",
      ],
      rule: "Each round asks one way round or the other, picked at random.",
    },
    "sentence-building": {
      steps: [
        "A sentence appears, with its words shuffled below",
        "Tap the words in order, or press Enter on one. Backspace takes the last back",
        "Press CHECK. A right order fills the stage bar. Wrong or too slow breaks a heart",
      ],
      rule: "Sentences have 3 to 8 words.",
    },
    "matching-pairs": {
      steps: [
        "Tap a word, or a meaning",
        "Tap the tile it pairs with",
        "Clear the board before time runs out. A wrong pair or no time breaks a heart",
      ],
      rule: "The time is for the whole board, and each new board gives you a little less. Clearing a board is a stage.",
    },
    "typing-race": {
      /** Avalanche run's, on the web (#863) and in the mobile app (#1187). The rule's {seconds} is the time between checkpoints (`AVALANCHE.checkpointEveryMs`). */
      steps: [
        "Type the sentences as fast as you can",
        "Space moves on to the next word, even with a mistake",
        "Right words keep Stik ahead of the snow. If it catches him, the run ends",
      ],
      rule: "The run lasts until the snow catches Stik. Every {seconds} seconds the slope gets steeper and the snow speeds up. Accents, capitals and punctuation must match. EASY has short sentences and slow snow, HARD long sentences and fast snow.",
    },
    listening: {
      steps: [
        "A word or a sentence is spoken",
        "Answer what you hear: type it, pick it or build it",
        "Answer before the note reaches Stik. Wrong or too late breaks a heart",
      ],
      rule: "Press the speaker to hear it again and the snail to hear it slower, or Space and S. At HARD it is said only once. The note sets off once it has been said and reaches Stik in 16 beats; each stage the beat gets faster.",
    },
    numbers: {
      steps: [
        "A traveller asks for a time, a date, a sum, a price or a count",
        "Type its digits onto the ticket",
        "Right prints the ticket. Wrong or too slow breaks a heart",
      ],
      rule: "Times take either clock: 3:45 in the afternoon is 03:45 or 15:45. Dates take either order: 4 December is 04/12 or 12/04. A sum, a price or a count is one whole number. You can hear it again, or slower: Space says it again while the ticket is empty, and S always says it slower.",
    },
  } satisfies Record<
    MinigameId,
    {
      steps: readonly [string, string, string];
      /** The minigame's own rule under the duel's; empty for none. */
      rule: string;
    }
  >,
  /** An arcade game's rules, under its round minigame's own: it shows STAGE n beside the score, not a stage bar. */
  sharedRules: {
    combo: "Right answers in a row build a combo: up to {cap}× points.",
    stages:
      "Get {hearts} right to reach the next stage. Each stage gives you a little less time to answer.",
  },
  creditsLabel: "Word data:",
  sound: {
    buttonAria: "Sound effects",
    on: "Sound on",
    off: "Sound off",
    /** The account menu's SOUND row and its ON / OFF switch. */
    menu: "SOUND",
    menuOn: "ON",
    menuOff: "OFF",
  },
  account: {
    signIn: "SIGN IN",
    /** The top bar's SIGN IN from tablet up, and the guest menu's SIGN IN row on a phone. */
    signInAria: "Sign in",
    /** A guest's top bar corner on a phone: one button opening SOUND, LANGUAGE and SIGN IN. */
    guestMenuAria: "Menu: sound, language and sign in",
    panelTitle: "SIGN IN",
    panelBody:
      "Keep your best scores and word history on any device. You don't need an account to play.",
    /** The mobile app's sign-in body: the app has no guests (ADR 0008), so it never says play needs no account. */
    appPanelBody: "Keep your best scores and word history on any device.",
    continueWith: "CONTINUE WITH {provider}",
    /** The mobile app's Apple and Google buttons, worded and cased as each brand's guidelines ask. */
    signInWith: "Sign in with {provider}",
    providers: {
      google: "Google",
      apple: "Apple",
    },
    /** The email and password part, under the providers (#699). */
    email: {
      or: "or",
      email: "EMAIL",
      password: "PASSWORD",
      newPassword: "NEW PASSWORD",
      /** Email and password inside a sentence, as a sign-in method. */
      methodName: "Email",
      /** The panel's title in each state; SIGN IN is `panelTitle`. */
      titles: {
        signUp: "CREATE ACCOUNT",
        forgot: "FORGOT PASSWORD?",
        reset: "CHOOSE A NEW PASSWORD",
      },
      signIn: "SIGN IN",
      createAccount: "CREATE ACCOUNT",
      forgot: "FORGOT PASSWORD?",
      sendLink: "SEND LINK",
      save: "SAVE",
      /** The line under the form after a request (`EmailNotice`). */
      notices: {
        checkEmail: "Check your email: we've sent a link to confirm it.",
        linkSent: "If that email has an account, we've sent a link.",
        passwordSaved: "Password saved. Sign in with it.",
        wrong: "That email and password don't match.",
        confirmFirst:
          "Confirm your email first: we've sent the link again. Check your email.",
        tooShort: "Use at least 8 characters.",
        tooLong: "That password is too long.",
        badEmail: "That isn't an email address.",
        noPassword: "Type a password.",
        linkExpired: "That link has run out. Send a new one.",
        failed: "That didn't work. Try again.",
      },
    },
    keepGuest: "KEEP PLAYING AS A GUEST",
    signInFailed: "Sign-in didn't start. Try again, or pick another option.",
    accountAria: "Account: {name}",
    signInMethods: "SIGN-IN METHODS",
    /** The account page's email and password row; the address is shown beside it. */
    emailMethod: "EMAIL",
    linked: "LINKED",
    link: "LINK",
    linkAria: "Link {provider}",
    linkTaken:
      "That {provider} sign-in already has its own account, so it can't be linked to this one.",
    linkFailed: "Linking {provider} didn't work. Try again.",
    unlink: "UNLINK",
    unlinkAria: "Unlink {provider}",
    unlinkFailed: "Unlinking {provider} didn't work. Try again.",
    /** Better Auth's fresh-session check refused: the session is over a day old. */
    unlinkSignInAgain:
      "For safety, sign out and sign in again, then unlink {provider}.",
    /** The account menu's shortcuts, under the account's name. */
    menu: {
      dailyDone: "DONE",
      dailyDoneAria: "Daily: done for today",
      language: "LANGUAGE",
      account: "ACCOUNT",
      /** The mobile app's ABOUT: the version, and links to the web's Credits, Privacy Policy and Terms. */
      about: "ABOUT",
      /** Opens the feedback form (`feedback`). */
      feedback: "SEND FEEDBACK",
    },
    /** I SPEAK's dialog: the language the player speaks, which their courses are for. Its button on the language step names the language in its own words (#1219). */
    playerLang: {
      title: "I SPEAK",
      buttonAria: "I speak: {language}. Change",
      label: "The language you speak",
      cancel: "CANCEL",
      save: "SAVE",
      saving: "SAVING…",
      failed: "Your language wasn't saved. Try again.",
    },
    /** The mobile app's daily reminder (#521): the account page's switch, the notification's text and its Android channel's name in Settings. */
    reminder: {
      title: "NOTIFICATIONS",
      body: "Today's daily is waiting. Keep your streak going!",
      channel: "Daily reminder",
    },
    /** The account page, when OFFLINE PLAY couldn't be turned on or off (the phone app). */
    offlinePlayFailed: "That didn't work. Try again.",
    /** The account page, `/account`. */
    page: {
      title: "ACCOUNT",
      /** The browser tab's title. */
      pageTitle: "Account",
      settingsAria: "Account settings",
    },
    /** The mobile app's ABOUT dialog; {version} is the app's version. */
    about: {
      version: "VERSION {version}",
      credits: "CREDITS",
      privacy: "PRIVACY POLICY",
      terms: "TERMS",
      close: "CLOSE",
    },
    signOut: "SIGN OUT",
    signOutFailed: "Signing out didn't work. Try again.",
    /** The account page's USERNAME, and the dialog that changes it. */
    username: {
      title: "USERNAME",
      change: "CHANGE",
      changeAria: "Change username",
      label: "Username",
      cancel: "CANCEL",
      save: "SAVE",
      saving: "SAVING…",
      problems: {
        short: "At least 3 characters.",
        long: "16 characters at most.",
        characters: "Use only letters A–Z, digits, spaces, - and _.",
        spaces: "No space at the start or end.",
        blocked: "That name isn't allowed. Try another.",
        taken: "Already taken. Try another.",
        failed: "Your username wasn't saved. Try again.",
      },
    },
    /** The account page's last button, and the dialog it opens. */
    delete: {
      button: "DELETE ACCOUNT",
      title: "DELETE YOUR ACCOUNT?",
      body: "This removes your scores, streak and Wordbook stats for good.",
      cancel: "CANCEL",
      confirm: "DELETE ACCOUNT",
      deleting: "DELETING…",
      failed: "Your account wasn't deleted. Try again.",
      /** Better Auth's fresh-session check refused: the session is over a day old. */
      signInAgain:
        "For safety, sign out and sign in again, then delete your account.",
    },
  },
  /** The premium screen and its row in the account menu (#1434). */
  premium: {
    title: "PREMIUM",
    /** The browser tab's title. */
    pageTitle: "Premium",
    featuresAria: "What premium has",
    /** What premium has: each feature's name, and what it means for the player. */
    features: {
      noAds: { name: "NO ADS", body: "Nothing between your games" },
      dailyTraining: {
        name: "DAILY TRAINING",
        body: "10 minutes on what you get wrong",
      },
      weeklyReport: {
        name: "WEEKLY REPORT",
        body: "What improved, what slipped, what's next",
      },
      fullerStats: {
        name: "FULLER STATS",
        body: "All time, speed and weak spots",
      },
      extraStories: { name: "EXTRA STORIES", body: "New ones every month" },
      offlinePlay: { name: "OFFLINE PLAY", body: "Play anywhere, sync later" },
      memorySettings: {
        name: "MEMORY SETTINGS",
        body: "Choose how hard reviews push you",
      },
    },
    plansAria: "Choose a plan",
    yearly: "YEARLY",
    monthly: "MONTHLY",
    /** The badge on YEARLY. */
    bestValue: "BEST VALUE",
    perYear: "{price} a year",
    perMonth: "{price} a month",
    /** Under MONTHLY's price, which stands alone above it. */
    aMonth: "a month",
    tryFree: "TRY {days} DAYS FREE",
    /** The gold button once the account has had its free trial. */
    getPremium: "GET PREMIUM",
    /** The line under the button for the picked plan: with the free trial, and once it is used. */
    terms: {
      trial: {
        yearly: "Free for {days} days, then {price} a year until you cancel.",
        monthly: "Free for {days} days, then {price} a month until you cancel.",
      },
      noTrial: {
        yearly: "{price} a year. Renews until you cancel.",
        monthly: "{price} a month. Renews until you cancel.",
      },
    },
    /** The mobile app's: finds a subscription already paid for in the store. */
    restore: "Restore purchase",
    yourPlan: "YOUR PLAN",
    price: "PRICE",
    /** Before the day of the next payment, or, cancelled, the day premium ends. */
    renews: "RENEWS",
    ends: "ENDS",
    paidThrough: "PAID THROUGH",
    stores: {
      apple: "App Store",
      google: "Google Play",
      web: "Website",
    },
    manage: "MANAGE",
  },
  /**
   * Sentry's User Feedback form, opened from the account menu (ADR 0020).
   * Sentry reads these once when it starts, so they come from here, not a hook.
   */
  feedback: {
    formTitle: "SEND FEEDBACK",
    messageLabel: "What happened, or what's your idea?",
    messagePlaceholder: "A bug, an idea or something else",
    isRequiredLabel: "(required)",
    submit: "SEND",
    cancel: "CANCEL",
    success: "Thanks! Your feedback was sent.",
    /** The screenshot button and its editor's tools. */
    addScreenshot: "ADD A SCREENSHOT",
    removeScreenshot: "REMOVE SCREENSHOT",
    confirm: "CONFIRM",
    highlight: "HIGHLIGHT",
    hide: "HIDE",
    removeHighlight: "REMOVE",
    errors: {
      emptyMessage: "Write a message first.",
      noClient: "Feedback can't be sent right now.",
      timeout: "We couldn't tell whether your feedback was sent.",
      forbidden: "Your feedback couldn't be sent from this site.",
      generic:
        "Your feedback couldn't be sent. Check your connection, or turn off an ad blocker, and try again.",
      /** The mobile app's error alert: its title, and its message when sending fails. */
      title: "NOT SENT",
      appGeneric: "Your feedback couldn't be sent. Try again.",
    },
  },
  /** The emails the server sends (plain text, English only, ADR 0037). */
  emails: {
    confirm: {
      subject: "Confirm your email for {game}",
      body: "Open this link to confirm your email and sign in to {game}:\n\n{link}\n\nIf you didn't make an account, you can ignore this email.",
    },
    reset: {
      subject: "Choose a new {game} password",
      body: "Open this link to choose a new password for {game}:\n\n{link}\n\nIf you didn't ask for one, you can ignore this email.",
    },
    /** Someone made an account with an email that already has one (Better Auth tells only its owner). */
    existing: {
      subject: "You already have a {game} account",
      body: "Someone, maybe you, tried to make a {game} account with this email, but it already has one. Sign in the way you did before, or use FORGOT PASSWORD? on the sign-in panel to add a password:\n\n{link}\n\nIf it wasn't you, you can ignore this email.",
    },
  },
  /** Study mode at `/study/session` (#764, round 58 option A · Deck shelf): the study sets as decks, then flashcard sessions. */
  study: {
    pageTitle: "Study",
    /** The options board's title (#1344), as the Wordbook's button that opens it. */
    practise: "PRACTISE",
    /** A session's title strip: STUDY and the study set. */
    sessionTitle: "STUDY · {set}",
    /** The Wordbook's game filter and BY GAME rows name flashcard answers so. */
    flashcards: "Flashcards",
    /** The top bar's icon button that downloads every Wordbook item as an Anki deck (.apkg): its name and tooltip. */
    ankiExport: "Export to Anki",
    /** The export button's name while the deck is being made. */
    ankiExporting: "Exporting to Anki…",
    /** The disabled export button's name for an account with no Wordbook items yet. */
    ankiExportNone: "Export to Anki: no words yet",
    ankiExportError:
      "Couldn't make the Anki deck. Check your connection and try again.",
    sets: {
      due: "DUE",
      new: "NEW WORDS",
      trouble: "TROUBLE WORDS",
      learning: "LEARNING",
      justMet: "JUST MET",
      solid: "SOLID",
      scene: "SCENE",
      missed: "LAST GAME",
      mixed: "MIXED UP",
      slow: "RIGHT BUT SLOW",
    },
    /** The options board (#1415, round 79 option A): a line per setting, each named by its label; `title` and `session` are heard, not shown. */
    board: {
      title: "Study options",
      deck: "DECK",
      topic: "TOPIC",
      level: "LEVEL",
      direction: "DIRECTION",
      size: "SIZE",
      type: "TYPE",
      /** DIRECTION's single ways: {from} and {to} are language codes (KO → EN). */
      way: "{from} → {to}",
      both: "BOTH",
      session: "YOUR SESSION",
      /** About how long the session takes at the account's average answer time. */
      minutes: "ABOUT {min, number} MIN",
      nothing: "NOTHING TO STUDY",
    },
    /** MISSED's set name: {game} is the game the words were missed in (Avalanche run, the daily challenge). */
    missedIn: "Missed in {game}",
    missedInDaily: "the daily challenge",
    study: "STUDY",
    studyCount: "STUDY {n}",
    guestTitle: "STUDY YOUR WORDS",
    guestBody:
      "Sign in to study the cards that are due and new words from the pack, as flashcards or as a game. You can still play as a guest.",
    backAria: "Back to the study screen",
    loadFailed: "Couldn't load the cards. Check your connection and try again.",
    /** The session's card count in the top bar, and its progress steps. */
    count: "{n} / {total}",
    countAria: "Card {n} of {total}",
    stepsAria: "{n} of {total} cards",
    answer: "ANSWER",
    flip: "FLIP",
    space: "SPACE",
    /** {prompt} is the card's front. */
    flipAria: "{prompt}. Flip the card",
    rateGroup: "How well did you know it?",
    ratings: { again: "AGAIN", hard: "HARD", good: "GOOD", easy: "EASY" },
    /** {rating} is a rating's name, {key} its number key, {when} its come-back time. */
    rateAria: "{rating}, key {key}, next in {when}",
    /** When a card would come back after a rating: under 10 minutes, or a count of a unit. */
    comeBack: {
      soon: "<10m",
      minutes: "{n}m",
      hours: "{n}h",
      days: "{n}d",
      months: "{n}mo",
      years: "{n}y",
    },
    end: {
      title: "SESSION DONE · {set}",
      studied: "{n, plural, one {card studied} other {cards studied}}",
      barAria: "Again {again}, hard {hard}, good {good}, easy {easy}",
      again:
        "{n, plural, =0 {} one {The one you rated AGAIN comes back soon.} other {The # you rated AGAIN come back soon.}}",
      tomorrow:
        "{n, plural, =0 {} one {1 card is due tomorrow.} other {# cards are due tomorrow.}}",
      more: "STUDY MORE",
      back: "BACK",
    },
  },
  /** Word lessons at `/study/lessons` (#1299): a topic's words five at a time, met and then drilled. */
  lessons: {
    pageTitle: "Lessons",
    /** The hub's card and the topics screen's title strip. */
    title: "LESSONS",
    /** The topics screen's tiles, named for screen readers. */
    topicsLabel: "Topics",
    /** A topic tile's lessons done of its lessons, and the tile's name for screen readers. */
    count: "{done} / {of}",
    tileAria: "{topic}: {done} of {of} lessons done",
    /** A lesson's bar: which lesson of its topic it is (n/of on a phone). */
    lesson: "LESSON {n} OF {of}",
    lessonShort: "{n}/{of}",
    meet: "MEET {n} WORDS",
    /** MEET 5 WORDS' list, named for screen readers. */
    wordsLabel: "This lesson's words",
    start: "START",
    /** A word round's options, named for screen readers (a meaning round's are `script.meanings`). */
    words: "Words",
    done: "LESSON DONE",
    /** A word's tick or cross at LESSON DONE, for screen readers. */
    markRight: "{word}: right",
    markMissed: "{word}: missed",
    next: "NEXT LESSON",
    /** NEXT LESSON's place on a topic's last lesson: back to the topics screen. */
    allTopics: "ALL TOPICS",
  },
  /** Story mode (#594): the scene list, a scene's page and steps, the scene game and its game over. */
  story: {
    pageTitle: "Story",
    title: "STORY",
    scenesLabel: "Scenes",
    sceneNumber: "SCENE {n}",
    counts: "{lines} lines · {words} words",
    cleared: "CLEARED",
    /** {difficulty} is the hardest one the scene was won at, e.g. EASY. */
    clearedAt: "CLEARED · {difficulty}",
    play: "PLAY",
    lockedAria: "Locked: sign in to play",
    signIn: "SIGN IN",
    guestNotice:
      "{n, plural, one {Sign in to keep the scene you clear.} other {Guests can play the first scene. Sign in to play all # and keep the ones you clear.}}",
    stepsLabel: "Steps",
    steps: {
      listen: "LISTEN",
      listenLine: "Hear the scene, line by line",
      words: "WORDS",
      wordsLine: "The {n} words and their meanings",
      study: "STUDY",
      studyLine: "Study these {n} words",
      play: "PLAY THE SCENE",
    },
    done: "Done",
    opensStudy: "Opens study mode",
    difficultyLabel: "Difficulty",
    difficulties: { easy: "EASY", medium: "MEDIUM", hard: "HARD" },
    /** The phone app's line under the difficulty: what it asks; {language} is the pack's target language. */
    hints: {
      easy: "Join the word tiles into each line.",
      medium: "Pick the missing word in each line.",
      hard: "Type each whole line in {language}.",
    },
    start: "START",
    speakers: { staff: "STAFF", you: "YOU" },
    listen: "LISTEN",
    replay: "REPLAY",
    pause: "Pause",
    resume: "Play",
    breakdown: "BREAKDOWN",
    previous: "PREVIOUS",
    previousAria: "Previous line",
    next: "NEXT",
    lineOf: "LINE {n} OF {total}",
    linesAria: "Line {n} of {total}",
    backToScene: "BACK TO THE SCENE",
    wordsTitle: "{n} WORDS IN THIS SCENE",
    /** {word} is the target word the button says. */
    say: "Say {word}",
    nextStudy: "NEXT: STUDY",
    typeLine: "Type the line in {language}",
    spacing: "SPACES AND FULL STOPS DON’T COUNT",
    enter: "ENTER",
    over: {
      cleared: "SCENE CLEARED",
      lost: "OUT OF HEARTS",
      score: "SCORE · {difficulty}",
      right: "{n} of {total} lines right",
      outOn: "Out of hearts on line {n} of {total}",
      linesAria: "{n} of {total} lines right",
      toReview: "TO REVIEW",
      line: "LINE {n}",
      /** Read before the struck-through answer the player gave. */
      youSaid: "You answered",
      timedOut: "Out of time",
      nextScene: "NEXT SCENE",
      playAgain: "PLAY AGAIN",
      start: "START",
      scene: "SCENE",
    },
  },
  wordbook: {
    title: "WORDBOOK",
    pageTitle: "Wordbook",
    /** PRACTISE on the DUE count, and what the Progress page's TROUBLE WORDS and WEAK SPOTS cards show (#1414). */
    focus: {
      /** A prompt kind as players see it, where it isn't a direction ("Korean to English"). */
      kinds: { gap: "Gap sentences", matching: "Matching pairs" },
      practise: "PRACTISE",
      /** TROUBLE WORDS: the items the account keeps missing, over all time. */
      troubleTitle: "TROUBLE WORDS · ALL TIME",
      troubleRight: "{right, number} OF {total, number} RIGHT",
      /** Its latest {n} answers (2 or more) were misses. */
      troubleMissed: "MISSED THE LAST {n, number}",
      /** WEAK SPOTS (#1414): the card holding the four parts below. */
      weakSpots: "WEAK SPOTS",
      /** WEAKEST TOPIC (#1033): the played topic with the lowest share of its words SOLID. */
      weakTopicTitle: "WEAKEST TOPIC",
      weakTopicSolid: "{solid, number} OF {total, number} SOLID",
      /** {name} is the topic's, in lower case. */
      weakTopicStudyAria: "Study: {name}",
      /** TRIPS YOU UP (#592): the way of answering the player is weakest at, over 30 days. */
      tripsTitle: "TRIPS YOU UP",
      /** Its names besides the prompt kinds' (`kinds`, `practice.directionWay`). */
      ways: { listening: "Listening", typing: "Typing" },
      /** {right} the way's share right in percent, {rest} the other ways'. */
      tripsRight: "{right, number}% RIGHT · {rest, number}% IN THE REST",
      /** Typing: {right} typed, {rest} picked, on the same words. */
      tripsTyping: "{right, number}% RIGHT · {rest, number}% WHEN PICKED",
      /** {name} is the way's, in lower case. */
      tripsPlayAria: {
        wordbies: "Play Wordbies: {name}",
        listening: "Play Dance-off: {name}",
        study: "Study in Gap Guard: {name}",
      },
      /** MIXED UP (#1212): the pair of words mixed up most over 30 days, each its target word and main meaning. */
      mixedTitle: "MIXED UP",
      mixedPair: "<a>{a}</a> · <b>{b}</b>",
      mixedTimes: "{n, plural, one {# TIME} other {# TIMES}}",
      /** {a} and {b} are the two target words. */
      mixedStudyAria: "Study the words you mix up: {a} and {b}",
      /** RIGHT BUT SLOW (#1212): how many words are known but slow over 30 days, over the slowest and its typical time. */
      slowTitle: "RIGHT BUT SLOW",
      slowCount: "{n, plural, one {# WORD} other {# WORDS}}",
      slowest: "<word>{word}</word> · {seconds}",
      slowStudyAria:
        "Study the {n, plural, one {word} other {# words}} you answer slowly",
    },
    /** PROGRESS, over the list (board Wb52Progress): the label counts and two weekly charts. */
    progress: {
      title: "PROGRESS",
      weeks: "LAST {n} WEEKS",
      firstWeek: "FIRST WEEK",
      /** A label count's name; {label} is the label in lower case. */
      countAria: "{n} {label}: show them",
      /** Under the DUE count: items not due now that come due within 24 hours. */
      tomorrow: "+{n, number} TOMORROW",
      /** The DUE count's name when items come due tomorrow. */
      dueTomorrowAria: "{n} due, {tomorrow} more tomorrow: show them",
      solid: "SOLID ITEMS",
      right: "RIGHT ANSWERS",
      percent: "{n}%",
      /** This week's value when it had no answers. */
      none: "–",
      change: "{n, number, ::sign-always} THIS WEEK",
      /** {first} and {last} are the oldest and newest weeks' values, {weeks} the oldest week's age in weeks. */
      solidAria:
        "Solid items by week, from {first} {weeks, plural, one {last week} other {# weeks ago}} to {last} this week",
      rightAria:
        "Share of right answers by week, from {first} {weeks, plural, one {last week} other {# weeks ago}} to {last} this week",
      /** A week with no answers, read out in `rightAria`. */
      noAnswers: "no answers",
      /** The oldest bar's label: {n} is its age in weeks. */
      weeksAgo: "{n, plural, one {LAST WEEK} other {# WEEKS AGO}}",
      thisWeek: "THIS WEEK",
      firstWeekBody:
        "Your solid items and accuracy show week by week here once you have played for a week.",
      /** The link to the Progress page. */
      allProgress: "ALL PROGRESS",
    },
    /** The account menu's Wordbook row, which shows the missed count as a bare number. */
    missedRowAria: "Wordbook: {n} missed words",
    missedRowAriaOne: "Wordbook: 1 missed word",
    gameOverLink: "OPEN WORDBOOK",
    /** The search box and the Game, Difficulty, When and Run filters (Topic's name is `topics.label`); each group has a visible label. */
    search: "Search words",
    /** The search box's name while PHRASES is chosen (#1048). */
    searchPhrases: "Search phrases",
    gameFilter: "Game",
    difficultyFilter: "Difficulty",
    /** The button that opens the filters dialog; the count of filters on follows it. */
    filterButton: "FILTER",
    /** FILTER's name for screen readers while filters are on. */
    filterOn: "FILTER: {n} on",
    /** The web's filters dialog: Game, Difficulty and Topic. */
    filterTitle: "FILTERS",
    /** The row holding the search and FILTER, named for screen readers. */
    toolsLabel: "Search and filters",
    /** The switch over the groups (#1047): which kind of item the list shows. */
    kinds: { words: "WORDS", phrases: "PHRASES" },
    kindsLabel: "Show",
    filterAll: "ALL",
    /** A tab's or label group's count while filtered: how many match, of how many in all. */
    filteredCount: "{n}/{total}",
    /** What screen readers hear for a label group's count. */
    groupCountAria: "{n, plural, one {# item} other {# items}}",
    /** What screen readers hear for a label group's count while filtered. */
    groupFilteredAria: "{n} of {total, plural, one {# item} other {# items}}",
    noMatchesTitle: "NO MATCHES",
    noMatchesBody: "No word fits these filters.",
    clearFilters: "CLEAR FILTERS",
    /** Inside the exported deck: the cloze note type's name, and the deck's description in Anki. */
    ankiClozeType: "{game} Cloze",
    ankiDeckDesc: "Words from the {game} Wordbook, exported {date}.",
    /** The labels spaced repetition gives each item (#590), as group headers. */
    labels: {
      due: "DUE",
      learning: "LEARNING",
      new: "NEW",
      solid: "SOLID",
    } satisfies Record<Label, string>,
    /** The line after each label's header, on wide screens. */
    labelLines: {
      due: "Time to see it again",
      learning: "Getting there",
      new: "Barely seen",
      solid: "Right reliably",
    } satisfies Record<Label, string>,
    /** Under a group's first rows; {n} is how many it adds, up to 20. */
    showMore: "SHOW {n} MORE",
    /** A row's stat, by its label: a missed DUE item, any other DUE item's recall chance, a NEW item's answers. */
    missedMeta: "MISSED",
    recallMeta: "{n}% RECALL",
    seenMeta: "{n, plural, one {SEEN ONCE} other {SEEN # TIMES}}",
    lastSeen: "LAST SEEN {when}",
    why: {
      dueRecall: "{n}% chance you remember it now.",
      dueMissed: "Missed on {at, date, ::dMMM}.",
      new: "Answered {n, plural, one {once} other {# times}} so far.",
      solidDays: "Should stay with you about {n} days.",
      solidWeeks:
        "Should stay with you about {n, plural, one {a week} other {# weeks}}.",
      solidMonths:
        "Should stay with you about {n, plural, one {a month} other {# months}}.",
      learning: "Due again in {n, plural, one {# day} other {# days}}.",
    },
    rightOf: "{right} OF {total} RIGHT",
    firstSeen: "FIRST SEEN",
    seconds: "{n}s",
    none: "-",
    /** An opened row's word card (round 55, M3 · final): the recall chance, four facts and BY GAME. */
    card: {
      howWell: "HOW WELL YOU KNOW IT",
      percent: "{n}%",
      chance: "chance you get it right today",
      right: "RIGHT",
      rightOf: "of {total}",
      streak: "STREAK",
      inARow: "in a row",
      lastPlayed: "LAST PLAYED",
      byGame: "BY GAME",
      typical: "TYPICAL",
      /** A BY GAME row's count, and the count of the row that trips the player up. */
      gameCount: "{right} of {total} right",
      gameCountWeak: "{right} of {total} right · trips you up",
    },
    /** A direction, by the language answered in. */
    toLanguage: "to {language}",
    outcomes: {
      correct: "right",
      wrong: "wrong",
      timeout: "too slow",
    } satisfies Record<Reason, string>,
    /** A game with its direction, "Word Strike to Korean". */
    gameWay: "{game} {direction}",
    loading: "LOADING…",
    loadFailed: "Your Wordbook didn't load.",
    retry: "TRY AGAIN",
    guestTitle: "KEEP A WORDBOOK",
    guestBody:
      "Sign in and every word you answer goes in your Wordbook: the ones you keep missing, and the ones you know best. You can still play as a guest.",
    emptyTitle: "NO WORDS YET",
    emptyBody:
      "Play a game and the words you answer show up here: the ones to practise, and the ones you know best.",
    emptyBodyLessons:
      "Learn a few words and they show up here: the ones to practise, and the ones you know best.",
    play: "PLAY",
  },
  /** A word stats page (#647): one Wordbook item's speed in each game over a time range, opened from MORE › on its opened row. */
  wordStats: {
    pageTitle: "Word stats",
    title: "WORD STATS",
    backAria: "Back to the Wordbook",
    /** The opened row's link to the page. */
    more: "MORE",
    moreAria: "More stats for this word",
    /** The item's all-time counts, then its last answer's day ("TODAY", "20 NOV"): one line on a desktop, two on a phone. */
    score: "{right} OF {total} RIGHT",
    scoreDot: " · ",
    lastSeen: "LAST SEEN {day}",
    rangeLabel: "Time range",
    ranges: {
      "7d": "7 DAYS",
      "30d": "30 DAYS",
      all: "ALL TIME",
    } satisfies Record<SpeedRange, string>,
    /** The compare chips, and what screen readers hear after a chip's game, by whether it is on the chart. */
    gamesLabel: "Games on the chart",
    chipOn: ", on the chart",
    chipOff: ", off the chart",
    typicalSpeed: "TYPICAL SPEED",
    lanes: { fast: "FAST", ok: "OK", slow: "SLOW" } satisfies Record<
      Lane,
      string
    >,
    /** A chart's name for screen readers: {points} lists each time slot's typical speed and lane, oldest first. */
    chartAria: "{game}, typical speed from {from} to today: {points}",
    chartEmpty: "{game}, no right answers from {from} to today",
    point: "{time} {lane}",
    /** A game's chart's misses in the range, read after its speeds. */
    chartMissed: "{label}; {n} missed",
    keySlower: "higher is slower",
    keyMissed: "missed",
    loading: "LOADING…",
  },
  /** The Progress page (#596): one pack's charts over a window, opened from the Wordbook's PROGRESS. */
  progressPage: {
    pageTitle: "Progress",
    title: "PROGRESS",
    /** {date} is the account's first round in the pack. */
    since: "PLAYING SINCE {date}",
    firstWeekSince: "FIRST WEEK · SINCE {date}",
    windowLabel: "Time window",
    windows: { "4w": "4 WEEKS", "3m": "3 MONTHS", all: "ALL TIME" },
    /** What one point of the charts is, in each window, read in captions and chart names. */
    per: {
      "4w": "each day for the last 4 weeks",
      "3m": "each week for the last 3 months",
      all: "each month since your first game",
    },
    /** The axis's newest end in each window. */
    now: { "4w": "TODAY", "3m": "THIS WEEK", all: "THIS MONTH" },
    /** A change over the window; {n} is items or points. */
    change: {
      "4w": "{n, number, ::sign-always} IN 4 WEEKS",
      "3m": "{n, number, ::sign-always} IN 3 MONTHS",
    },
    secondsChange: {
      "4w": "{n, number, ::sign-always .0}s IN 4 WEEKS",
      "3m": "{n, number, ::sign-always .0}s IN 3 MONTHS",
    },
    /** A change in a share (RIGHT, TOO SLOW) over the window, in percentage points. */
    shareChange: {
      "4w": "{n, number, ::sign-always} {n, plural, one {POINT} other {POINTS}} IN 4 WEEKS",
      "3m": "{n, number, ::sign-always} {n, plural, one {POINT} other {POINTS}} IN 3 MONTHS",
    },
    pointsChange: "{n, number, ::sign-always}",
    firstWeek: "FIRST WEEK",
    count: "{n, number}",
    percent: "{n}%",
    seconds: "{n, number, ::.0}s",
    /** SPEED's axis ends, in whole seconds. */
    axisSeconds: "{n}s",
    /** A figure with no answers behind it. */
    none: "–",
    /** A point with no answers, read out in a chart's name. */
    noAnswers: "no answers",
    tooSlow: "{n}% TOO SLOW",
    /** A change chip (round 73, option B): {n} is the change's size, already with its unit. */
    chip: "{dir, select, up {▲ {n}} down {▼ {n}} other {±{n}}}",
    /** A chip with no change to show: ALL TIME, or nothing to compare with. */
    noChange: "—",
    /** The figures' and lanes' short names (round 73, option B). */
    names: {
      solid: "SOLID",
      right: "RIGHT",
      tooSlow: "TOO SLOW",
      slow: "SLOW",
      coverage: "COVERAGE",
      seen: "SEEN",
    },
    /** Under SOLID's count: the pack's items, all PACK COVERAGE's tiers together. */
    of: "OF {n, number}",
    /** The lanes card's name in each window. */
    each: { "4w": "EACH DAY", "3m": "EACH WEEK", all: "EACH MONTH" },
    /** The first week's squares, in place of a chart: {n} is the day, 1 to 7; 0 before the first round. */
    day: "{n, select, 0 {NOT PLAYED YET} other {DAY {n} OF 7}}",
    /** The figure rings, read out. */
    rings: {
      solid: "{solid, number} of {total, number} items solid",
      right: "{n}% of answers right",
      speed: "Right answers took {n, number, ::.0} seconds on average",
      tooSlow: "{n}% of answers too slow",
      none: "No answers yet",
    },
    /** The ? button and the dialog it opens: what each figure means. */
    help: {
      open: "What the figures mean",
      title: "WHAT THE FIGURES MEAN",
      close: "CLOSE",
      closeLabel: "Close",
      solid:
        "Every way you have answered it should stay with you for 3 weeks or more.",
      /** {typingRace} is `modes.typing-race`. */
      right:
        "Share of answers right; wrong or too slow is a miss; {typingRace} doesn't count.",
      speed: "Average time of your right answers.",
      tooSlow: "Time ran out before you answered.",
      coverage:
        "Seen means answered at least once; it doesn't follow the window.",
    },
    solid: {
      aria: "Solid items, {per}, from {first} to {last}",
    },
    right: {
      aria: "Share of right answers, {per}, from {first} to {last}",
    },
    speed: {
      name: "SPEED",
      aria: "Average answer time, {per}, from {first} to {last}; too slow from {firstSlow} to {lastSlow}",
    },
    slow: {
      aria: "Share of answers too slow, {per}, from {first} to {last}",
    },
    coverage: {
      name: "PACK COVERAGE",
      aria: "{tier}: {seen, number} of {size, number} items seen, {solid, number} solid",
    },
    /** The breakdown table under the charts (#605, board Pg53DTable). */
    breakdown: {
      name: "BREAKDOWN",
      switchLabel: "Break down by",
      by: {
        skill: "SKILL",
        difficulty: "DIFFICULTY",
        prompt: "PROMPT",
        topic: "TOPIC",
        grammar: "GRAMMAR",
      },
      /** SKILL's rows (#604), as they read in a sentence; the row's name is them in capitals. */
      skills: {
        noun: "nouns",
        verb: "verbs",
        adjective: "adjectives",
        other: "other words",
        listening: "listening",
        "sentence-order": "sentence order",
        particles: "particles",
        "verb-forms": "verb forms",
        "noun-forms": "articles and endings",
        pronouns: "pronouns",
        prepositions: "prepositions",
        counters: "counters",
        patterns: "sentence patterns",
      },
      /** A change this week, read out with `changeAria`. */
      change: "{n, select, 0 {±0} other {{n, number, ::sign-always}}}",
      changeAria: "{change} this week",
      /** A row's RIGHT ring, read out. */
      rightAria: "{n}% right",
      notPlayed: "NOT PLAYED YET",
      /** A row's name in its charts' captions: {name} is a game, a difficulty or a prompt kind. */
      inGame: "in {name}",
      inDifficulty: "in {name} items",
      inPrompt: "in {name} prompts",
      inTopic: "in {name}",
      /** {name} is the grammar point's target-language form, "은/는". */
      forGrammar: "for {name}",
      /** {name} is the skill's, as `skills` has it. */
      forSkill: "for {name}",
      /** A grammar row's label a week ago, in its change's place; {label} is `wordbook.labels`'. */
      wasLabel: "WAS {label}",
      /** A grammar row's label, read out: {name} is "Topic particle 은/는", {label} and {was} in lower case. */
      grammarLabelAria:
        "{name}: {label}{was, select, none {} other {, was {was} a week ago}}",
      /** A topic row's SOLID (#1003): its SOLID words out of all its words, and the share. */
      topicSolid: "{solid}/{words}",
      /** {name} is the topic's, in lower case. */
      topicSolidAria: "{solid} of {words} {name} words solid, {share}%",
      /** A SKILL word or grammar row's: {name} is the skill's, as `skills` has it. */
      skillSolidAria: "{solid} of {words} {name} solid, {share}%",
      /** {per} is `per`'s, after `inGame` and the like. */
      per: "{where}, {per}",
      /** A row's SOLID, read out in the app's row label. */
      solidAria: "{n, plural, one {# item solid} other {# items solid}}",
      foot: {
        /** {danceOff}, {sentenceBuilding} and {typingRace} are `modes`' names, {nounsRow}, {listeningRow} and {sentenceOrderRow} the rows' (`skills`, in capitals). */
        skill:
          "A word row counts every round of the pack's words of that type, and a grammar row every round of its group's grammar points, in any game; its SOLID is out of all of them, played or not. {listeningRow} counts {danceOff}'s rounds and {sentenceOrderRow} {sentenceBuilding}'s, an item from its first round there. A round can count in two rows: a noun heard in {danceOff} counts under {nounsRow} and {listeningRow}. {typingRace} isn't counted.",
        difficulty:
          "Difficulty is the item's tier, as the Wordbook's Difficulty filter names it.",
        /** {listening} is the base to target prompt kind, "English to Korean". */
        prompt:
          "Dance-off's words count under {listening}; its sentences and Sentence building under gap sentences. A prompt row counts SOLID cards: one item can be solid one way and not another.",
        topic:
          "A topic row counts all its words in this pack, played or not, as the TOPIC setting offers them; a word in two topics counts in both.",
        grammar:
          "A grammar row is one grammar point, from its gap sentences in every game: its label as the Wordbook gives it, with last week's when it changed, and its small chart is its share right.",
      },
    },
    loading: "Loading your progress",
    /** The page's charts or BREAKDOWN didn't read (offline, say), over the Wordbook's TRY AGAIN. */
    loadFailed: "Your progress didn't load.",
  },
  /** The gallery (#1292): a pixel picture for each topic that fills in as its words are learned. */
  gallery: {
    title: "GALLERY",
    pageTitle: "Gallery",
    loading: "Loading the gallery",
    framesLabel: "Pictures",
    /** Finished pictures out of the pack's offered topics. */
    done: "{done, number} OF {of, number} PICTURES DONE",
    /** A frame's line: the topic's SOLID words out of all its words. */
    painted: "{painted, number} OF {words, number} PAINTED",
    finished: "{words, number} OF {words, number} · DONE",
    pictureAria:
      "{name}, {painted, number} of {words, number} words painted, {sketched, number} sketched",
    /** Read out for a frame's +n. */
    freshAria: "New pixels since your last visit: {n, number}",
    /** The opened picture's three counts of words. */
    counts: {
      painted: "PAINTED {n, number}",
      sketched: "SKETCHED {n, number}",
      blank: "BLANK {n, number}",
    },
    close: "Close",
  },
  /** The public language page (`/learn/korean`). Counts and samples come from the pack. */
  learn: {
    /** The logo link to `/`; starts with the visible name (WCAG 2.5.3). */
    logoAria: "{game} home",
    free: "FREE · NO SIGN-UP",
    /** Above the language's own name; {language} and {base} are English names. */
    eyebrow: "LEARN {language} · FROM {base}",
    /** {counts} is a list of the parts below that the pack has. */
    lead: "Play arcade word games with {counts}. Right answers take you up a stage; a wrong one breaks a heart.",
    words: "{n, number} {language} words",
    sentences: "{n, number} sentences",
    grammar: "{n, number} grammar points",
    play: "PLAY",
    games: "{n, number} GAMES",
    /** One line per minigame card, under its name. */
    gameLines: {
      "word-strike": "Type the translation",
      "gap-guard": "Pick the missing piece",
      "multiple-choice": "One of four is right",
      "matching-pairs": "Pair words and meanings",
      "sentence-building": "Put the words in order",
    },
    /** The Matching Pairs sample's tiles, as a screen reader hears them. */
    pairsLabel: "Word and meaning tiles",
    wordsHeading: "WORDS BY DIFFICULTY",
    /** A difficulty's count, as the card shows it. */
    tierCount: "{n, number}",
    /** A difficulty's count, as a screen reader hears it. */
    wordsCount: "{n, number} words",
    grammarHeading: "{n, number} GRAMMAR POINTS, SUCH AS",
    otherLanguages: "Other languages",
    /** The language page's list of its arcade games' pages (#895). */
    arcadeHeading: "ARCADE",
    /** A language game page's lead line under the game's name: what the game is in that language. */
    gameLeads: {
      wordbies:
        "Answer each Wordbie's {language} word with its translation before it reaches Stik.",
      "typing-race":
        "Type {language} sentences fast to keep Stik ahead of the snow.",
      listening:
        "Hear {language} words and sentences and answer what you hear before the beat reaches Stik.",
      numbers:
        "Travellers ask for times, dates and other numbers in {language}: answer on their ticket.",
      "letter-soup":
        "Read a meaning, recall the {language} word and find it in a pot of letters.",
      "red-pen":
        "Read a {language} sentence and its meaning, and tap the one word that is wrong.",
      "road-signs":
        "A {language} word rides past on a road sign and is gone: pick what it said. Each stage the signs stand for less time.",
    },
    /** Ticket office's page: a few prompts as travellers say them, each with its ticket. */
    ticketHeading: "TRAVELLERS ASK FOR",
    /** Letter soup's page: three clues as a bowl shows them. */
    soupHeading: "CLUES TO FIND",
    /** Red pen's page: one wrong sentence with its ring and the right form. */
    penHeading: "SPOT THE MISTAKE",
    signsHeading: "READ THE SIGN",
  },
  /** The Privacy Policy and Terms of Service: their titles and the links to them. Their prose sits in their pages. */
  legal: {
    privacyTitle: "Privacy Policy",
    termsTitle: "Terms of Service",
    /** The quiet links under the hub cards and the language step. */
    linksLabel: "Legal",
    privacyLink: "Privacy",
    termsLink: "Terms",
    creditsLink: "Credits",
    creditsTitle: "Credits",
    /** The one line at the top of the Credits page; {game} is GAME_NAME. */
    creditsThanks:
      "{game} is built on the work of the people and projects below. Thank you.",
    creditsPacks: "LANGUAGE PACKS",
    /** A course learned from another language than this page's, by the two languages' names. */
    creditsCourseFor: "{target} for {base} speakers",
    creditsLibraries: "LIBRARIES",
    creditsFonts: "FONTS",
    /** A pack source on the Credits page; <link> links to it. */
    creditSource: "{author}, <link>{name}</link> ({licence})",
    /** A library or font on the Credits page; <link> links to it, when it has a page. */
    creditItem: "<link>{name}</link> ({licence})",
    /** The sign-in dialog's consent line; <terms> and <privacy> are links. */
    consent:
      "By signing in you agree to the <terms>Terms</terms> and <privacy>Privacy Policy</privacy>.",
    lastUpdated: "Last updated: {date}",
  },
  /**
   * What search engines and link previews show: page titles, meta
   * descriptions and the share card. `{game}` is GAME_NAME, `{languages}`
   * every pack's target language from the registry. Never shown on a screen.
   */
  seo: {
    homeTitle: "{game} · Arcade vocabulary games in {languages}",
    homeDescription:
      "{game} is free pixel-art vocabulary practice in {languages}. A miss breaks a heart.",
    arcadeDescription:
      "{wordbies}, {typingRace}, {listening}, {numbers}, {letterSoup}, {redPen} and {roadSigns}: seven vocabulary arcade games, at {difficulties} difficulty levels.",
    privacyDescription:
      "What {game} keeps about you, why, who processes it, and how to delete your account and its data.",
    learnTitle: "Learn {language} vocabulary with arcade word games",
    learnDescription:
      "Practise {language} vocabulary free in {game}: arcade word games at {difficulties} difficulty levels. No sign-up needed.",
    /** A language game page's (`/learn/korean/dance-off`): {game} is the arcade game's name, {kind} what kind of game it is (`learnGameKinds`). */
    learnGameTitle: "{game}: {kind}",
    /** {site} is GAME_NAME, {lead} the page's lead line (`learn.gameLeads`). */
    learnGameDescription: "Play {game}, {kind}, free in {site}. {lead}",
    /** What kind of game each arcade game is, in the words people search for; {language} is the target language's English name. */
    learnGameKinds: {
      wordbies: "a {language} word game",
      "typing-race": "a {language} typing game",
      listening: "a {language} listening game",
      numbers: "{language} numbers practice",
      "letter-soup": "a {language} word search",
      "red-pen": "a {language} grammar game",
      "road-signs": "a {language} speed reading game",
    },
    creditsDescription:
      "Thanks and licences for the word lists, libraries and fonts {game} is built from.",
    termsDescription:
      "The rules for playing {game}: accounts, fair play, and what the free service promises.",
    /** The share card's line under the name. */
    tagline: "Arcade vocabulary games in {languages}",
    cardAlt: "{game}: arcade vocabulary games in {languages}",
  },
} as const;

/** Literal text widened to `string`, keeping the shape: objects, tuples and keys. */
type Widen<T> = T extends string
  ? string
  : { readonly [K in keyof T]: Widen<T[K]> };

/** One interface language's messages: the English set's shape, with any wording. */
export type InterfaceText = Widen<typeof en>;
