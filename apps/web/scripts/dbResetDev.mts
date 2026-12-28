/**
 * Prints how to empty the local development database. It runs nothing itself, since every worktree
 * shares that database.
 *
 *   pnpm db:reset:dev
 */
console.log(`Empty the local development database, from the repo root:
  docker compose -f apps/web/compose.yml down --volumes
  pnpm db:up
  pnpm db:migrate

Everything written on it is lost, for every worktree. \`pnpm db:demo-account\` makes Demo Player again.`);
