/**
 * Unit tests for what a deployment says about itself.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

import { isProductionSite, siteUrl } from "./deployment.ts";

beforeEach(() => {
  for (const name of [
    "LIVE_SITE",
    "SITE_URL",
    "VERCEL_ENV",
    "VERCEL_PROJECT_PRODUCTION_URL",
  ]) {
    process.env[name] = "";
  }
});

describe("isProductionSite", () => {
  it("says no where nothing is set", () => {
    assert.equal(isProductionSite(), false);
  });

  it("says yes only where LIVE_SITE is exactly true", () => {
    process.env.LIVE_SITE = "false";
    assert.equal(isProductionSite(), false);
    process.env.LIVE_SITE = "true";
    assert.equal(isProductionSite(), true);
  });

  it("still goes by Vercel's own setting on today's site", () => {
    process.env.VERCEL_ENV = "preview";
    assert.equal(isProductionSite(), false);
    process.env.VERCEL_ENV = "production";
    assert.equal(isProductionSite(), true);
  });
});

describe("siteUrl", () => {
  it("is this machine where nothing is set", () => {
    assert.equal(siteUrl().href, "http://localhost:3000/");
  });

  it("is Vercel's production address on today's site", () => {
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "www.example.com";
    assert.equal(siteUrl().href, "https://www.example.com/");
  });

  it("is SITE_URL where it is set", () => {
    process.env.VERCEL_PROJECT_PRODUCTION_URL = "www.example.com";
    process.env.SITE_URL = "https://staging.example.com";
    assert.equal(siteUrl().href, "https://staging.example.com/");
  });
});
