function requireEnv(name: string) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function normalizeBaseUrl(value: string) {
  const url = new URL(value);

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error(`Unsupported URL protocol for share base URL: ${value}`);
  }

  return url.origin;
}

const roomShareBaseUrl = normalizeBaseUrl(
  process.env.ROOM_SHARE_BASE_URL ??
    process.env.BETTER_AUTH_URL ??
    "http://localhost:3000",
);

export const backendEnv = {
  port: Number(process.env.PORT ?? 3001),
  redisUrl: requireEnv("REDIS_URL"),
  roomShareBaseUrl,
} as const;
