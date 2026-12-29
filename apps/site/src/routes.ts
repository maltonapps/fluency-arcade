import {
  index,
  layout,
  route,
  type RouteConfig,
} from "@react-router/dev/routes";

/** Any other address gets React Router's own 404, which root.tsx draws (`ErrorBoundary`). */
export default [
  route("learn/:language", "routes/learn.tsx"),
  route("learn/:language/:game", "routes/learnGame.tsx"),
  layout("routes/account.tsx", [
    index("routes/home.tsx"),
    route("account", "routes/accountPage.tsx"),
    route("wordbook", "routes/wordbook.tsx"),
    route("wordbook/progress", "routes/progress.tsx"),
    route("wordbook/gallery", "routes/gallery.tsx"),
    route("wordbook/words/:itemId", "routes/wordPage.tsx"),
  ]),
  route("account/menu", "routes/menuStats.ts"),
  route("wordbook/stats", "routes/wordStats.ts"),
  route("privacy", "routes/privacy.tsx"),
  route("terms", "routes/terms.tsx"),
  route("credits", "routes/credits.tsx"),
  route("sitemap.xml", "routes/sitemap.ts"),
  route("robots.txt", "routes/robots.ts"),
] satisfies RouteConfig;
