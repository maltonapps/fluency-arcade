import type { RoundMinigameId } from "../game/minigames/shared/ids.ts";
import type { Difficulty } from "../game/types.ts";

/** Display name of the game. Rename here. */
export const GAME_NAME = "Fluency Arcade";

/** Language pack on a first visit, and whenever the remembered choice is missing or unknown (ADR 0011). */
export const DEFAULT_PACK_ID = "ko-en";

/**
 * Browser storage keys for the settings (ADR 0011): the difficulty and
 * direction the arcade games start from (each game then keeps its own
 * difficulty under `gameSettingKey`, #823), and whether sound effects play.
 */
export const SETTING_KEYS = {
  difficulty: "word-duel:difficulty",
  direction: "word-duel:direction",
  /** Sound effects on or off (ADR 0016). */
  sound: "word-duel:sound",
  /** Study mode's direction switch (#764), apart from the minigames' direction. */
  studyDirection: "word-duel:study-direction",
  /** The study screen's TYPE (#1090), one for every deck. */
  studyType: "word-duel:study-type",
  /** Whether the study screen's DIRECTION is on BOTH (#1090); `studyDirection` keeps the last single direction. */
  studyBoth: "word-duel:study-both",
  /** The study screen's TOPIC (#1245), one per pack under `<key>:<pack id>`: a topic id, or `all`. */
  studyTopic: "word-duel:study-topic",
  /** Story mode's difficulty, the one last picked on a scene page (#594). */
  storyDifficulty: "word-duel:story-difficulty",
  /** The word level, where an account's new words in the arcade start (#1247): 1 until the level check sets it. */
  wordLevel: "word-duel:word-level",
  /** The solo game overs left that may nudge the difficulty after a level check (#769). */
  levelNudges: "word-duel:level-nudges",
} as const;

/** Solo duel rules. */
export const RULES = {
  startHearts: 3,
  /** A solo duel's fuse shortens by this much each stage, from its game's start (`FUSE`) down to its floor. */
  fuseStepMs: 1_000,
  /** Options in a Multiple choice round: the right one and the wrong ones. */
  choiceOptions: 4,
  /** Sentence building uses gap sentences of this many words, so rounds stay quick and tiles fit on a phone. */
  sentenceWords: { min: 3, max: 8 },
  pointsPerHit: 10,
  comboCap: 5,
  stageBonus: 50,
  /** How long the correct answer is shown after a miss or timeout. */
  revealMs: 1_500,
  /** Short pause after a right answer so the effects can play. */
  hitPauseMs: 650,
  /** How long the STAGE band is held after the right answer that clears a stage. */
  stageClearMs: 1_300,
  /** Countdown before the first round: 3, 2, 1, then GO. */
  countdownFrom: 3,
  countdownBeatMs: 700,
  countdownGoMs: 500,
} as const;

/** Number of segments in the fuse bar (5% steps). */
export const FUSE_SEGMENTS = 20;

/** The fuse ticks once for each segment lost from this many left down to the last (a quarter of the fuse). */
export const FUSE_TICK_FROM = 5;

/** A fuse's time at NORMAL: its start, shortened one `RULES.fuseStepMs` each stage, never below its floor. */
interface FuseTimes {
  soloStartMs: number;
  floorMs: number;
}

/**
 * Dance-off's round time by what is answered (#858), at NORMAL: words picked
 * from four, sentences built from tiles. Per answer, not per
 * letter, so the beat stays steady within a stage.
 */
const DANCE_FUSE = {
  "words-pick": { soloStartMs: 8_000, floorMs: 4_000 },
  "sentences-build": { soloStartMs: 16_000, floorMs: 9_000 },
} as const satisfies Record<string, FuseTimes>;

export type DanceFuse = keyof typeof DANCE_FUSE;

/**
 * Ticket office's round time by ANSWER BY (#867), at NORMAL: typing the
 * digits takes longer than picking from four, which only EASY does.
 */
const NUMBERS_FUSE = {
  "numbers-type": { soloStartMs: 16_000, floorMs: 8_000 },
  "numbers-pick": { soloStartMs: 8_000, floorMs: 3_000 },
} as const satisfies Record<string, FuseTimes>;

export type NumbersFuse = keyof typeof NUMBERS_FUSE;

