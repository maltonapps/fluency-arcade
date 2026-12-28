import { operatorFrom } from "@fluency-arcade/web-ui/features/legal/operator.ts";

const { OPERATOR_NAME, OPERATOR_EMAIL, PROD } = import.meta.env;

/** Who runs the site. Any build can go live, so every build needs both settings; only `pnpm dev:site` shows placeholders. */
export const OPERATOR = operatorFrom({ OPERATOR_NAME, OPERATOR_EMAIL }, PROD);
