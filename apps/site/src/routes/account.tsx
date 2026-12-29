import { courseLang } from "@fluency-arcade/core/i18n/courseLang";
import { getPackShell } from "@fluency-arcade/core/packs/index";
import { env } from "cloudflare:workers";
import { Outlet, type ShouldRevalidateFunctionArgs } from "react-router";

import { courseOf } from "../features/account/course";
import { COURSE_PARAM } from "../features/account/courseLink";
import { INTERFACE_TEXT } from "../features/account/InterfaceText";
import type { Route } from "./+types/account";

/** What every signed-in page's screen shows whatever its read gives: the course, its language and the game app. Read apart from the page (`useFrame`), so a page that didn't load still has it. */
export function loader({ request }: Route.LoaderArgs) {
  const { packId, asked } = courseOf(request);

  return {
    lang: courseLang(packId),
    shell: getPackShell(packId),
    app: {
      appUrl: env.PLAY_URL,
      siteUrl: new URL(request.url).origin,
      packId,
    },
    asked,
  };
}

/** Only another course changes it. */
export const shouldRevalidate = ({
  currentUrl,
  nextUrl,
}: ShouldRevalidateFunctionArgs) =>
  currentUrl.searchParams.get(COURSE_PARAM) !==
  nextUrl.searchParams.get(COURSE_PARAM);

/** The signed-in pages, in their course's language. */
export default function Account({ loaderData }: Route.ComponentProps) {
  const Text = INTERFACE_TEXT[loaderData.lang];

  return (
    <Text>
      <Outlet />
    </Text>
  );
}
