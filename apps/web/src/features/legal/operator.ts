/**
 * Who runs the site and how to reach them, read from `OPERATOR_NAME` and `OPERATOR_EMAIL` so no
 * personal details sit in the source. A production build throws when either is missing, so
 * the live legal pages never show placeholders; every other environment falls back to them.
 */
export function operatorFrom(
  env: Readonly<Record<string, string | undefined>>,
  production: boolean,
) {
  const name = env.OPERATOR_NAME?.trim();
  const email = env.OPERATOR_EMAIL?.trim();

  if (production && (!name || !email)) {
    const missing = [!name && "OPERATOR_NAME", !email && "OPERATOR_EMAIL"]
      .filter(Boolean)
      .join(" and ");

    throw new Error(
      `The production build is missing ${missing}. The Privacy Policy and Terms of Service name the operator: set what's missing in Vercel's Production environment and redeploy.`,
    );
  }

  return {
    name: name || "Site operator",
    email: email || "contact@example.com",
  };
}
