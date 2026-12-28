/** A request sent as the signed-in account: the browser adds the session's cookie itself, on the page's own address. */
export const withSession = (init: RequestInit = {}): RequestInit => ({
  ...init,
  credentials: "same-origin",
});
