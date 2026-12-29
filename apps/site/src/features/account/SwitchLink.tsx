import type { ComponentProps } from "react";
import { Link, useSearchParams } from "react-router";

import { COURSE_PARAM, withCourse } from "./courseLink";

/** A link to the same page in another window, breakdown, time range or games, in the course this page's address names: the page stays where it is scrolled. One component for good: a new one each render would drop the pressed link's focus. */
export function SwitchLink({
  href,
  ...props
}: ComponentProps<"a"> & { href: string }) {
  const [params] = useSearchParams();

  return (
    <Link
      {...props}
      to={withCourse(href, params.get(COURSE_PARAM))}
      preventScrollReset
    />
  );
}
