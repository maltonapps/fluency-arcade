import "./fonts.css";
import "./web.css";

/** A browser loads the two fonts from `fonts.css`, each part when a screen first draws one of its letters, so nothing waits for them. */
export const useAppFonts = () => true;
