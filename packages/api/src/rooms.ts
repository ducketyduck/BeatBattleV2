import { t } from "elysia";

export const ROOM_CODE_LENGTH = 6;
export const DEFAULT_ROOM_LIST_LIMIT = 25;
export const MAX_ROOM_LIST_LIMIT = 50;
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const ROOM_CODE_PARAM = "roomCode";
export const ROOM_GENRES = ["trap", "edm"] as const;
export const ROOM_VISIBILITIES = ["public", "code_only"] as const;
export const ROOM_SPICE_MIN = 0;
export const ROOM_SPICE_MAX = 3;
export type RoomGenre = (typeof ROOM_GENRES)[number];
export type RoomVisibility = (typeof ROOM_VISIBILITIES)[number];

export const roomMemberSchema = t.Object({
  userId: t.String({ minLength: 1 }),
  displayName: t.String({ minLength: 1 }),
  avatarUrl: t.Union([t.String({ minLength: 1 }), t.Null()]),
});

export const roomSummarySchema = t.Object({
  id: t.String({ minLength: 1 }),
  name: t.String({ minLength: 1 }),
  code: t.String({ minLength: ROOM_CODE_LENGTH, maxLength: ROOM_CODE_LENGTH }),
  joinUrl: t.String({ minLength: 1 }),
  createdAt: t.String({ format: "date-time" }),
  host: roomMemberSchema,
  memberCount: t.Integer({ minimum: 1 }),
  genre: t.Union([t.Literal("trap"), t.Literal("edm")]),
  visibility: t.Union([t.Literal("public"), t.Literal("code_only")]),
  spiceLevel: t.Integer({ minimum: ROOM_SPICE_MIN, maximum: ROOM_SPICE_MAX }),
});

export const roomSchema = t.Composite([
  roomSummarySchema,
  t.Object({
    members: t.Array(roomMemberSchema),
  }),
]);

export const listRoomsMessageSchema = t.Object({
  type: t.Literal("rooms.list"),
  limit: t.Optional(
    t.Integer({
      minimum: 1,
      maximum: MAX_ROOM_LIST_LIMIT,
    }),
  ),
});

export const createRoomMessageSchema = t.Object({
  type: t.Literal("rooms.create"),
  name: t.Optional(
    t.String({
      minLength: 1,
      maxLength: 64,
    }),
  ),
  genre: t.Optional(t.Union([t.Literal("trap"), t.Literal("edm")])),
  visibility: t.Optional(t.Union([t.Literal("public"), t.Literal("code_only")])),
  spiceLevel: t.Optional(t.Integer({ minimum: ROOM_SPICE_MIN, maximum: ROOM_SPICE_MAX })),
});

export const joinRoomMessageSchema = t.Object({
  type: t.Literal("rooms.join"),
  code: t.String({
    minLength: ROOM_CODE_LENGTH,
    maxLength: ROOM_CODE_LENGTH,
  }),
});

export const leaveRoomMessageSchema = t.Object({
  type: t.Literal("rooms.leave"),
});

export const roomSocketMessageSchema = t.Union([
  listRoomsMessageSchema,
  createRoomMessageSchema,
  joinRoomMessageSchema,
  leaveRoomMessageSchema,
]);

export const connectionReadyEventSchema = t.Object({
  type: t.Literal("connection.ready"),
  user: roomMemberSchema,
});

export const roomListEventSchema = t.Object({
  type: t.Literal("rooms.list"),
  rooms: t.Array(roomSummarySchema),
});

export const roomCreatedEventSchema = t.Object({
  type: t.Literal("room.created"),
  room: roomSchema,
});

export const roomJoinedEventSchema = t.Object({
  type: t.Literal("room.joined"),
  room: roomSchema,
});

export const roomLeftEventSchema = t.Object({
  type: t.Literal("room.left"),
  roomId: t.String({ minLength: 1 }),
});

export const roomUpdatedEventSchema = t.Object({
  type: t.Literal("room.updated"),
  room: roomSchema,
});

export const roomErrorEventSchema = t.Object({
  type: t.Literal("error"),
  code: t.Union([
    t.Literal("UNAUTHORIZED"),
    t.Literal("ROOM_NOT_FOUND"),
    t.Literal("ROOM_CREATE_FAILED"),
    t.Literal("INTERNAL_ERROR"),
  ]),
  message: t.String({ minLength: 1 }),
});

export const roomSocketEventSchema = t.Union([
  connectionReadyEventSchema,
  roomListEventSchema,
  roomCreatedEventSchema,
  roomJoinedEventSchema,
  roomLeftEventSchema,
  roomUpdatedEventSchema,
  roomErrorEventSchema,
]);

export type RoomMember = typeof roomMemberSchema.static;
export type RoomSummary = typeof roomSummarySchema.static;
export type Room = typeof roomSchema.static;
export type ListRoomsMessage = typeof listRoomsMessageSchema.static;
export type CreateRoomMessage = typeof createRoomMessageSchema.static;
export type JoinRoomMessage = typeof joinRoomMessageSchema.static;
export type LeaveRoomMessage = typeof leaveRoomMessageSchema.static;
export type RoomSocketMessage = typeof roomSocketMessageSchema.static;
export type ConnectionReadyEvent = typeof connectionReadyEventSchema.static;
export type RoomListEvent = typeof roomListEventSchema.static;
export type RoomCreatedEvent = typeof roomCreatedEventSchema.static;
export type RoomJoinedEvent = typeof roomJoinedEventSchema.static;
export type RoomLeftEvent = typeof roomLeftEventSchema.static;
export type RoomUpdatedEvent = typeof roomUpdatedEventSchema.static;
export type RoomErrorEvent = typeof roomErrorEventSchema.static;
export type RoomSocketEvent = typeof roomSocketEventSchema.static;
