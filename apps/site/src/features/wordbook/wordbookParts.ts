import { createContext, use } from "react";

import type { GameApp } from "../account/gameApp";
import type { WordbookData } from "./wordbookReads";

/** What the Wordbook's own parts read of the page they are on. */
interface PageParts {
  app: GameApp;
  /** The row the address opened, with its stats. */
  opened: WordbookData["opened"];
}

export const WordbookParts = createContext<PageParts | null>(null);

export function useWordbookParts(): PageParts {
  const parts = use(WordbookParts);

  if (!parts) {
    throw new Error("A Wordbook part is outside its page");
  }

  return parts;
}