/** Red pen's round time (#1308), at NORMAL: reading a sentence and its meaning, then judging it. HARD's fix runs on the same clock. */
const RED_PEN_FUSE = {
  "red-pen": { soloStartMs: 18_000, floorMs: 10_000 },
} as const satisfies Record<string, FuseTimes>;

/** A fuse in the tables: a minigame's own, one of Dance-off's answers, one of Ticket office's or Red pen's. */
export type FuseId =
  RoundMinigameId | DanceFuse | NumbersFuse | keyof typeof RED_PEN_FUSE;

/**
 * Time by difficulty (#858): EASY gets this times NORMAL's, HARD this, on the
 * start, the step and the floor alike, so EASY stays easier all run.
 */
export const DIFFICULTY_TIME = { easy: 1.35, normal: 1, hard: 0.75 } as const;

/**
 * Each minigame's fuse, fitted to how long its rounds take to answer:
 * `soloStartMs` starts a solo duel (one `RULES.fuseStepMs` shorter each
 * stage), never going below `floorMs`. Matching
 * pairs' times are per pair: its board's one fuse is worked out from them
 * (`boardFuseMs`).
 */
export const FUSE = {
  "word-strike": {
    soloStartMs: 9_000,
    floorMs: 4_000,
  },
  "gap-guard": {
    soloStartMs: 10_000,
    floorMs: 5_000,
  },
  "multiple-choice": {
    soloStartMs: 7_000,
    floorMs: 3_000,
  },
  "matching-pairs": {
    soloStartMs: 10_000,
    floorMs: 4_000,
  },
  "sentence-building": {
    soloStartMs: 15_000,
    floorMs: 8_000,
  },
  // Dance-off's rounds each carry their answer's (`DANCE_FUSE`); this is picked words'.
  listening: DANCE_FUSE["words-pick"],
  // Ticket office's rounds each carry their ANSWER BY's (`NUMBERS_FUSE`); this is typed digits'.
  numbers: NUMBERS_FUSE["numbers-type"],
} as const satisfies Record<RoundMinigameId, FuseTimes>;

const FUSES: Record<FuseId, FuseTimes> = {
  ...FUSE,
  ...DANCE_FUSE,
  ...NUMBERS_FUSE,
  ...RED_PEN_FUSE,
};

/**
 * A solo duel's fuse at this stage: its start, one step shorter each stage,
 * down to its floor, all scaled by the difficulty's time (NORMAL's when left
 * out: games with no difficulty switch).
 */
export function fuseForStage(
  fuse: FuseId,
  stage: number,
  difficulty: Difficulty = "normal",
): number {
  const { soloStartMs, floorMs } = FUSES[fuse];
  const normal = Math.max(
    floorMs,
    soloStartMs - (stage - 1) * RULES.fuseStepMs,
  );

  return Math.round(normal * DIFFICULTY_TIME[difficulty]);
}

/** Wordbies' id where an account keeps a best score per pack, beside the minigames' ids. */
export const WORDBIES_ID = "wordbies";

/**
 * Wordbies runs (#595): endless waves of Wordbies walking at Stik. Each wave
 * sends more of them, walking faster and arriving closer together, down to a
 * floor. Tuned by play.
 */
export const WORDBIES = {
  hearts: 3,
  /** Wordbies in wave 1, and how many more each wave sends. */
  firstWave: 5,
  /** Waves one set of arcade words lasts before the next is drawn (#1247). */
  wavesPerSet: 3,
  waveStep: 2,
  /** A Wordbie's walk across the scene to Stik: wave 1's, the step each wave takes off, and the floor. */
  walkMs: 18_000,
  walkStepMs: 1_000,
  walkFloorMs: 8_000,
  /** Time between two Wordbies setting off: wave 1's, the step each wave takes off, and the floor. */
  spawnGapMs: 4_000,
  spawnStepMs: 200,
  spawnFloorMs: 1_600,
  /** With PICK (#839), walk and gap times are this share of TYPE's: picking is quicker (#858). */
  pickShare: 0.75,
  /** Wordbies on screen at once; the next waits for one to go. */
  maxOnScreen: 5,
  /** Two Wordbies closer than this share of the walk are close enough for their word tags to meet. */
  tagNear: 0.35,
  /** The pixels kept clear between two Wordbies, and between two tags at one level, on a narrow scene (#1115). */
  roomPx: 8,
  /** The heights a word tag can sit at: on its Wordbie, then one tag higher each level. */
  tagLevels: 3,
  /** How long a wrong answer locks the input. */
  stunMs: 500,
  /** A scoring knockout this soon after the last one carries on the combo, its coin a step higher (#941). */
  comboMs: 2_000,
  /** The share of its walk after which a Wordbie is close to Stik: a groan, Stik trembles, the next heart to break pulses (#941). */
  dangerFrom: 0.8,
  /** How long the WAVE band shows before the next wave sets off. */
  waveBandMs: 1_800,
  /** A knockout's frames on the sprite sheet: hit flash, stagger, crumble, pages, dust. */
  knockoutMs: 600,
  /** The share of its walk before a Wordbie's tag shows the first letter of its answer (#663). */
  hintFrom: 0.5,
  /** How long a Wordbie that reached Stik stays there with its answer on a red tag. */
  missTagMs: 1_500,
} as const;

