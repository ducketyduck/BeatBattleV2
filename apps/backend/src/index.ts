import { Elysia } from "elysia";

const port = Number(process.env.PORT ?? 3001);

const app = new Elysia()
  .get("/", () => ({
    name: "backend",
    status: "ok",
  }))
  .get("/health", () => ({
    status: "ok",
  }))
  .listen(port);

console.log(`Elysia backend listening on http://${app.server?.hostname}:${app.server?.port}`);
