import { envText } from "@/lib/envText";

/** In a browser the API is at `/api` on the page's own address. */
export const API_URL = "";

/** The website, which has the Wordbook, Progress, Credits, Privacy Policy and Terms. */
export const SITE_URL = envText(
  process.env.EXPO_PUBLIC_SITE_URL,
  "https://www.fluencyarcade.com",
);
