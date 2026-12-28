import { CONFIRMED_PATH } from "@fluency-arcade/core/features/account/emailPanel";

import { SITE_URL } from "@/config/addresses";

/**
 * Where a new account's confirm link lands: the website. A full address, as
 * the Expo plugin would turn a path into a link back into the app.
 */
export const confirmedAddress = () => `${SITE_URL}${CONFIRMED_PATH}`;
