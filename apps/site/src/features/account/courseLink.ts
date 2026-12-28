/** The address's parameter that picks a course, as on the game app's PLAY links. */
export const COURSE_PARAM = "course";

/** A path of this site that keeps the course the address named, so two tabs can show two courses. */
export function withCourse(path: string, asked: string | null): string {
  if (!asked) {
    return path;
  }

  return `${path}${path.includes("?") ? "&" : "?"}${COURSE_PARAM}=${encodeURIComponent(asked)}`;
}
