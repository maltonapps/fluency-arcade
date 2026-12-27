# Premium is one row per account, answered by one server function

Premium (#1423) is sold in the app and on the website and belongs to the account (#1433, 2026-12-27). RevenueCat keeps track of who has paid (Matt); this is how the rest of the game knows.

**The table.** `premium` holds one row per account that has had a subscription or free trial: whether it is active, until when, the plan (yearly or monthly), where it was bought (Apple, Google or the website), whether it renews, whether its free trial is unused, on or used, and when we last heard. It is our copy of what RevenueCat knows, so a page never waits for RevenueCat, and it goes with the account when that is deleted. The row stays after premium ends, so a used trial is remembered. Filling it comes with buying (#1437); until then only the Demo Player script writes it, on the dev database.

**The rule.** An account has premium while its row is active and its end date is ahead. Cancelling only turns renewing off, so it counts until the paid time ends. A refund makes the row inactive, so it stops at once, whatever the end date. A free trial is a row like any other. A guest never has premium.

**One function answers.** `readPremium` (`apps/web/src/features/premium/server/data/premium.ts`) is the only code that reads the table to answer "does this account have premium?". The website asks it on the server and the app asks it through `GET /api/account/premium`. The account always comes from the session, and nothing trusts what the browser or app says it has: whatever premium unlocks on the server asks `readPremium` itself. It reads the table each time, with no cache across requests, or a refunded account would keep premium for as long as the cache.

**One switch.** `PREMIUM_ON_SALE` (`apps/web/src/config/premium.ts`) is false until premium goes on sale. While it is false the live site hides all of premium and no account has it, an active row included; development, previews and browser tests show it (`isProductionSite()`), so no env var is needed. The answer carries `onSale` beside `premium`, so an app already installed shows premium only when the server says so.

**In the app.** The answer is kept by TanStack Query for as long as the app runs, keyed by the account, and read again when the app comes to the front. While a read loads or the device is offline, the last answer stands. It isn't written to the device, so after a full close with no connection the app doesn't know about premium until it is back online.

**Rejected.** Asking RevenueCat on every read: every page would wait on another service and fail with it. A premium flag on `user`: Better Auth owns that table and sends its fields with the session, whose cookie keeps them for five minutes. An env var for the switch: one more setting to keep right in every environment.
