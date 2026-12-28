import { PixelifySans_400Regular } from "@expo-google-fonts/pixelify-sans/400Regular";
import { PixelifySans_700Bold } from "@expo-google-fonts/pixelify-sans/700Bold";
import { useFonts } from "expo-font";

import wordsFont from "../../assets/fonts/FluencyWords-Regular.ttf";

/** Loads the two fonts; true once they are in. */
export function useAppFonts(): boolean {
  const [loaded] = useFonts({
    PixelifySans_400Regular,
    PixelifySans_700Bold,
    FluencyWords: wordsFont,
  });

  return loaded;
}
