import "server-only";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { nextCookies } from "better-auth/next-js";
import { admin, twoFactor, username } from "better-auth/plugins";
import { passkey } from "@better-auth/passkey";
import { env } from "./env";
import { getMongoClient } from "./mongo";
import { getAppSettings, isEmailAllowed } from "./settings";

const client = getMongoClient();
const appUrl = new URL(env.appUrl);

export async function countUsers(): Promise<number> {
  return client.db().collection("user").countDocuments({}, { limit: 1 });
}

export const auth = betterAuth({
  appName: env.appName,
  baseURL: env.appUrl,
  secret: env.authSecret,
  trustedOrigins: [appUrl.origin],
  database: mongodbAdapter(client.db(), { client, transaction: env.mongoTransactions }),
  emailAndPassword: { enabled: true, minPasswordLength: 8, maxPasswordLength: 128, autoSignIn: true },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
    cookieCache: { enabled: true, maxAge: 60 * 5 },
  },
  rateLimit: { enabled: true, window: 60, max: 100 },
  advanced: { useSecureCookies: appUrl.protocol === "https:" },
  plugins: [
    username({ minUsernameLength: 3, maxUsernameLength: 32 }),
    twoFactor({ issuer: env.appName }),
    passkey({ rpID: appUrl.hostname, rpName: env.appName, origin: appUrl.origin }),
    admin({ defaultRole: "user", adminRoles: ["admin"] }),
    nextCookies(),
  ],
  databaseHooks: {
    user: {
      create: {
        before: async (user, ctx) => {
          // The very first account becomes the administrator.
          if ((await countUsers()) === 0) return { data: { ...user, role: "admin" } };
          // Admin-created accounts bypass the public registration policy.
          if (ctx?.path === "/admin/create-user") return { data: user };
          const settings = await getAppSettings();
          if (!isEmailAllowed(settings, user.email)) {
            throw new APIError("FORBIDDEN", {
              message:
                settings.registrationMode === "closed"
                  ? "Registration is closed. Ask an administrator for an account."
                  : "This email is not allowed to register.",
            });
          }
          return { data: { ...user, role: "user" } };
        },
      },
    },
  },
});

export type Session = typeof auth.$Infer.Session;
