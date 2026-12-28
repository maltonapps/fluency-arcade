import type { useTranslations } from "use-intl";

/**
 * use-intl's translator for every message (`useTranslations()`, or next-intl's
 * `getTranslations()`), for helpers and screens that get their interface text
 * from outside a component.
 */
export type Translator = ReturnType<typeof useTranslations<never>>;
