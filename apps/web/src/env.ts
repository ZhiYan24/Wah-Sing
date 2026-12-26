/** biome-ignore-all lint/style/useNamingConvention: environment variables are in SCREAMING_CASE */
import { z } from "zod";

// Define the schema as an object with all of the env
// variables and their types
const envSchema = z.object({
  VITE_SERVER_URL: z.url(),
  VITE_PUBLIC_POSTHOG_HOST: z.string().optional(),
  VITE_PUBLIC_POSTHOG_KEY: z.string().optional(),
});

const result = envSchema.safeParse(import.meta.env);

if (!result.success) {
  throw new Error(`Invalid web environment configuration:\n${z.prettifyError(result.error)}`, {
    cause: result.error,
  });
}

const env = result.data;

// Export the result so we can use it in the project
export { env };
