/** Build settings Vite reads from the environment or `.env.local` (`envPrefix` in `vite.config.ts`). */
interface ImportMetaEnv {
  readonly OPERATOR_NAME?: string;
  readonly OPERATOR_EMAIL?: string;
}
