/** Marks text, a box or a control with its language, so a screen reader says it in that voice: React Native's own prop, where a browser has `lang` (`langProps.web.ts`). */
export const langProps = (code: string) => ({ accessibilityLanguage: code });
