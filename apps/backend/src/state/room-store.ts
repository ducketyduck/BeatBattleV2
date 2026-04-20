export interface StoredRoom {
  id: string;
  name: string;
  code: string;
  joinUrl: string;
  createdAt: string;
  ownerUserId: string;
  ownerDisplayName: string;
  ownerAvatarUrl: string | null;
  genre: string;
  visibility: string;
  spiceLevel: number;
}

export interface StoredRoomMember {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface RemoveRoomMemberResult {
  roomDeleted: boolean;
  userRemoved: boolean;
}

export interface RoomStore {
  createRoom(room: StoredRoom, owner: StoredRoomMember): Promise<boolean>;
  listRooms(limit: number): Promise<StoredRoom[]>;
  getRoomById(roomId: string): Promise<StoredRoom | null>;
  getRoomIdByCode(code: string): Promise<string | null>;
  getMemberCount(roomId: string): Promise<number>;
  listMembers(roomId: string): Promise<StoredRoomMember[]>;
  addMember(roomId: string, member: StoredRoomMember): Promise<void>;
  removeMember(
    roomId: string,
    userId: string,
  ): Promise<RemoveRoomMemberResult>;
  updateRoom(room: StoredRoom): Promise<void>;
}
