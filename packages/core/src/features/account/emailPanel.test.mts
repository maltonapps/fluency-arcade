/**
 * Unit tests for what the sign-in panel's email part shows after each request.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { z } from "zod";

import {
  afterConfirmLink,
  afterEmailRequest,
  emailFormProblem,
  isEmailMode,
  isProblem,
  keptPassword,
} from "./emailPanel.ts";

describe("afterEmailRequest", () => {
  it("says to check your email after creating an account", () => {
    assert.deepEqual(afterEmailRequest("signUp", null), {
      mode: "signUp",
      notice: "checkEmail",
    });
  });

  it("says a link was sent after FORGOT PASSWORD?, whether or not the email has an account", () => {
    assert.deepEqual(afterEmailRequest("forgot", null), {
      mode: "forgot",
      notice: "linkSent",
    });
  });

  it("goes back to SIGN IN once a new password is saved", () => {
    assert.deepEqual(afterEmailRequest("reset", null), {
      mode: "signIn",
      notice: "passwordSaved",
    });
  });

  it("shows nothing more after signing in", () => {
    assert.deepEqual(afterEmailRequest("signIn", null), {
      mode: "signIn",
      notice: null,
    });
  });

  it("says the email and password don't match", () => {
    assert.deepEqual(afterEmailRequest("signIn", "INVALID_EMAIL_OR_PASSWORD"), {
      mode: "signIn",
      notice: "wrong",
    });
  });

  it("says to confirm the email first, which sends the link again", () => {
    assert.deepEqual(afterEmailRequest("signIn", "EMAIL_NOT_VERIFIED"), {
      mode: "signIn",
      notice: "confirmFirst",
    });
  });

  it("asks for a longer password", () => {
    assert.deepEqual(afterEmailRequest("signUp", "PASSWORD_TOO_SHORT"), {
      mode: "signUp",
      notice: "tooShort",
    });
    assert.deepEqual(afterEmailRequest("reset", "PASSWORD_TOO_SHORT"), {
      mode: "reset",
      notice: "tooShort",
    });
  });

  it("asks for a shorter password", () => {
    assert.deepEqual(afterEmailRequest("signUp", "PASSWORD_TOO_LONG"), {
      mode: "signUp",
      notice: "tooLong",
    });
  });

  it("says when the email isn't one", () => {
    assert.deepEqual(afterEmailRequest("signUp", "INVALID_EMAIL"), {
      mode: "signUp",
      notice: "badEmail",
    });
  });

  it("sends a player whose reset link ran out back to FORGOT PASSWORD?", () => {
    assert.deepEqual(afterEmailRequest("reset", "INVALID_TOKEN"), {
      mode: "forgot",
      notice: "linkExpired",
    });
  });

  it("says it didn't work for anything else, offline included", () => {
    assert.deepEqual(afterEmailRequest("forgot", "TOO_MANY_REQUESTS"), {
      mode: "forgot",
      notice: "failed",
    });
    assert.deepEqual(afterEmailRequest("signIn", undefined), {
      mode: "signIn",
      notice: "failed",
    });
  });
});

describe("emailFormProblem", () => {
  it("names an empty or malformed email", () => {
    for (const mode of ["signIn", "signUp", "forgot"] as const) {
      for (const email of ["", "  ", "abc", "abc@", "abc@gmail", "a b@c.com"]) {
        assert.equal(emailFormProblem(mode, email, "hunter22"), "badEmail");
      }
    }
  });

  it("names an empty password, after the email", () => {
    assert.equal(emailFormProblem("signIn", "a@b.com", ""), "noPassword");
    assert.equal(emailFormProblem("signUp", "a@b.com", ""), "noPassword");
    assert.equal(emailFormProblem("signUp", "abc", ""), "badEmail");
  });

  it("asks no password of FORGOT PASSWORD?, which has no field for one", () => {
    assert.equal(emailFormProblem("forgot", "a@b.com", ""), null);
  });

  it("sends a good email, spaces around it included, and leaves the password's length to the server", () => {
    assert.equal(emailFormProblem("signIn", " a@b.com ", "x"), null);
  });

  it("takes exactly the emails the server takes", () => {
    for (const email of [
      "first.last+tag@mail.example.co.uk",
      "o'neil_9@ex-ample.org",
      "A@B.COM",
      "a..b@c.com",
      ".a@c.com",
      "a.@c.com",
      "a@b.c",
      "a@-b.com",
      "a@b..com",
      "ä@b.com",
      "a@bücher.de",
      "a@b@c.com",
      "a@gmail,com",
    ]) {
      assert.equal(
        emailFormProblem("signUp", email, "hunter22") === null,
        z.email().safeParse(email).success,
        email,
      );
    }
  });
});

describe("isProblem", () => {
  it("tells problems from good news", () => {
    assert.equal(isProblem("wrong"), true);
    assert.equal(isProblem("failed"), true);
    assert.equal(isProblem("checkEmail"), false);
    assert.equal(isProblem("passwordSaved"), false);
  });
});

describe("isEmailMode", () => {
  it("reads the panel's states from a form field", () => {
    assert.equal(isEmailMode("signUp"), true);
    assert.equal(isEmailMode("reset"), true);
  });

  it("refuses anything else", () => {
    assert.equal(isEmailMode("admin"), false);
    assert.equal(isEmailMode(null), false);
  });
});

describe("keptPassword", () => {
  it("keeps the typed password between SIGN IN and CREATE ACCOUNT (#1339)", () => {
    assert.equal(keptPassword("signIn", "signUp", "hunter22"), "hunter22");
    assert.equal(keptPassword("signUp", "signIn", "hunter22"), "hunter22");
  });

  it("drops it on every other switch", () => {
    // FORGOT PASSWORD? has no password field, and a new password is not the old one.
    assert.equal(keptPassword("signIn", "forgot", "hunter22"), "");
    assert.equal(keptPassword("forgot", "signIn", "hunter22"), "");
    assert.equal(keptPassword("reset", "signIn", "hunter22"), "");
  });
});

describe("afterConfirmLink", () => {
  // Each code Better Auth's verify-email sends the browser back with.
  for (const code of ["TOKEN_EXPIRED", "INVALID_TOKEN", "USER_NOT_FOUND"]) {
    it(`opens SIGN IN, which sends a new link, on ${code}`, () => {
      assert.deepEqual(afterConfirmLink(code), {
        mode: "signIn",
        notice: "linkExpired",
      });
    });
  }

  it("leaves a provider's code, and none, to the provider's line", () => {
    assert.equal(afterConfirmLink("access_denied"), null);
    assert.equal(afterConfirmLink(null), null);
  });
});
