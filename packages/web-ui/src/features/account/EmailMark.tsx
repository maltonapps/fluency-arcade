import { EMAIL_MARK } from "@fluency-arcade/core/features/account/methodMarks";

/** The pixel envelope of the account page's EMAIL sign-in method. */
export function EmailMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox={EMAIL_MARK.viewBox}
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      <path fill="currentColor" d={EMAIL_MARK.d} />
    </svg>
  );
}