/** Letter soup's id where an account keeps a best score per pack, beside Wordbies'. */
export const LETTER_SOUP_ID = "letter-soup";

/** Red pen's id where an account keeps a best score per pack, beside Wordbies'. */
export const RED_PEN_ID = "red-pen";

/** Red pen runs (#1308): a sentence with one wrong word, or none. */
export const RED_PEN = {
  /** On NORMAL and HARD one sentence in this many is right, never two running; EASY has none. */
  rightEvery: 4,
  /** How long a miss holds the corrected sentence on the board (#1326): longer than `RULES.revealMs`, which is a word's. */
  missHoldMs: 2_500,
} as const;

/** Road signs' id where an account keeps a best score per pack, beside Wordbies'. */
export const ROAD_SIGNS_ID = "road-signs";

/** Difficulties in switch order, and the highest item tier each draws (ADR 0009). */
export const DIFFICULTIES = ["easy", "normal", "hard"] as const;
export const DEFAULT_DIFFICULTY = "normal";
export const MAX_TIER = { easy: 1, normal: 2, hard: 3 } as const;

/** Typing race runs. */
export const RACE = {
  /** The longest the board holds at 0:00 while game over's tip is still being read (a slow network), so Stik's strip has its size when the board appears. */
  tipHoldMs: 1_500,
  /** Words dealt ahead of the caret; more are dealt whenever fewer are left. */
  wordsAhead: 60,
} as const;

/**
 * Avalanche run, Typing race's look (#828): the snow wave chases Stik at a
 * pace in words per minute, and each word typed right pulls him a word ahead.
 */
export const AVALANCHE = {
  /** Stik's most lead over the wave, in words; he starts with all of it. */
  maxLead: 6,
  /** Every this long from GO, for as long as the run lasts, the slope gets STEEPER! (#923) */
  checkpointEveryMs: 20_000,
  /** Each checkpoint passed adds this share of the starting pace. */
  paceRise: 0.2,
  /** The pace for a guest or a first run, by difficulty, in WPM. */
  setPace: { easy: 12, normal: 15, hard: 22 },
  /** With a best, the pace is this share of it, by difficulty (#858). */
  bestShare: { easy: 0.7, normal: 0.85, hard: 1 },
  /** Stik throws his arms up this long after a word typed right, and stumbles this long after a wrong one. */
  poseMs: 500,
  /** Once caught, Stik tumbles this long under CAUGHT!, then the run is over. */
  tumbleMs: 720,
  /** At this many lead meter pips or fewer the snow is close: the meter blinks red and the snow rumbles (#940). */
  dangerPips: 2,
  /** Every this many words typed right in a row is a streak: its chip and its arpeggio. */
  streakEvery: 5,
  /** While the snow is close it rumbles once this often. */
  rumbleEveryMs: 1_000,
} as const;

/** Word Strike's directions, in switch order: base → target is a first visit's. */
export const DIRECTIONS = ["toTarget", "toBase"] as const;
export const DEFAULT_DIRECTION = "toTarget";

/**
 * How an arcade game is answered (#839), in its chip's order: TYPE it (a
 * first visit's), PICK it from four, or BUILD a sentence from its tiles.
 */
export const ANSWER_BY = ["type", "pick", "build"] as const;

/** Matching pairs boards. */
export const MATCH = {
  /** Pairs on a full board: 12 tiles. */
  pairsPerBoard: 6,
  /** A board's one fuse is this share of Matching pairs' round fuse for each pair on it. */
  fuseShare: 0.5,
} as const;

