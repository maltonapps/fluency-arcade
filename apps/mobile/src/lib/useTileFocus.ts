import type { ComponentRef, RefObject } from "react";
import type { View } from "react-native";

/** Keeps the keyboard's focus on the board, for a browser (`useTileFocus.web.ts`); a phone's screens take no keys. */
export const useTileFocus = (
  _grid: RefObject<ComponentRef<typeof View> | null>,
  _board: {
    /** The board is on, on a desktop. */
    live: boolean;
    /** A new array is a new board. */
    tiles: readonly unknown[] | undefined;
    /** Changes when a pair leaves the board, where tiles do. */
    animating?: readonly unknown[];
    /** The tiles to a row, or to each, which a resized window changes. */
    columns: number | string;
  },
) => undefined;
