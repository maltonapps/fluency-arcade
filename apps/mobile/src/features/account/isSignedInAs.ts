/** Whether the session a save would go with is still `accountId`'s. The phone's always is: only the app itself changes it, and that ends the game. */
export const isSignedInAs = (_accountId: string | undefined) =>
  Promise.resolve(true);
