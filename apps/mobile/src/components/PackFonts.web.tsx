import {
  getPackShell,
  nativeNameFontStack,
} from "@fluency-arcade/core/packs/index";

/** Draws the course's own letters (Japanese's, Chinese's) with its pack's fonts on every screen, dialogs included: `--pack-fonts`, which `fonts` in `theme.ts` ends in. */
export function PackFonts({ packId }: { packId: string | null }) {
  const system =
    packId === null ? undefined : getPackShell(packId).meta.fonts?.system;

  return (
    system && (
      <style>{`:root { --pack-fonts: ${nativeNameFontStack(system)}; }`}</style>
    )
  );
}
