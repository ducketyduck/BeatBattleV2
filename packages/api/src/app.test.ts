import { treaty } from "@elysiajs/eden";
import { describe, expect, it } from "bun:test";

import { createApi } from "./app.js";

const testUser = {
  id: "user-123",
  email: "player@example.com",
  name: "Player One",
  image: null,
} as const;

describe("API contract", () => {
  it("serves public and authenticated user-scoped routes through Eden", async () => {
    const app = createApi({
      resolveSession: async () => testUser,
    });
    const client = treaty(app);

    const health = await client.api.health.get();
    expect(health.data).toEqual({
      service: "backend",
      status: "ok",
      version: 1,
    });

    const battle = await client.api.users({ userId: testUser.id }).battles({
      id: "spring-finals",
    }).get();
    expect(battle.data).toEqual({
      id: "spring-finals",
      ownerUserId: testUser.id,
      state: "scheduled",
    });

    const created = await client.api.users({ userId: testUser.id }).battles.post({
      id: "spring-finals",
      title: "Spring Finals",
      rounds: 3,
    });

    expect(created.data).toEqual({
      battle: {
        id: "spring-finals",
        ownerUserId: testUser.id,
        title: "Spring Finals",
        rounds: 3,
      },
      created: true,
    });
  });

  it("rejects unauthenticated access to owned resources", async () => {
    const app = createApi({
      resolveSession: async () => null,
    });

    const response = await app.handle(
      new Request("http://localhost/api/users/user-123/battles/spring-finals"),
    );

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      code: "UNAUTHORIZED",
      message: "You must be signed in to access this resource.",
    });
  });

  it("rejects access to another user's resources", async () => {
    const app = createApi({
      resolveSession: async () => testUser,
    });

    const response = await app.handle(
      new Request("http://localhost/api/users/user-999/battles/spring-finals"),
    );

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({
      code: "FORBIDDEN",
      message: "You can only access resources owned by your account.",
    });
  });
});
