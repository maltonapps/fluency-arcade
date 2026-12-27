/**
 * What the server says of premium: whether it shows at all, and whether the
 * account has it. An account never has it while it isn't on sale.
 */
export type Premium = {
  onSale: boolean;
  premium: boolean;
};

/** Whether a server's answer is one about premium: the mobile app checks what its route sent. */
export function isPremium(value: unknown): value is Premium {
  return (
    value !== null &&
    typeof value === "object" &&
    "onSale" in value &&
    typeof value.onSale === "boolean" &&
    "premium" in value &&
    typeof value.premium === "boolean"
  );
}
