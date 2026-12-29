import { withCourse } from "./courseLink.ts";

/**
 * Where a visitor lands with no page of their own to go back to: after
 * choosing a new password, after deleting the account, and at an account's
 * page signed out. The Wordbook, until the home page exists.
 */
export const landingPath = (asked: string | null) =>
  withCourse("/wordbook", asked);
