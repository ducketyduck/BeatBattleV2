import { treaty } from "@elysiajs/eden";
import { describe, expect, it } from "bun:test";

import { createApi } from "./app.js";

describe("API contract", () => {
  it("serves typed GET and POST routes through Eden", async () => {
    const app = createApi();
    const client = treaty(app);

    const health = await client.api.health.get();
    expect(health.data).toEqual({
      service: "backend",
      status: "ok",
      version: 1,
    });

    const battle = await client.api.battles({ id: "spring-finals" }).get();
    expect(battle.data).toEqual({
      id: "spring-finals",
      state: "scheduled",
    });

    const created = await client.api.battles.post({
      id: "spring-finals",
      title: "Spring Finals",
      rounds: 3,
    });

    expect(created.data).toEqual({
      battle: {
        id: "spring-finals",
        title: "Spring Finals",
        rounds: 3,
      },
      created: true,
    });
  });
});
