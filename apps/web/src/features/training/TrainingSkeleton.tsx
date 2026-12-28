import { getTranslations } from "next-intl/server";

import { Skeleton } from "../../components/Skeleton";

/** Under the training's bar while the account is read: nothing yet, as today's may be done, or have any one to four sets. */
export async function TrainingSkeleton() {
  const t = await getTranslations("nav");

  return <Skeleton status={t("loading")}>{null}</Skeleton>;
}
