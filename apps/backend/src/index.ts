import Redis from "ioredis";
import { createApi } from "@repo/api";
import { backendEnv } from "./config/env";
import { RedisRoomStore } from "./state/redis-room-store";
import { registerRoomSocket } from "./ws/room-socket";
import { RoomService } from "./ws/room-service";

const redis = new Redis(backendEnv.redisUrl, {
  lazyConnect: true,
  maxRetriesPerRequest: 1,
});

await redis.connect();

const roomStore = new RedisRoomStore(redis);
const roomService = new RoomService(roomStore, backendEnv.roomShareBaseUrl);

const app = registerRoomSocket(createApi(), roomService).listen(backendEnv.port);

console.log(
  `Elysia backend listening on http://${app.server?.hostname}:${app.server?.port}`,
);
