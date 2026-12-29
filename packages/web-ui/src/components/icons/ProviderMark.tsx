import { PROVIDER_MARKS } from "@fluency-arcade/core/features/account/methodMarks";
import type { ProviderId } from "@fluency-arcade/core/features/account/providers";

/** Each provider's own mark (`PROVIDER_MARKS`). */
export function ProviderMark({
  provider,
  className,
}: {
  provider: ProviderId;
  className?: string;
}) {
  const { viewBox, paths } = PROVIDER_MARKS[provider];

  return (
    <svg viewBox={viewBox} className={className} aria-hidden="true">
      {paths.map((path) => (
        <path key={path.fill} {...path} />
      ))}
    </svg>
  );
}
