import { defineRailway, github, postgres, preserve, project, service, volume } from "railway/iac";

export default defineRailway(() => {
  const WahSing = github("ZhiYan24/Wah-Sing", {
    branch: "main",
    checkSuites: false,
  });

  const Postgres = postgres("Postgres");
  Postgres.deploy = { sleepApplication: true };
  Postgres.networking = { privateNetworkEndpoint: "postgres" };
  const postgresVolume = volume("postgres-volume", {
    region: "ams",
    sizeMB: 500,
  });
  const _wahsingweb = service("@wahsing/web", {
    source: WahSing,
    build: {
      builder: "DOCKERFILE",
      dockerfilePath: "/apps/web/Dockerfile",
      watchPatterns: [
        "/apps/web/**",
        "/packages/common/**",
        "/packages/access-control/**",
        "/packages/db/**",
      ],
    },
    deploy: { sleepApplication: true },
    networking: { privateNetworkEndpoint: "wahsingweb" },
    env: {
      VITE_PUBLIC_POSTHOG_HOST: preserve(),
      VITE_PUBLIC_POSTHOG_KEY: preserve(),
      VITE_SERVER_URL: "${{@wahsing/server.SERVER_URL}}",
    },
  });
  const _wahsingserver = service("@wahsing/server", {
    source: WahSing,
    build: {
      builder: "DOCKERFILE",
      dockerfilePath: "/apps/server/Dockerfile",
      watchPatterns: [
        "/apps/server/**",
        "/packages/common/**",
        "/packages/access-control/**",
        "/packages/db/**",
      ],
    },
    deploy: {
      preDeployCommand: ["bunx drizzle-kit migrate --config=/app/apps/server/drizzle.config.ts"],
      sleepApplication: true,
    },
    networking: { privateNetworkEndpoint: "wahsingserver" },
    env: {
      ADMIN_GROUP: "wahsing-admins",
      ALLOWED_ORIGINS_REGEX: "https://stack.scottylabs.org",
      BETTER_AUTH_URL: "https://stack.scottylabs.org",
      GOOGLE_CLIENT_ID: preserve(),
      GOOGLE_CLIENT_SECRET: preserve(),
      DATABASE_URL: "${{Postgres.DATABASE_URL}}",
      SENTRY_DSN: preserve(),
      SERVER_URL: "https://api.stack.scottylabs.org",
    },
  });

  return project("WahSing", {
    resources: [Postgres, _wahsingweb, _wahsingserver, postgresVolume],
  });
});
