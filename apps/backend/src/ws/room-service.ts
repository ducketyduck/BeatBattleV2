import { randomInt, randomUUID } from "node:crypto";
import {
  DEFAULT_ROOM_LIST_LIMIT,
  MAX_ROOM_LIST_LIMIT,
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
  ROOM_CODE_PARAM,
  type SessionUser,
  type Room,
  type RoomGenre,
  type RoomMember,
  type RoomSummary,
  type RoomVisibility,
} from "@repo/api";
import type { RoomStore, StoredRoom, StoredRoomMember } from "../state/room-store";

const MAX_CREATE_RETRIES = 10;

export class RoomNotFoundError extends Error {
  constructor() {
    super("Room not found.");
    this.name = "RoomNotFoundError";
  }
}

export class RoomCreateFailedError extends Error {
  constructor() {
    super("Unable to create a room right now.");
    this.name = "RoomCreateFailedError";
  }
}

export class RoomService {
  constructor(
    private readonly store: RoomStore,
    private readonly roomShareBaseUrl: string,
  ) {}

  async listRooms(limit = DEFAULT_ROOM_LIST_LIMIT): Promise<RoomSummary[]> {
    const clampedLimit = Math.min(Math.max(limit, 1), MAX_ROOM_LIST_LIMIT);
    const rooms = await this.store.listRooms(clampedLimit);

    return Promise.all(
      rooms
        .filter((room) => room.visibility !== "code_only")
        .map(async (room) => ({
          id: room.id,
          name: room.name,
          code: room.code,
          joinUrl: room.joinUrl,
          createdAt: room.createdAt,
          host: this.toRoomMember(room),
          memberCount: await this.store.getMemberCount(room.id),
          genre: room.genre as RoomGenre,
          visibility: room.visibility as RoomVisibility,
          spiceLevel: room.spiceLevel,
        })),
    );
  }

  async createRoom({
    user,
    name,
    genre,
    visibility,
    spiceLevel,
  }: {
    user: SessionUser;
    name?: string;
    genre?: RoomGenre;
    visibility?: RoomVisibility;
    spiceLevel?: number;
  }): Promise<Room> {
    const owner = this.toStoredRoomMember(user);
    const roomName = normalizeRoomName(name, owner.displayName);

    for (let attempt = 0; attempt < MAX_CREATE_RETRIES; attempt += 1) {
      const code = generateRoomCode();
      const room: StoredRoom = {
        id: randomUUID(),
        name: roomName,
        code,
        joinUrl: buildRoomJoinUrl(this.roomShareBaseUrl, code),
        createdAt: new Date().toISOString(),
        ownerUserId: owner.userId,
        ownerDisplayName: owner.displayName,
        ownerAvatarUrl: owner.avatarUrl,
        genre: genre ?? "trap",
        visibility: visibility ?? "public",
        spiceLevel: spiceLevel ?? 3,
      };

      const created = await this.store.createRoom(room, owner);

      if (created) {
        return this.getRoomOrThrow(room.id);
      }
    }

    throw new RoomCreateFailedError();
  }

  async joinRoom({
    user,
    code,
  }: {
    user: SessionUser;
    code: string;
  }) {
    const normalizedCode = normalizeRoomCode(code);
    const roomId = await this.store.getRoomIdByCode(normalizedCode);

    if (!roomId) {
      throw new RoomNotFoundError();
    }

    const room = await this.store.getRoomById(roomId);

    if (!room) {
      throw new RoomNotFoundError();
    }

    await this.store.addMember(room.id, this.toStoredRoomMember(user));

    return this.getRoomOrThrow(room.id);
  }

  async leaveRoom({
    roomId,
    userId,
  }: {
    roomId: string;
    userId: string;
  }): Promise<Room | null> {
    const room = await this.store.getRoomById(roomId);

    if (!room) {
      return null;
    }

    const result = await this.store.removeMember(roomId, userId);

    if (result.roomDeleted) {
      return null;
    }

    if (!result.userRemoved) {
      return this.getRoomOrThrow(roomId);
    }

    if (room.ownerUserId === userId) {
      const remainingMembers = await this.store.listMembers(roomId);
      const nextOwner = remainingMembers[0];

      if (nextOwner) {
        await this.store.updateRoom({
          ...room,
          ownerUserId: nextOwner.userId,
          ownerDisplayName: nextOwner.displayName,
          ownerAvatarUrl: nextOwner.avatarUrl,
        });
      }
    }

    return this.getRoomOrThrow(roomId);
  }

  async getRoom(roomId: string) {
    const room = await this.store.getRoomById(roomId);

    if (!room) {
      return null;
    }

    return this.toRoom(room);
  }

  private async getRoomOrThrow(roomId: string) {
    const room = await this.getRoom(roomId);

    if (!room) {
      throw new RoomNotFoundError();
    }

    return room;
  }

  private async toRoom(room: StoredRoom): Promise<Room> {
    const members = await this.store.listMembers(room.id);

    return {
      id: room.id,
      name: room.name,
      code: room.code,
      joinUrl: room.joinUrl,
      createdAt: room.createdAt,
      host: this.toRoomMember(room),
      memberCount: members.length,
      members: members.map((member) => ({
        userId: member.userId,
        displayName: member.displayName,
        avatarUrl: member.avatarUrl,
      })),
      genre: room.genre as RoomGenre,
      visibility: room.visibility as RoomVisibility,
      spiceLevel: room.spiceLevel,
    };
  }

  private toStoredRoomMember(user: SessionUser): StoredRoomMember {
    return {
      userId: user.id,
      displayName: user.name ?? user.email,
      avatarUrl: user.image ?? null,
    };
  }

  private toRoomMember(room: StoredRoom): RoomMember {
    return {
      userId: room.ownerUserId,
      displayName: room.ownerDisplayName,
      avatarUrl: room.ownerAvatarUrl,
    };
  }
}

function normalizeRoomName(name: string | undefined, fallbackDisplayName: string) {
  const normalized = name?.trim();

  if (normalized) {
    return normalized.slice(0, 64);
  }

  return `${fallbackDisplayName}'s server`;
}

function normalizeRoomCode(code: string) {
  return code.trim().toUpperCase();
}

function generateRoomCode() {
  let code = "";

  for (let index = 0; index < ROOM_CODE_LENGTH; index += 1) {
    code += ROOM_CODE_ALPHABET[randomInt(0, ROOM_CODE_ALPHABET.length)];
  }

  return code;
}

function buildRoomJoinUrl(baseUrl: string, code: string) {
  const url = new URL(baseUrl);
  url.searchParams.set(ROOM_CODE_PARAM, code);
  return url.toString();
}