/** The word levels, each a tier: where an account's new words in the arcade start (#1247). */
export const WORD_LEVELS = [1, 2, 3] as const;

/** What an arcade run deals an account (#1247): its Wordbook items, most due first, and items it never answered. */
export const ARCADE_WORDS = {
  /** Wordbook items at most, more when too few new ones are left. */
  book: 30,
  /** Items never answered at most; a short Wordbook side is not filled with more. */
  fresh: 10,
} as const;

/** A topic is offered in a pack once it has this many askable words (#593), or for SENTENCES this many askable gap sentences (#1004). */
export const TOPIC_MIN_WORDS = 20;

/** A grammar point is offered under SENTENCES once it has this many askable gap sentences (#1005). */
export const GRAMMAR_MIN_GAPS = 5;

/** Dance-off, Listening's arcade look (#827): its fuse is a beat, and its drum loop plays at that beat. */
export const DANCE_OFF = {
  /** A round lasts this many beats, so its BPM is 960 over the fuse's seconds. */
  roundBeats: 16,
  /** Beat pips on the lane from Boom to Stik; the note hops onto the next every two beats. */
  lanePips: 8,
  /** The drum loop's own tempo, as rendered (`DRUM_LOOP`); it plays faster or slower to the stage's BPM. */
  loopBpm: 120,
} as const;

/** Listening's speech (the browser's own voices). */
export const LISTENING = {
  /** With no voice reported by then, the browser has none and the Listening card stays away. */
  voicesWaitMs: 1000,
  /**
   * The fuse starts by then if the device never reports the first saying
   * finished: long enough for the longest pack sentence (about 4.5 s at the
   * voice's own rate), so a sentence is said once before its fuse runs.
   */
  firstSayingMaxMs: 6000,
  /** SLOWER's speech rate (SpeechSynthesis `rate`, 1 is the voice's own). */
  slowerRate: 0.7,
} as const;

/** The fuse for a whole Matching pairs board, from the stage's round fuse (it shortens by stage like any fuse). */
export function boardFuseMs(roundFuseMs: number, pairs: number): number {
  return Math.round(roundFuseMs * pairs * MATCH.fuseShare);
}

/** Missed items an account needs before it can start a practice duel. */
export const PRACTICE_MIN_MISSED = 5;

/** What joins a word's meanings where several are listed as its answer ("grandmother / grandma"); no pack's own text has it. */
export const MEANINGS_JOIN = " / ";

/** The wordbook page. */
export const WORDBOOK = {
  /** Newest rounds read for one item's details. */
  roundsRead: 2_000,
  /** Longest search the Wordbook's search box and URL take. */
  searchMax: 100,
  /** How long the browser keeps an opened row's stats before asking again. */
  statsFreshMs: 5 * 60_000,
  /** An item answered fewer times than this (outside Typing race) is NEW. */
  newUnder: 3,
  /** Days of stability every card of an item needs for SOLID (Anki calls a card mature at 21). */
  solidDays: 21,
  /** Rows each label's group shows before SHOW 20 MORE, and how many that adds. */
  groupFirst: 5,
  groupMore: 20,
  /** Days in one of PROGRESS's weeks and in the weak spot's week: rolling, ending now. */
  weekDays: 7,
  /** Hours ahead PROGRESS's due tomorrow count looks: the next 24, whatever the time zone. */
  tomorrowHours: 24,
  /** Weeks PROGRESS's charts draw at most, this week last. */
  chartWeeks: 6,
  /** Most DUE items PRACTISE asks at once, lowest recall chance first. */
  duePracticeMax: 20,
  /** Days of right answers the average answer time behind ABOUT N MIN reads. */
  answerTimeDays: 30,
  /** The answer time ABOUT N MIN assumes with no right answers in those days. */
  answerTimeMs: 5_000,
  /** Answers (Typing race aside) an item needs before it can be a trouble word. */
  troubleAnswers: 4,
  /** The highest share right, 0 to 1, a trouble word has. */
  troubleRight: 0.5,
  /** Most trouble words the Progress page lists. */
  troubleWords: 5,
  /** Misses in a row, ending at the latest answer, before a trouble word says MISSED THE LAST N. */
  troubleMissedLast: 2,
  /** TRIPS YOU UP (#592), MIXED UP and RIGHT BUT SLOW (#1212): days of the round log they read, ending now. */
  weakWayDays: 30,
  /** Mix-ups, either way round, a pair of words needs for MIXED UP. */
  mixedUpTimes: 2,
  /** Timed right answers a word needs for RIGHT BUT SLOW, and the least share right, 0 to 1, of its answers; its typical time is over `laneSlowOverMs`. */
  slowRights: 3,
  slowRight: 0.8,
  /** Answers a way needs, and the other ways together, before it can be the weak way. */
  weakWayAnswers: 20,
  /** Points, 0 to 1, a way's share right trails the rest's before it is weak. */
  weakWayGap: 0.1,
  /** Items answered both typed and picked before typing can be the weak way. */
  weakTypingItems: 10,
  /** Points, 0 to 1, typed trails picked on those items before typing is weak. */
  weakTypingGap: 0.2,
  /** The answer times at the bottom and top of a speed lanes chart; quicker and slower answers sit at its edges. */
  chartFastMs: 1_000,
  chartSlowMs: 4_000,
  /** The word stats page's speed lanes: FAST under the first, SLOW over the second, OK between. */
  laneOkFromMs: 2_000,
  laneSlowOverMs: 3_000,
  /** An opened row's recall chance under this shows in red. */
  recallLowUnder: 0.6,
  /** Points of right rate a BY GAME row sits below the best row to trip the player up. */
  weakSpotGap: 30,
  /** Answers both rows need before one can trip the player up. */
  weakSpotAnswers: 3,
} as const;

