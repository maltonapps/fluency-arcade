/**
 * Unit tests for usernames: the generated one and the rules a chosen one
 * must follow.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { is, SQL } from "drizzle-orm";
import { getTableConfig, PgDialect } from "drizzle-orm/pg-core";

import { user } from "../../../server/schema.ts";
import { checkUsername, generateUsername } from "./usernames.ts";

/** A random source that yields these values in turn. */
const rolls = (...values: number[]) => {
  let i = 0;

  return () => values[i++ % values.length] ?? 0;
};
const free = () => Promise.resolve(true);

describe("generateUsername", () => {
  it("takes the first word of the name, capitalised, then 4 digits", async () => {
    assert.equal(
      await generateUsername("matt alton", free, rolls(0.4821)),
      "Matt4821",
    );
  });

  it("strips accents and keeps only Latin letters and digits", async () => {
    assert.equal(
      await generateUsername("José-Łukasz Ñúñez", free, rolls(0.1)),
      "Joselukasz1000",
    );
    assert.equal(
      await generateUsername("ÆSIR", free, rolls(0.0042)),
      "Aesir0042",
    );
  });

  it("drops other scripts, and falls back to Player when nothing is left", async () => {
    assert.equal(
      await generateUsername("Min김수", free, rolls(0.5)),
      "Min5000",
    );
    assert.equal(
      await generateUsername("김민수 Kim", free, rolls(0.0937)),
      "Player0937",
    );
    assert.equal(
      await generateUsername("   ", free, rolls(0.0937)),
      "Player0937",
    );
  });

  it("cuts the name to 12 characters", async () => {
    assert.equal(
      await generateUsername("Maximilianusxyz", free, rolls(0.1234)),
      "Maximilianus1234",
    );
  });

  it("draws new digits when a candidate is taken", async () => {
    const tried: string[] = [];
    const takenTwice = (candidate: string) => {
      tried.push(candidate);

      return Promise.resolve(tried.length > 2);
    };

    assert.equal(
      await generateUsername("Matt", takenTwice, rolls(0.1111, 0.2222, 0.3333)),
      "Matt3333",
    );
    assert.deepEqual(tried, ["Matt1111", "Matt2222", "Matt3333"]);
  });

  it("moves to 5 digits after a few clashes, keeping within 16 characters", async () => {
    let tries = 0;
    const takenFiveTimes = () => Promise.resolve(++tries > 5);

    assert.equal(
      await generateUsername("Matt", takenFiveTimes, rolls(0.12345)),
      "Matt12345",
    );
    tries = 0;
    assert.equal(
      await generateUsername("Maximilianusxyz", takenFiveTimes, rolls(0.12345)),
      "Maximilianu12345",
    );
  });

  it("gives up when every candidate is taken", async () => {
    await assert.rejects(
      generateUsername("Matt", () => Promise.resolve(false)),
    );
  });

  it("never generates a name on the blocklist", async () => {
    assert.equal(
      await generateUsername("Shithead", free, rolls(0.5)),
      "Player5000",
    );
  });

  it("keeps a real name that holds an offensive word", async () => {
    assert.equal(
      await generateUsername("Nazir Khan", free, rolls(0.5)),
      "Nazir5000",
    );
  });
});

describe("checkUsername", () => {
  it("takes 3 to 16 Latin letters, digits, spaces, - and _", () => {
    assert.deepEqual(checkUsername("Ab_3"), { ok: true, username: "Ab_3" });
    assert.deepEqual(checkUsername("Big Kim-Lee 2_x"), {
      ok: true,
      username: "Big Kim-Lee 2_x",
    });
    assert.deepEqual(checkUsername("Sixteen_letters1"), {
      ok: true,
      username: "Sixteen_letters1",
    });
  });

  it("refuses a name shorter than 3 or longer than 16", () => {
    assert.deepEqual(checkUsername("ab"), { ok: false, problem: "short" });
    assert.deepEqual(checkUsername(""), { ok: false, problem: "short" });
    assert.deepEqual(checkUsername("Seventeen_letters"), {
      ok: false,
      problem: "long",
    });
  });

  it("refuses other characters, accents and other scripts included", () => {
    assert.deepEqual(checkUsername("José"), {
      ok: false,
      problem: "characters",
    });
    assert.deepEqual(checkUsername("김민수"), {
      ok: false,
      problem: "characters",
    });
    assert.deepEqual(checkUsername("Matt!"), {
      ok: false,
      problem: "characters",
    });
  });

  it("refuses a leading or trailing space", () => {
    assert.deepEqual(checkUsername(" Matt"), { ok: false, problem: "spaces" });
    assert.deepEqual(checkUsername("Matt "), { ok: false, problem: "spaces" });
  });

  it("refuses offensive words, ignoring case and separators", () => {
    for (const name of ["Big FUCK", "Fuck99", "xx_nazi_xx", "Shithead"]) {
      assert.deepEqual(checkUsername(name), { ok: false, problem: "blocked" });
    }

    assert.deepEqual(checkUsername("s_h-i t"), {
      ok: false,
      problem: "blocked",
    });
  });

  it("lets real names that hold an offensive word pass", () => {
    for (const name of ["Nazir", "Ashith", "Scunthorpe", "Cockburn"]) {
      assert.deepEqual(checkUsername(name), { ok: true, username: name });
    }
  });

  it("refuses anything that isn't a string", () => {
    assert.deepEqual(checkUsername(42), { ok: false, problem: "characters" });
    assert.deepEqual(checkUsername(null), { ok: false, problem: "characters" });
  });
});

describe("username uniqueness", () => {
  it("is enforced by a unique index on the lowercased username", () => {
    const index = getTableConfig(user).indexes.find((i) => i.config.unique);
    const column = index?.config.columns.at(0);

    assert.ok(column && is(column, SQL));
    assert.equal(
      new PgDialect().sqlToQuery(column).sql,
      'lower("user"."username")',
    );
  });
});
