/**
 * Unit tests for a browser window's desktop sizes (#1525).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { boardRoom, fluid, wideSize } from "./wideSize.ts";

describe("wideSize", () => {
  it("is null under 600 wide, where a phone's layout stays", () => {
    assert.equal(wideSize(599, 900), null);
    assert.notEqual(wideSize(600, 900), null);
  });

  it("steps up with the window as the website's --s does", () => {
    const step = (width: number, height: number) => wideSize(width, height)?.s;

    assert.equal(step(1366, 608), 1);
    assert.equal(step(768, 1024), 1.15);
    assert.equal(step(1280, 800), 1.2);
    assert.equal(step(1440, 900), 1.4);
    assert.equal(step(1920, 1080), 1.65);
    assert.equal(step(2560, 1440), 2);
  });

  it("is upright only for a tablet held upright, under 1200 wide", () => {
    assert.equal(wideSize(768, 1024)?.upright, true);
    assert.equal(wideSize(1024, 768)?.upright, false);
    assert.equal(wideSize(1200, 1600)?.upright, false);
  });

  it("is a desktop's from 1200 wide, whatever its height", () => {
    assert.equal(wideSize(1199, 800)?.desktop, false);
    assert.equal(wideSize(1200, 800)?.desktop, true);
    assert.equal(wideSize(1200, 1600)?.desktop, true);
  });

  it("has room for game over's strip of the scene from 500 high, as the website", () => {
    assert.equal(wideSize(1280, 499)?.strip, false);
    assert.equal(wideSize(1280, 500)?.strip, true);
  });

  it("gives a duel's height inside its margins, before the step, no taller than its frame", () => {
    const tall = (width: number, height: number) =>
      Math.round(wideSize(width, height, "duel")?.tall ?? 0);

    assert.equal(tall(1366, 608), 560);
    assert.equal(tall(1280, 800), 619);
    // The website's frame is 820 with its margins.
    assert.equal(tall(768, 1024), 772);
  });

  it("steps a menu page as the website's --s-menu does", () => {
    const step = (width: number, height: number) =>
      wideSize(width, height, "menu")?.s;

    assert.equal(step(1024, 768), 1);
    assert.equal(step(768, 1024), 1.15);
    assert.equal(step(1280, 759), 1);
    assert.equal(step(1280, 800), 1.25);
    assert.equal(step(1440, 900), 1.25);
    assert.equal(step(1920, 1080), 1.5);
    assert.equal(step(2560, 1440), 1.8);
  });

  it("caps a menu page's frame lower on a tablet, and lower still upright", () => {
    const widest = (width: number, height: number) =>
      wideSize(width, height, "menu")?.frame.maxWidth;

    assert.equal(widest(1280, 800), 1232);
    assert.equal(widest(1199, 800), 1140);
    assert.equal(widest(1199, 1600), 696);
  });

  it("caps the Wordbook's frame lower on a desktop alone", () => {
    const widest = (width: number, height: number) =>
      wideSize(width, height, "wordbook")?.frame.maxWidth;

    assert.equal(widest(1280, 800), 1144);
    assert.equal(widest(1199, 800), 1140);
    assert.equal(widest(1199, 1600), 696);
    assert.equal(wideSize(1920, 1080, "wordbook")?.s, 1.5);
  });

  it("has a short bar while the page leaves a title less than 720 pixels", () => {
    const short = (width: number, height: number) =>
      wideSize(width, height, "menu")?.shortBar;

    assert.equal(short(799, 600), true);
    assert.equal(short(800, 600), false);
    // An upright tablet: its margins are larger, at a larger step.
    assert.equal(short(768, 1024), true);
    assert.equal(short(1024, 1366), false);
  });

  it("gives a menu page's room inside its margins, before the step", () => {
    const inside = (width: number, height: number) =>
      Math.round(wideSize(width, height, "menu")?.inside ?? 0);

    // The website's own frame, measured in a browser and divided by its step.
    assert.equal(inside(1024, 768), 944);
    assert.equal(inside(1280, 800), 944);
    assert.equal(inside(1920, 1080), 1152);
    assert.equal(inside(768, 1024), 612);
  });

  it("caps a duel's frame at the website's 860 by 820, at the game's steps", () => {
    const duel = wideSize(1280, 800, "duel");

    assert.equal(duel?.s, 1.2);
    assert.equal(duel.zoomed, false);
    assert.equal(duel.frame.maxWidth, 860);
    assert.equal(duel.frame.maxHeight, 820);
    assert.equal(wideSize(1280, 800)?.frame.maxHeight, undefined);
  });

  it("is low where the website's short layout starts, 472 inside its margins", () => {
    assert.equal(wideSize(1366, 520)?.low, true);
    assert.equal(wideSize(1366, 521)?.low, false);
    assert.equal(wideSize(1366, 608)?.low, false);
  });
});

/** The desktop sizes for a duel in a window known to have them. */
const duelIn = (width: number, height: number) =>
  wideSize(width, height, "duel") ?? assert.fail("too narrow");

describe("fluid", () => {
  it("follows the window's width between its least and most, before the step", () => {
    const prompt = { least: 40, vw: 10, most: 88 };

    // 10vw is 102.4 pixels, at a step of 1.2.
    assert.equal(Math.round(10 * fluid(prompt, duelIn(1024, 768))), 853);
    assert.equal(fluid(prompt, duelIn(1920, 1080)), 88);
    assert.equal(fluid({ ...prompt, least: 70 }, duelIn(600, 700)), 70);
  });
});

describe("boardRoom", () => {
  it("is the frame's widest inside its margins and the board's edges", () => {
    assert.equal(boardRoom(duelIn(1280, 800)), 812);
  });

  it("is the window's in one narrower than that", () => {
    assert.equal(boardRoom(duelIn(700, 600)), 652);
  });
});
