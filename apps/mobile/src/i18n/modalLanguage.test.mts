/**
 * Every pop-up names the interface language for VoiceOver: a React Native
 * `Modal` is shown outside the screen's view, so it doesn't take `Screen`'s
 * language (`langProps`) and sets its own on its modal view.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

const SRC = join(import.meta.dirname, "..");

/** Each `<View … accessibilityViewIsModal …>` opening tag in the app's source, with its file. */
function modalViews(): { file: string; tag: string }[] {
  return readdirSync(SRC, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".tsx"))
    .flatMap((file) =>
      [...readFileSync(join(SRC, file), "utf8").matchAll(/<View\b[^>]*>/g)]
        .map(([tag]) => ({ file, tag }))
        .filter(({ tag }) => tag.includes("accessibilityViewIsModal")),
    );
}

describe("pop-ups", () => {
  it("each modal view names the interface language", () => {
    const views = modalViews();

    assert.ok(views.length >= 3);

    for (const { file, tag } of views) {
      assert.match(tag, /\.\.\.langProps\(/, file);
    }
  });
});
