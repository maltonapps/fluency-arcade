/** The gestures every browser lets start speech: a touch's pointer events aren't one to iOS. */
const SPEECH_GESTURES = new Set(["touchend", "click", "keydown"]);

/**
 * iOS Safari lets a page's first `speechSynthesis.speak()` through only inside
 * a gesture (#1037), and the first saying of a listening round comes from a
 * timer, so the first gesture that may start speech speaks once, silently.
 * Returns whether speech is unlocked.
 */
export function createSpeechUnlock(speak: () => void) {
  let spoken = false;

  return (gesture: string) => {
    if (!spoken && SPEECH_GESTURES.has(gesture)) {
      spoken = true;
      speak();
    }

    return spoken;
  };
}

/** The page's speech unlock, run by the gesture listener in sound.ts. */
export const unlockSpeech = createSpeechUnlock(() => {
  if (typeof speechSynthesis === "undefined") {
    return;
  }

  const silence = new SpeechSynthesisUtterance(" ");

  silence.volume = 0;
  speechSynthesis.speak(silence);
});
