import type { BetterAuthOptions } from "better-auth";
import { Pool } from "pg";
import { authEnv } from "./env";

const globalForAuth = globalThis as typeof globalThis & {
  __beatBattleAuthPool?: Pool;
};

const database =
  globalForAuth.__beatBattleAuthPool ??
  new Pool({
    connectionString: authEnv.databaseURL,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  });

if (!globalForAuth.__beatBattleAuthPool) {
  globalForAuth.__beatBattleAuthPool = database;
}

export function createAuthOptions(): BetterAuthOptions {
  return {
    appName: authEnv.appName,
    secret: authEnv.secret,
    baseURL: authEnv.baseURL,
    database,
    trustedOrigins: authEnv.trustedOrigins,
    telemetry: {
      enabled: false,
    },
    socialProviders: {
      discord: {
        clientId: authEnv.discordClientId,
        clientSecret: authEnv.discordClientSecret,
      },
    },
    account: {
      encryptOAuthTokens: true,
      updateAccountOnSignIn: true,
      accountLinking: {
        enabled: false,
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 3,
      updateAge: 60 * 60 * 12,
      freshAge: 60 * 10,
      deferSessionRefresh: true,
    },
    verification: {
      storeIdentifier: "hashed",
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 30,
      customRules: {
        "/sign-in/social": {
          window: 60,
          max: 5,
        },
        "/callback/*": {
          window: 60,
          max: 10,
        },
      },
    },
    disabledPaths: [
      "/sign-in/email",
      "/sign-up/email",
      "/forget-password",
      "/reset-password",
    ],
    advanced: {
      cookiePrefix: "beatbattle",
      useSecureCookies: authEnv.isProduction,
      disableCSRFCheck: false,
      disableOriginCheck: false,
      ipAddress: {
        ipAddressHeaders: authEnv.ipAddressHeaders,
        ipv6Subnet: 64,
      },
      defaultCookieAttributes: {
        httpOnly: true,
        path: "/",
        sameSite: "lax",
        secure: authEnv.isProduction,
      },
    },
  };
}