/** Caps on a duel sent to word history; the server rejects anything larger. */
export const HISTORY_LIMITS = {
  maxRounds: 1_000,
  /** Longest answer kept; longer answers are cut before sending. */
  maxGivenLength: 200,
  /** Longest time one answer may take: longer than any fuse, to allow for a throttled tab. */
  maxAnswerMs: 10 * 60_000,
  /** Longest a duel may last, first prompt to game over or leaving. */
  maxDurationMs: 12 * 60 * 60_000,
  /** Longest ago a game sent late may have ended (90 days, #1476); an app cuts an older one to this rather than lose the game. */
  maxAgoMs: 90 * 24 * 60 * 60_000,
} as const;

/** Items in each pack's daily challenge: the same list for every player on a UTC day. */
export const DAILY_ITEMS = 5;

/** The daily challenge's mix: phrases first, then everyday words; a pack short of either fills up with Normal-tier words. */
export const DAILY_MIX = { phrases: 3, everyday: 2 } as const;

/** Stik the stats coach: the hub tip's window, and the coach bubble's timings (design round 33). */
export const COACH = {
  /**
   * On a phone, a hub tip this many characters or shorter keeps its button
   * beside it: about three lines, Stik's height in the strip. A longer one
   * puts the button under the text.
   */
  besideChars: 48,
  /** Misses count toward "this week" over this many days back. */
  weekDays: 7,
  /** Got it down: a once-missed word right this many times in a row, the last of them this week. */
  gotDownStreak: 3,
  /** Weaker direction: rounds of each direction counted over this many days... */
  directionDays: 30,
  /** ...at least this many of each... */
  directionRounds: 20,
  /** ...with one direction's right-answer rate this many points lower. */
  directionGap: 15,
  /** Slow word: right answers counted over this many days... */
  slowDays: 14,
  /** ...at least this many of them... */
  slowRights: 3,
  /** ...with a median answer time of this many ms or more. */
  slowMs: 4000,
  /** The loading dots stay up at least this long, so they never flash. */
  dotsMinMs: 500,
  /** The bubble opens from the dots to full size. */
  openMs: 300,
  /** The tip types in at this many ms a character... */
  charMs: 32,
  /** ...but never takes longer than this for the whole tip. */
  typeMaxMs: 1200,
  /** The button fades up this long after the last character... */
  buttonDelayMs: 120,
  /** ...over this long. */
  buttonMs: 240,
} as const;

/** How long a username may be, in characters (#364). */
export const USERNAME = { min: 3, max: 16 } as const;

/** Challenge ratings (#513, ADR 0024): Elo per item and prompt kind, per language pack. */
export const CHALLENGE_RATING = {
  /** The seed of a pack's easiest tier... */
  seedEasiest: 800,
  /** ...and its hardest; the tiers between are spread evenly. */
  seedHardest: 1600,
  /** The player's side of every Elo step. */
  player: 1200,
  /** K for a challenge with fewer than this many answers... */
  newAnswers: 20,
  newK: 32,
  /** ...then this K below this many answers... */
  settlingAnswers: 100,
  settlingK: 16,
  /** ...then this K. */
  settledK: 8,
  min: 400,
  max: 2400,
} as const;

