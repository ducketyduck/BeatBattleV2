import Redis from "ioredis";
import type {
  RemoveRoomMemberResult,
  RoomStore,
  StoredRoom,
  StoredRoomMember,
} from "./room-store";

export class RedisRoomStore implements RoomStore {
  constructor(
    private readonly redis: Redis,
    private readonly keyPrefix = "beatbattle:rooms",
  ) {}

  async createRoom(room: StoredRoom, owner: StoredRoomMember) {
    const codeClaimed = await this.redis.set(this.codeKey(room.code), room.id, "NX");

    if (codeClaimed !== "OK") {
      return false;
    }

    try {
      await this.redis
        .multi()
        .set(this.roomKey(room.id), JSON.stringify(room))
        .zadd(this.roomIndexKey(), Date.parse(room.createdAt), room.id)
        .hset(this.memberKey(room.id), owner.userId, JSON.stringify(owner))
        .hset(this.memberCountKey(room.id), owner.userId, "1")
        .exec();

      return true;
    } catch (error) {
      await this.redis.del(this.codeKey(room.code));
      throw error;
    }
  }

  async listRooms(limit: number) {
    const roomIds = await this.redis.zrevrange(this.roomIndexKey(), 0, limit - 1);

    if (roomIds.length === 0) {
      return [];
    }

    const rooms = await Promise.all(
      roomIds.map(async (roomId) => this.readJson<StoredRoom>(this.roomKey(roomId))),
    );

    return rooms.filter((room): room is StoredRoom => room !== null);
  }

  async getRoomById(roomId: string) {
    return this.readJson<StoredRoom>(this.roomKey(roomId));
  }

  async getRoomIdByCode(code: string) {
    return this.redis.get(this.codeKey(code));
  }

  async getMemberCount(roomId: string) {
    return this.redis.hlen(this.memberCountKey(roomId));
  }

  async listMembers(roomId: string) {
    const members = await this.redis.hvals(this.memberKey(roomId));

    return members.flatMap((member) => {
      try {
        return [JSON.parse(member) as StoredRoomMember];
      } catch {
        return [];
      }
    });
  }

  async addMember(roomId: string, member: StoredRoomMember) {
    await this.redis
      .multi()
      .hset(this.memberKey(roomId), member.userId, JSON.stringify(member))
      .hincrby(this.memberCountKey(roomId), member.userId, 1)
      .exec();
  }

  async removeMember(roomId: string, userId: string): Promise<RemoveRoomMemberResult> {
    const currentCountRaw = await this.redis.hget(this.memberCountKey(roomId), userId);
    const currentCount = Number(currentCountRaw ?? "0");

    if (currentCount <= 0) {
      return {
        roomDeleted: false,
        userRemoved: false,
      };
    }

    if (currentCount > 1) {
      await this.redis.hincrby(this.memberCountKey(roomId), userId, -1);

      return {
        roomDeleted: false,
        userRemoved: false,
      };
    }

    await this.redis
      .multi()
      .hdel(this.memberCountKey(roomId), userId)
      .hdel(this.memberKey(roomId), userId)
      .exec();

    const remainingUsers = await this.redis.hlen(this.memberCountKey(roomId));

    if (remainingUsers > 0) {
      return {
        roomDeleted: false,
        userRemoved: true,
      };
    }

    const room = await this.getRoomById(roomId);

    if (room) {
      await this.redis
        .multi()
        .del(this.memberCountKey(roomId))
        .del(this.memberKey(roomId))
        .del(this.roomKey(roomId))
        .del(this.codeKey(room.code))
        .zrem(this.roomIndexKey(), roomId)
        .exec();
    }

    return {
      roomDeleted: true,
      userRemoved: true,
    };
  }

  async updateRoom(room: StoredRoom) {
    await this.redis.set(this.roomKey(room.id), JSON.stringify(room));
  }

  private roomIndexKey() {
    return `${this.keyPrefix}:index`;
  }

  private roomKey(roomId: string) {
    return `${this.keyPrefix}:data:${roomId}`;
  }

  private codeKey(code: string) {
    return `${this.keyPrefix}:code:${code}`;
  }

  private memberKey(roomId: string) {
    return `${this.keyPrefix}:members:${roomId}`;
  }

  private memberCountKey(roomId: string) {
    return `${this.keyPrefix}:member-counts:${roomId}`;
  }

  private async readJson<T>(key: string) {
    const value = await this.redis.get(key);

    if (!value) {
      return null;
    }

    return JSON.parse(value) as T;
  }
}
