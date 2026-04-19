function requireEnv(name: string) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function normalizeOrigin(value: string) {
  const url = new URL(value);

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error(`Unsupported protocol for origin: ${value}`);
  }

  return url.origin;
}

function parseList(value: string | undefined) {
  return value
    ? value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
    : [];
}

const secret = requireEnv("BETTER_AUTH_SECRET");

if (secret.length < 32) {
  throw new Error("BETTER_AUTH_SECRET must be at least 32 characters long.");
}

const baseURL = requireEnv("BETTER_AUTH_URL");
const normalizedBaseURL = new URL(baseURL);
const isProduction = process.env.NODE_ENV === "production";
const databaseURL = requireEnv("DATABASE_URL");
const normalizedDatabaseURL = new URL(databaseURL);

if (isProduction && normalizedBaseURL.protocol !== "https:") {
  throw new Error("BETTER_AUTH_URL must use https in production.");
}

if (
  normalizedDatabaseURL.protocol !== "postgres:" &&
  normalizedDatabaseURL.protocol !== "postgresql:"
) {
  throw new Error("DATABASE_URL must be a PostgreSQL connection string.");
}

const trustedOrigins = Array.from(
  new Set([
    normalizeOrigin(baseURL),
    ...parseList(process.env.BETTER_AUTH_TRUSTED_ORIGINS).map(normalizeOrigin),
  ]),
);

const ipAddressHeaders = parseList(process.env.BETTER_AUTH_IP_HEADERS);

export const authEnv = {
  appName: "BeatBattle",
  baseURL: normalizedBaseURL.origin,
  databaseURL,
  discordClientId: requireEnv("DISCORD_CLIENT_ID"),
  discordClientSecret: requireEnv("DISCORD_CLIENT_SECRET"),
  ipAddressHeaders:
    ipAddressHeaders.length > 0 ? ipAddressHeaders : ["x-forwarded-for"],
  isProduction,
  secret,
  trustedOrigins,
} as const;