/** Study mode's flashcards (#764). */
export const STUDY = {
  /** The most cards a DUE session deals when the deal names no size (an app build from before #1094). */
  dueSession: 20,
  /** The cards a NEW WORDS session deals when the deal names no size. */
  newSession: 10,
  /** The study screen's SIZE as it opens (#1090), cut to the deck's count. */
  size: 10,
  /** The other cards shown before a card rated AGAIN comes back. */
  againGap: 3,
  /** The most items a MISSED set takes from a game over's address (#925): more than any run misses, and the address stays short. */
  missedMax: 100,
} as const;

/** The minigame id a flashcard session's duel is kept under: study mode, not a minigame (#764). */
export const FLASHCARDS_ID = "flashcards" as const;

/** Story mode's difficulties (#594): Easy builds each YOU line from tiles, Medium fills its gap, Hard types it. */
export const STORY_DIFFICULTIES = ["easy", "medium", "hard"] as const;

/** The minigame id a story game's duel is kept under: one per difficulty, with `mode` story and its scene (#594). */
export const STORY_GAME_IDS = {
  easy: "story-easy",
  medium: "story-medium",
  hard: "story-hard",
} as const satisfies Record<(typeof STORY_DIFFICULTIES)[number], string>;

/** Story mode's options at Medium: the gap's word and three others of the scene. */
export const STORY_OPTIONS = 4;

/** Story mode's LISTEN (#594): how lines are said one after another. */
export const STORY_LISTEN = {
  /** The quiet between one line ending and the next starting. */
  lineGapMs: 700,
  /**
   * A line the browser never reports finished (no voice, or speech muted)
   * goes on after this long, plus `perCharMs` for each of its characters.
   */
  sayingMaxMs: 1_500,
  perCharMs: 150,
} as const;

/** The level check (#769, ADR 0032): bands are the pack's tiers. */
export const LEVEL_CHECK = {
  /** A band's tiles: this many of the tier's words and of the pack's made-up words. */
  realTiles: 10,
  madeUpTiles: 5,
  /** A band is passed at this score: real words tapped − `madeUpCost` × made-up words tapped. */
  passScore: 8,
  madeUpCost: 2,
  /** The quick check's words, and the misses that lower the level by one. */
  checkWords: 5,
  checkDrop: 2,
  /** TOPICS YOU KNOW? (#996): at most this many topics, one band each. */
  maxTopics: 3,
  /** A pack's `madeUp.json` holds at least this many words. */
  minMadeUp: 30,
  /** The solo game overs after a check that may nudge the difficulty. */
  nudgeGames: 5,
  /** A game over nudges only after this many rounds, at these shares right. */
  nudgeMinRounds: 10,
  nudgeUpShare: 0.9,
  nudgeDownShare: 0.4,
} as const;

/** A word lesson (#1299): five of a topic's words met, then drilled both ways. */
export const WORD_LESSON = {
  /** The words a lesson teaches. */
  words: 5,
  /** The most meanings MEET 5 WORDS shows for a word, the main one first. */
  meaningsShown: 3,
  /** A drill round's options: the right one and three of the lesson's other words. */
  options: 4,
  /** How long a right pick shows before the next round, and a wrong one (long enough to read the right one). */
  rightBeatMs: 900,
  wrongBeatMs: 1_600,
  /** The lesson squares a topic tile holds, two rows of twelve: the most lessons a topic may make (`lessonProblems`). */
  tileSquares: 24,
} as const;

/** The script lesson (#995, round 71 option D). */
export const SCRIPT_LESSON = {
  /** A group's drill rounds; each of its letters is asked at least once. */
  drillRounds: 8,
  /** A drill round's answers: the letter's sound and three wrong ones. */
  answers: 4,
  /** How long a right pick shows before the next round, and a wrong one (long enough to hear the letter said). */
  rightBeatMs: 700,
  wrongBeatMs: 1_500,
  /** How many of a lesson's characters (no chart) its end shows, the first learnt, as board zh-A-done (#1045). */
  doneSample: 8,
  /** How many of a lesson's letters, the first learnt, its tile on the topics screen shows (#1343). */
  tileSample: 5,
} as const;
