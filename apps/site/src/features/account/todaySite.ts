/** A page the new website hasn't got yet, on today's site: the gallery and the word stats pages (#1549). `siteUrl` is the API's, which today's site answers. */
export const todayUrl = (siteUrl: string, path: string) =>
  new URL(path, siteUrl).href;
