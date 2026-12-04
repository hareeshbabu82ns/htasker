import "server-only";

function read(name: string, fallback?: string): string {
  const value = process.env[name];
  if (value !== undefined && value !== "") return value;
  if (fallback !== undefined) return fallback;
  throw new Error(`Missing required environment variable ${name}`);
}

const isBuild = process.env.NEXT_PHASE === "phase-production-build";

export const env = {
  mongoUri: read("MONGODB_URI", isBuild ? "mongodb://localhost:27017/htracker" : "mongodb://localhost:27017/htracker"),
  authSecret: read("BETTER_AUTH_SECRET", isBuild || process.env.NODE_ENV !== "production" ? "dev-secret-change-me-dev-secret-change-me" : undefined),
  appUrl: read("BETTER_AUTH_URL", "http://localhost:3000"),
  appName: read("APP_NAME", "HTracker"),
  mongoTransactions: process.env.MONGODB_TRANSACTIONS === "true",
};
