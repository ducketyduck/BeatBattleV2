import { describe, expect, it } from "bun:test";
import type { RoomStore, StoredRoom, StoredRoomMember } from "../state/room-store";
import { RoomService } from "./room-service";

class InMemoryRoomStore implements RoomStore {
  readonly rooms = new Map<string, StoredRoom>();
  readonly roomCodes = new Map<string, string>();
  readonly members = new Map<string, Map<string, StoredRoomMember>>();
  readonly memberCounts = new Map<string, Map<string, number>>();

  async createRoom(room: StoredRoom, owner: StoredRoomMember) {
    if (this.roomCodes.has(room.code)) {
      return false;
    }

    this.rooms.set(room.id, room);
    this.roomCodes.set(room.code, room.id);
    this.members.set(room.id, new Map([[owner.userId, owner]]));
    this.memberCounts.set(room.id, new Map([[owner.userId, 1]]));
    return true;
  }

  async listRooms(limit: number) {
    return [...this.rooms.values()].slice(0, limit);
  }

  async getRoomById(roomId: string) {
    return this.rooms.get(roomId) ?? null;
  }

  async getRoomIdByCode(code: string) {
    return this.roomCodes.get(code) ?? null;
  }

  async getMemberCount(roomId: string) {
    return this.memberCounts.get(roomId)?.size ?? 0;
  }

  async listMembers(roomId: string) {
    return [...(this.members.get(roomId)?.values() ?? [])];
  }

  async addMember(roomId: string, member: StoredRoomMember) {
    const members = this.members.get(roomId) ?? new Map<string, StoredRoomMember>();
    const counts = this.memberCounts.get(roomId) ?? new Map<string, number>();
    members.set(member.userId, member);
    counts.set(member.userId, (counts.get(member.userId) ?? 0) + 1);
    this.members.set(roomId, members);
    this.memberCounts.set(roomId, counts);
  }

  async removeMember(roomId: string, userId: string) {
    const counts = this.memberCounts.get(roomId);

    if (!counts) {
      return {
        roomDeleted: false,
        userRemoved: false,
      };
    }

    const currentCount = counts.get(userId) ?? 0;

    if (currentCount <= 0) {
      return {
        roomDeleted: false,
        userRemoved: false,
      };
    }

    if (currentCount > 1) {
      counts.set(userId, currentCount - 1);
      return {
        roomDeleted: false,
        userRemoved: false,
      };
    }

    counts.delete(userId);
    this.members.get(roomId)?.delete(userId);

    if (counts.size === 0) {
      const room = this.rooms.get(roomId);
      if (room) {
        this.roomCodes.delete(room.code);
      }
      this.rooms.delete(roomId);
      this.members.delete(roomId);
      this.memberCounts.delete(roomId);

      return {
        roomDeleted: true,
        userRemoved: true,
      };
    }

    return {
      roomDeleted: false,
      userRemoved: true,
    };
  }

  async updateRoom(room: StoredRoom) {
    this.rooms.set(room.id, room);
  }
}

const hostUser = {
  id: "user-1",
  email: "host@example.com",
  name: "Host",
  image: null,
} as const;

describe("RoomService", () => {
  it("creates a room with a share code and share link", async () => {
    const store = new InMemoryRoomStore();
    const service = new RoomService(store, "http://localhost:3000");

    const room = await service.createRoom({
      user: hostUser,
    });

    expect(room.host.displayName).toBe("Host");
    expect(room.code).toMatch(/^[A-Z2-9]{6}$/);
    expect(room.joinUrl).toContain(`roomCode=${room.code}`);
    expect(room.members).toHaveLength(1);
  });

  it("joins an existing room by code regardless of input casing", async () => {
    const store = new InMemoryRoomStore();
    const service = new RoomService(store, "http://localhost:3000");
    const room = await service.createRoom({
      user: hostUser,
    });

    const joined = await service.joinRoom({
      user: {
        id: "user-2",
        email: "guest@example.com",
        name: "Guest",
        image: null,
      },
      code: room.code.toLowerCase(),
    });

    expect(joined.memberCount).toBe(2);
    expect(joined.members.map((member) => member.displayName)).toEqual([
      "Host",
      "Guest",
    ]);
  });

  it("transfers ownership when the host leaves and members remain", async () => {
    const store = new InMemoryRoomStore();
    const service = new RoomService(store, "http://localhost:3000");
    const room = await service.createRoom({
      user: hostUser,
    });

    await service.joinRoom({
      user: {
        id: "user-2",
        email: "guest@example.com",
        name: "Guest",
        image: null,
      },
      code: room.code,
    });

    const updated = await service.leaveRoom({
      roomId: room.id,
      userId: hostUser.id,
    });

    expect(updated?.host.userId).toBe("user-2");
    expect(updated?.memberCount).toBe(1);
  });
});
