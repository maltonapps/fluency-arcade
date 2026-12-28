// Sentry's Expo config: Expo's default Metro config, plus the debug ids that
// match a release build's source maps to its crash reports (ADR 0020). The
// web build leaves out replays and the feedback form, which it never uses.
const { getSentryExpoConfig } = require("@sentry/react-native/metro");
const { request } = require("node:http");

const config = getSentryExpoConfig(__dirname, {
  includeWebReplay: false,
  includeWebFeedback: false,
});

/**
 * Development only: in a browser the app calls the API at `/api` on its own
 * address, which here is Metro's. This passes those calls on to the website
 * running at `EXPO_PUBLIC_API_URL` (README: The game app in a browser).
 */
function passApiOn(req, res, next) {
  if (!req.url.startsWith("/api/")) {
    return next();
  }

  const { hostname, port } = new URL(process.env.EXPO_PUBLIC_API_URL);
  const passed = request(
    { hostname, port, path: req.url, method: req.method, headers: req.headers },
    (answer) => {
      res.writeHead(answer.statusCode, answer.headers);
      answer.pipe(res);
    },
  );

  passed.on("error", () => {
    res.writeHead(502).end();
  });
  req.pipe(passed);
}

const { enhanceMiddleware } = config.server;

config.server.enhanceMiddleware = (metro, server) => {
  const rest = enhanceMiddleware ? enhanceMiddleware(metro, server) : metro;

  return (req, res, next) => passApiOn(req, res, () => rest(req, res, next));
};

module.exports = config;
