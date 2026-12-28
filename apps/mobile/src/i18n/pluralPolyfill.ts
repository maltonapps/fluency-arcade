// Hermes has no Intl.PluralRules, which use-intl needs for the shared ICU
// plural messages ("# ITEMS", "Due again in # days"): the polyfill adds it,
// with the rules of every interface language (`PLURAL_RULES`; ADR 0023,
// ADR 0037). Matt approved it (2026-12-08). Formatters are made at render,
// after every import has run.
import "@formatjs/intl-pluralrules/polyfill.js";
import "./pluralRules";
