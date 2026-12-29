import { expect, test } from "@playwright/test";

test("the home page's address, not built yet, is a plain 404 with no JavaScript", async ({
  request,
}) => {
  const answer = await request.get("/");

  expect(answer.status()).toBe(404);
  expect(await answer.text()).not.toMatch(/<script|\.js"/);
});
