import {
  DEFAULT_INTERFACE_LANG,
  type InterfaceLang,
  interfaceLangInfo,
  isInterfaceLang,
} from "@fluency-arcade/core/i18n/interfaceLangs";
import type { ReactNode } from "react";
import {
  isRouteErrorResponse,
  Links,
  type LinksFunction,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useMatches,
  useRouteError,
} from "react-router";

import type { Route } from "./+types/root";
import { MessagePage } from "./components/MessagePage";
import wordsLatin from "./fonts/jua-latin.woff2?url";
import pixelLatin from "./fonts/pixelify-sans-latin.woff2?url";

import "./fonts/fonts.css";
import "@fluency-arcade/web-ui/globals.css";

const preloadFont = (href: string) =>
  ({
    rel: "preload",
    href,
    as: "font",
    type: "font/woff2",
    crossOrigin: "anonymous",
  }) as const;

export const links: LinksFunction = () => [
  preloadFont(pixelLatin),
  preloadFont(wordsLatin),
  { rel: "icon", href: "/icon.png", sizes: "32x32", type: "image/png" },
  {
    rel: "apple-touch-icon",
    href: "/apple-icon.png",
    sizes: "180x180",
    type: "image/png",
  },
];

/** The language the shown route's loader, or its layout's, names (`lang`); the default one on an error page. */
function usePageLang(): InterfaceLang {
  for (const { loaderData } of useMatches().toReversed()) {
    if (
      typeof loaderData === "object" &&
      loaderData !== null &&
      "lang" in loaderData &&
      isInterfaceLang(loaderData.lang)
    ) {
      return loaderData.lang;
    }
  }

  return DEFAULT_INTERFACE_LANG;
}

/** Whether the shown page runs in the browser: its route's `handle` says `scripts`, and it isn't the plain error page below in its place. */
function useScripts() {
  const failed = useRouteError() != null;

  return (
    useMatches().some(
      ({ handle }) =>
        typeof handle === "object" && handle !== null && "scripts" in handle,
    ) && !failed
  );
}

/**
 * Every page's document. A public page leaves out React Router's
 * `<Scripts />`, its own way to serve plain HTML: these pages only have links,
 * so they work the same with no JavaScript, and none is sent. A signed-in page
 * has them.
 */
export function Layout({ children }: { children: ReactNode }) {
  const lang = usePageLang();
  const scripts = useScripts();
  const { dir, wordBreak } = interfaceLangInfo(lang);

  return (
    <html lang={lang} dir={dir} style={{ wordBreak }}>
      <head>
        <meta charSet="utf-8" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, interactive-widget=resizes-content"
        />
        <meta name="theme-color" content="#2A2440" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        {scripts && (
          <>
            <ScrollRestoration />
            <Scripts />
          </>
        )}
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

/** A page that can't be shown: an unknown address, or an error. */
export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return (
    <MessagePage
      message={
        isRouteErrorResponse(error) && error.status === 404
          ? "notFound"
          : "error"
      }
    />
  );
}
