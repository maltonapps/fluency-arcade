import a from "./account.module.css";

/** The account's initial in a square: the chip's, or larger at the menu's head. */
export function AccountInitial({
  name,
  large,
}: {
  name: string;
  large?: boolean;
}) {
  // By code point, so an initial outside the Basic Multilingual Plane isn't cut in half.
  const initial = Array.from(name.trim())[0]?.toUpperCase() ?? "?";

  return (
    <span
      className={`${a.initial} ${large ? a.initialLarge : ""}`}
      aria-hidden="true"
    >
      {initial}
    </span>
  );
}
