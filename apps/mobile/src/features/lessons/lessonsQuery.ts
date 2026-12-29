import {
  type LessonsRead,
  lessonsReadFromJson,
} from "@fluency-arcade/core/features/lessons/lessonsJson";
import { lessonsAddress } from "@fluency-arcade/core/lib/apiAddresses";
import { queryOptions } from "@tanstack/react-query";

import { readSignal } from "../account/readLimit.ts";

/**
 * The word lessons the account has done in the pack (#1481), on any device.
 * Read whenever LESSONS opens and again once a lesson finished here is sent
 * (`heldLessons`). `call` is the app's `api`, passed in so it can be tested
 * without a device.
 */
export const lessonsQuery = (
  packId: string,
  call: (path: string, init: { signal: AbortSignal }) => Promise<Response>,
) =>
  queryOptions({
    queryKey: ["lessons", packId],
    queryFn: async (context): Promise<LessonsRead> => {
      const response = await call(lessonsAddress(packId), {
        signal: readSignal(context),
      });
      const read = lessonsReadFromJson(await response.json());

      if (!read) {
        throw new Error("Not a lessons read");
      }

      return read;
    },
  });
