import {
  askThroughEntrance,
  setUpApiEntrance,
} from "../../../site/src/features/account/apiEntrance.ts";

type Env = { API: Parameters<typeof setUpApiEntrance>[0] };

/** Reads the API for a visitor with the website's own code, and gives back its answer as it is. */
export default {
  fetch(request: Request, { API }: Env) {
    const { pathname, search } = new URL(request.url);

    setUpApiEntrance(API);

    return askThroughEntrance(request, pathname + search, {
      headers: request.headers,
    });
  },
};
