import { en } from "@fluency-arcade/core/i18n/en";
import meta from "@fluency-arcade/core/packs/es-en/meta.json";
import { expect, type Page } from "@playwright/test";

import { expectHydrated } from "./hydration";
import { t } from "./text";

/** The study screen's options board (#1090). */
export const studyBoard = (page: Page) =>
  page.getByRole("region", { name: en.study.board.title });

/** One of the board's rows that open a list, by its label (`en.study.board.deck`): the browser's own menu. */
export const option = (page: Page, label: string) =>
  studyBoard(page).getByRole("combobox", { name: label, exact: true });

/** SIZE's slider. */
export const sizeSlider = (page: Page) =>
  studyBoard(page).getByRole("slider", { name: en.study.board.size });

/** The line a row draws, under its unseen menu: its label, value and DECK's count. */
export const optionLine = (page: Page, label: string) =>
  option(page, label).locator("..");

/** A row shows `value` as its chosen one. */
export async function expectOption(page: Page, label: string, value: string) {
  await expect(option(page, label).locator("option:checked")).toHaveText(value);
  await expect(optionLine(page, label)).toContainText(value);
}

/** A choice in a row's list. */
export const choice = (page: Page, label: string, value: string) =>
  option(page, label).locator("option").filter({ hasText: value });

/** DIRECTION's single ways in PACK, as the row shows them. */
export const TO_TARGET = t("study.board.way", {
  from: meta.base.code.toUpperCase(),
  to: meta.target.code.toUpperCase(),
});
export const TO_BASE = t("study.board.way", {
  from: meta.target.code.toUpperCase(),
  to: meta.base.code.toUpperCase(),
});

/** Study mode, once its board has hydrated. */
export async function openStudy(page: Page, url = "/study/session") {
  await page.goto(url);
  await expectHydrated(option(page, en.study.board.deck));
}

/** Picks `value` from a row's list; a greyed one fails. */
export async function pickOption(page: Page, label: string, value: string) {
  await option(page, label).selectOption({ label: value });
  await expectOption(page, label, value);
}

/** START, reading STUDY N. */
export const startStudy = (page: Page, n: number) =>
  page.getByRole("button", {
    name: t("study.studyCount", { n }),
    exact: true,
  });
