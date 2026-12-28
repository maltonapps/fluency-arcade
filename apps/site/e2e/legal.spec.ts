import { en } from "@fluency-arcade/core/i18n/en";
import { expect, test } from "@playwright/test";

test("the legal pages the app stores link to work with no JavaScript", async ({
  page,
}) => {
  await page.goto("/privacy#deleting-your-data");
  await expect(page.locator("#deleting-your-data")).toBeInViewport();

  await page.goto("/terms");
  await expect(
    page.getByRole("link", { name: "operator@e2e.invalid" }).first(),
  ).toHaveAttribute("href", "mailto:operator@e2e.invalid");
  await page.getByRole("link", { name: en.legal.privacyTitle }).click();
  await expect(page).toHaveURL("/privacy");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: en.legal.privacyTitle.toUpperCase(),
    }),
  ).toBeVisible();

  await page.goto("/credits");
  await expect(
    page.getByRole("link", { name: "react-router", exact: true }),
  ).toBeVisible();
});

test("today's sharing image address still answers with an image", async ({
  request,
}) => {
  const image = await request.get("/opengraph-image");

  expect(image.headers()["content-type"]).toBe("image/png");
});
