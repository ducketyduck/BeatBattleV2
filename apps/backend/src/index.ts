import { createApi } from "@repo/api";

const port = Number(process.env.PORT ?? 3001);

const app = createApi().listen(port);

console.log(
  `Elysia backend listening on http://${app.server?.hostname}:${app.server?.port}`,
);
