import {
  type App,
  resolveSessionWithBetterAuth,
  type SessionUser,
  roomSocketEventSchema,
  roomSocketMessageSchema,
  type RoomSocketEvent,
} from "@repo/api";
import type { RoomService } from "./room-service";
import { RoomCreateFailedError, RoomNotFoundError } from "./room-service";

const ROOM_DIRECTORY_TOPIC = "rooms:directory";

interface RoomSocketData {
  request: Request;
  currentUser?: SessionUser | null;
  activeRoomId?: string;
}

export function registerRoomSocket(app: App, roomService: RoomService) {
  return app.ws("/ws/rooms", {
    body: roomSocketMessageSchema,
    response: roomSocketEventSchema,
    async open(ws) {
      try {
        const socketData = ws.data as RoomSocketData;
        const currentUser =
          socketData.currentUser ??
          (await resolveSessionWithBetterAuth(socketData.request));

        if (!currentUser) {
          ws.send({
            type: "error",
            code: "UNAUTHORIZED",
            message: "You must be signed in to join rooms.",
          });
          ws.close(4401, "Unauthorized");
          return;
        }

        socketData.currentUser = currentUser;
        ws.subscribe(ROOM_DIRECTORY_TOPIC);

        ws.send({
          type: "connection.ready",
          user: {
            userId: currentUser.id,
            displayName: currentUser.name ?? currentUser.email,
            avatarUrl: currentUser.image ?? null,
          },
        });

        await sendRoomDirectory(ws, roomService);
      } catch (error) {
        console.error("room socket open failed", error);
        ws.send(toRoomErrorEvent(error));
        ws.close(1011, "Room socket bootstrap failed");
      }
    },
    async message(ws, message) {
      try {
        const socketData = ws.data as RoomSocketData;
        const currentUser =
          socketData.currentUser ??
          (await resolveSessionWithBetterAuth(socketData.request));

        if (!currentUser) {
          ws.send({
            type: "error",
            code: "UNAUTHORIZED",
            message: "You must be signed in to join rooms.",
          });
          ws.close(4401, "Unauthorized");
          return;
        }

        socketData.currentUser = currentUser;

        switch (message.type) {
          case "rooms.list":
            await sendRoomDirectory(ws, roomService, message.limit);
            return;

          case "rooms.create": {
            await leaveCurrentRoom(ws, roomService, currentUser.id);

            const room = await roomService.createRoom({
              user: currentUser,
              name: message.name,
              genre: message.genre,
              visibility: message.visibility,
              spiceLevel: message.spiceLevel,
            });

            joinSocketToRoom(ws, room.id);
            ws.send({
              type: "room.created",
              room,
            });

            await broadcastRoomDirectory(ws, roomService);
            return;
          }

          case "rooms.join": {
            const room = await roomService.joinRoom({
              user: currentUser,
              code: message.code,
            });

            await leavePreviousRoomIfNeeded(ws, roomService, currentUser.id, room.id);
            joinSocketToRoom(ws, room.id);

            ws.send({
              type: "room.joined",
              room,
            });

            ws.publish(roomTopic(room.id), {
              type: "room.updated",
              room,
            });

            await broadcastRoomDirectory(ws, roomService);
            return;
          }

          case "rooms.leave": {
            const previousRoomId = socketData.activeRoomId;

            if (!previousRoomId) {
              return;
            }

            ws.unsubscribe(roomTopic(previousRoomId));
            socketData.activeRoomId = undefined;

            const updatedRoom = await roomService.leaveRoom({
              roomId: previousRoomId,
              userId: currentUser.id,
            });

            ws.send({
              type: "room.left",
              roomId: previousRoomId,
            });

            if (updatedRoom) {
              ws.publish(roomTopic(previousRoomId), {
                type: "room.updated",
                room: updatedRoom,
              });
            }

            await broadcastRoomDirectory(ws, roomService);
            return;
          }

          default:
            return;
        }
      } catch (error) {
        console.error("room socket message failed", error);
        ws.send(toRoomErrorEvent(error));
      }
    },
    async close(ws) {
      const socketData = ws.data as RoomSocketData;
      const currentUser = socketData.currentUser ?? null;

      if (!currentUser) {
        return;
      }

      await leaveCurrentRoom(ws, roomService, currentUser.id);
    },
  });
}

function joinSocketToRoom(
  ws: {
    subscribe(topic: string): void;
    unsubscribe(topic: string): void;
    data: RoomSocketData;
  },
  roomId: string,
) {
  const previousRoomId = ws.data.activeRoomId;

  if (previousRoomId && previousRoomId !== roomId) {
    ws.unsubscribe(roomTopic(previousRoomId));
  }

  ws.subscribe(roomTopic(roomId));
  ws.data.activeRoomId = roomId;
}

async function leavePreviousRoomIfNeeded(
  ws: {
    data: RoomSocketData;
  },
  roomService: RoomService,
  userId: string,
  nextRoomId: string,
) {
  const previousRoomId = ws.data.activeRoomId;

  if (!previousRoomId || previousRoomId === nextRoomId) {
    return;
  }

  await roomService.leaveRoom({
    roomId: previousRoomId,
    userId,
  });
}

async function leaveCurrentRoom(
  ws: {
    data: RoomSocketData;
    unsubscribe(topic: string): void;
    send(message: RoomSocketEvent): unknown;
    publish(topic: string, message: RoomSocketEvent): unknown;
  },
  roomService: RoomService,
  userId: string,
) {
  const previousRoomId = ws.data.activeRoomId;

  if (!previousRoomId) {
    return;
  }

  ws.unsubscribe(roomTopic(previousRoomId));
  ws.data.activeRoomId = undefined;

  const updatedRoom = await roomService.leaveRoom({
    roomId: previousRoomId,
    userId,
  });

  if (updatedRoom) {
    ws.publish(roomTopic(previousRoomId), {
      type: "room.updated",
      room: updatedRoom,
    });
  }

  await broadcastRoomDirectory(ws, roomService);
}

async function sendRoomDirectory(
  ws: {
    send(message: RoomSocketEvent): unknown;
  },
  roomService: RoomService,
  limit?: number,
) {
  const rooms = await roomService.listRooms(limit);

  ws.send({
    type: "rooms.list",
    rooms,
  });
}

async function broadcastRoomDirectory(
  ws: {
    send(message: RoomSocketEvent): unknown;
    publish(topic: string, message: RoomSocketEvent): unknown;
  },
  roomService: RoomService,
) {
  const rooms = await roomService.listRooms();
  const event: RoomSocketEvent = {
    type: "rooms.list",
    rooms,
  };

  ws.send(event);
  ws.publish(ROOM_DIRECTORY_TOPIC, event);
}

function roomTopic(roomId: string) {
  return `rooms:${roomId}`;
}

function toRoomErrorEvent(error: unknown): RoomSocketEvent {
  if (error instanceof RoomNotFoundError) {
    return {
      type: "error",
      code: "ROOM_NOT_FOUND",
      message: error.message,
    };
  }

  if (error instanceof RoomCreateFailedError) {
    return {
      type: "error",
      code: "ROOM_CREATE_FAILED",
      message: error.message,
    };
  }

  if (error instanceof Error) {
    return {
      type: "error",
      code: "INTERNAL_ERROR",
      message: error.message,
    };
  }

  return {
    type: "error",
    code: "INTERNAL_ERROR",
    message: "Unexpected room error.",
  };
}
