/** The parts of Sentry's error event the report below reads: this package imports no Sentry (ADR 0046). */
interface ErrorEvent {
  event_id?: string;
  timestamp?: number;
  platform?: string;
  level?: string;
  environment?: string;
  release?: string;
  sdk?: object;
  transaction?: string;
  user?: { id?: string | number };
  contexts?: { trace?: { trace_id: string; span_id: string } };
  debug_meta?: { images?: { code_file?: string; debug_id: string }[] };
  exception?: {
    values?: {
      type?: string;
      value?: string;
      mechanism?: Mechanism;
      stacktrace?: { frames?: Frame[] };
    }[];
  };
}

interface Mechanism {
  type: string;
  handled?: boolean;
  source?: string;
  exception_id?: number;
  parent_id?: number;
}

interface Frame {
  filename?: string;
  function?: string;
  lineno?: number;
  colno?: number;
  in_app?: boolean;
}

/** What tells an app's own names from a visitor's text. */
interface Ours {
  /** Matches the whole name of a file of the app's own bundle. */
  file: RegExp;
  /** The words its addresses are made of; any other part of an address is a visitor's. */
  addressWords: ReadonlySet<string>;
}

/** The object with only these of its keys, those it has. */
function pick<T extends object, K extends keyof T>(from: T, keys: K[]) {
  return Object.fromEntries(
    keys
      .filter((key) => from[key] !== undefined)
      .map((key) => [key, from[key]]),
  ) as Pick<T, K>;
}

/** The names an error may carry: a database's, or a service's code for what went wrong. */
const FACTS = ["code", "table", "constraint"] as const;

/** A name, never a sentence, an address or an email. */
const NAME = /^\w{1,64}$/;

/** A logged text has no type; a type that isn't a name isn't sent. */
function typeOf(type: string | undefined) {
  if (type === undefined) {
    return "LoggedError";
  }

  return NAME.test(type) ? type : "Error";
}

/** Whether a stack line's place stands in the error's own text, so it may be read from there. */
const isInText = ({ lineno, colno }: Frame, text = "") =>
  text.includes([":", lineno, colno && `:${String(colno)}`].join(""));

/** How far down an error's causes to look. */
const MAX_CAUSES = 5;

/** What the error and its causes say in names of their own, and the failed query with `$1` where a value was. */
function factsOf(thrown: unknown) {
  const tags: Record<string, string> = {};
  let query: string | undefined;
  let error = thrown;

  for (let i = 0; i < MAX_CAUSES && error instanceof Error; i += 1) {
    const facts = error as unknown as Record<string, unknown>;

    for (const fact of FACTS) {
      const value = facts[fact];

      if (typeof value === "string" && NAME.test(value)) {
        tags[fact] ??= value;
      }
    }

    // Drizzle's `DrizzleQueryError`, known by its fields: Next.js bundles the start-up file apart, with a class of its own.
    if (typeof facts.query === "string" && Array.isArray(facts.params)) {
      query ??= facts.query;
    }

    error = error.cause;
  }

  return { tags, query };
}

/** The address's own words, with `*` for any other part, as it may be a token: "GET /api/packs/*". */
function routeOf(transaction: string | undefined, words: Ours["addressWords"]) {
  const match = /^([A-Z]+) \/(\S*)$/.exec(transaction ?? "");

  if (!match) {
    return undefined;
  }

  const [, method, path] = match;
  const parts = path
    .split("/")
    .map((part) => (part === "" || words.has(part) ? part : "*"));

  return `${method} /${parts.join("/")}`;
}

/**
 * The error report to send in place of Sentry's: built from a list of chosen
 * fields, so nothing of the player's but the account id can be in it (ADR
 * 0020). An error's text is never sent, our own errors' included, and of the
 * stack only our own files' lines stay.
 * Both servers give it to Sentry as `beforeSend`.
 */
export function privateReport<Event extends ErrorEvent>(
  event: Event,
  hint: { originalException?: unknown },
  ours: Ours,
) {
  const { tags, query } = factsOf(hint.originalException);
  const { trace } = event.contexts ?? {};
  const transaction = routeOf(event.transaction, ours.addressWords);
  const isOurs = (file: string | undefined) =>
    file !== undefined && ours.file.test(file);

  return {
    type: undefined,
    ...pick(event, [
      "event_id",
      "timestamp",
      "platform",
      "level",
      "environment",
      "release",
      "sdk",
    ]),
    ...(transaction !== undefined && { transaction }),
    ...(event.user?.id !== undefined && { user: { id: event.user.id } }),
    tags,
    contexts: {
      ...(trace && { trace: pick(trace, ["trace_id", "span_id"]) }),
      ...(query !== undefined && { query: { text: query } }),
    },
    debug_meta: {
      images: (event.debug_meta?.images ?? [])
        .filter((image) => isOurs(image.code_file))
        .map((image) => ({
          type: "sourcemap" as const,
          code_file: image.code_file ?? "",
          debug_id: image.debug_id,
        })),
    },
    exception: {
      values: (event.exception?.values ?? []).map(
        ({ type, value, mechanism, stacktrace }) => ({
          type: typeOf(type),
          ...(mechanism && {
            mechanism: pick(mechanism, [
              "type",
              "handled",
              "source",
              "exception_id",
              "parent_id",
            ]),
          }),
          stacktrace: {
            frames: (stacktrace?.frames ?? [])
              .filter(
                (frame) => isOurs(frame.filename) && !isInText(frame, value),
              )
              .map((frame) =>
                pick(frame, [
                  "filename",
                  "function",
                  "lineno",
                  "colno",
                  "in_app",
                ]),
              ),
          },
        }),
      ),
    },
  };
}
