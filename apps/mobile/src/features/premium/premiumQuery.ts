import {
  type Premium,
  premiumFromJson,
} from "@fluency-arcade/core/features/premium/premium";
import { premiumAddress } from "@fluency-arcade/core/lib/apiAddresses";
import { queryOptions } from "@tanstack/react-query";

/**
 * Whether premium shows and the account has it, as the server says. Read
 * again whenever a screen asks and when the app comes to the front. The last
 * answer is kept for as long as the app runs, so it stands while a read loads
 * or the device is offline; it is keyed by the account, so it never shows for
 * another. `call` is the app's `api`, passed in so it can be tested without
 * a device.
 */
export const premiumQuery = (
  userId: string,
  call: (path: string) => Promise<Response>,
) =>
  queryOptions({
    queryKey: ["premium", userId],
    queryFn: async (): Promise<Premium> => {
      const response = await call(premiumAddress());
      const premium = premiumFromJson(await response.json());

      if (!premium) {
        throw new Error("Not an answer about premium");
      }

      return premium;
    },
    gcTime: Infinity,
  });
