import { envText } from "@/lib/envText";

/**
 * The server the app signs in to and saves games on: the local web app in
 * development (`.env.development`), the live one in a Release build
 * (`.env.production`) or when neither is set.
 */
export const API_URL = envText(
  process.env.EXPO_PUBLIC_API_URL,
  "https://www.fluencyarcade.com",
);

/** The website, for its Credits, Privacy Policy and Terms: the server's own address unless set. */
export const SITE_URL = envText(process.env.EXPO_PUBLIC_SITE_URL, API_URL);
