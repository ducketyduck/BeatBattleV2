"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  ROOM_CODE_PARAM,
  type Room,
  type RoomSocketEvent,
  type RoomSocketMessage,
  type RoomSummary,
} from "@repo/api/rooms";
import { authClient } from "../../lib/auth-client";
import type { AuthSession } from "../../lib/auth";
import { getRoomSocketUrl } from "../../lib/room-socket";
import { PlayMenuNav } from "./play-menu-nav";

type MenuItem = {
  label: string;
  sublabel: string;
  featured?: boolean;
};

type PlayMenuExperienceProps = {
  initialSession: AuthSession | null;
  initialRoomCode: string | null;
  items: readonly MenuItem[];
};

type QuickBattleView = "home" | "create" | "browse";
type ConnectionState = "idle" | "connecting" | "connected" | "disconnected";

const quickBattleLabels = {
  create: "Forge a private circuit and hand out the code.",
  browse: "Scan live servers and jump straight into one.",
} as const;

export function PlayMenuExperience({
  initialSession,
  initialRoomCode,
  items,
}: PlayMenuExperienceProps) {
  const sessionState = authClient.useSession();
  const session = sessionState.data ?? initialSession;
  const [isQuickBattleOpen, setIsQuickBattleOpen] = useState(
    initialRoomCode !== null,
  );
  const [quickBattleView, setQuickBattleView] = useState<QuickBattleView>(
    initialRoomCode ? "browse" : "home",
  );
  const [hasActivatedRooms, setHasActivatedRooms] = useState(
    initialRoomCode !== null,
  );
  const [connectionState, setConnectionState] =
    useState<ConnectionState>("idle");
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [activeRoom, setActiveRoom] = useState<Room | null>(null);
  const [serverName, setServerName] = useState("");
  const [joinCode, setJoinCode] = useState(initialRoomCode ?? "");
  const [statusMessage, setStatusMessage] = useState<string | null>(
    initialRoomCode
      ? `Invite link detected. Joining server ${initialRoomCode.toUpperCase()} as soon as the socket opens.`
      : null,
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedValue, setCopiedValue] = useState<"code" | "link" | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const pendingJoinCodeRef = useRef(initialRoomCode?.toUpperCase() ?? null);

  const handleSocketEvent = useEffectEvent((event: MessageEvent<string>) => {
    let payload: RoomSocketEvent;

    try {
      payload = JSON.parse(event.data) as RoomSocketEvent;
    } catch {
      setErrorMessage("Received an invalid room payload from the backend.");
      return;
    }

    switch (payload.type) {
      case "connection.ready":
        setConnectionState("connected");
        setStatusMessage(
          `Socket online. Signed in as ${payload.user.displayName.toUpperCase()}.`,
        );
        return;

      case "rooms.list":
        setRooms(payload.rooms);
        return;

      case "room.created":
        setActiveRoom(payload.room);
        setQuickBattleView("create");
        setStatusMessage(
          `Server ${payload.room.code} is live. Share the code or the invite link.`,
        );
        setErrorMessage(null);
        return;

      case "room.joined":
        setActiveRoom(payload.room);
        setQuickBattleView("browse");
        setJoinCode(payload.room.code);
        setStatusMessage(`Joined ${payload.room.name.toUpperCase()}.`);
        setErrorMessage(null);
        pendingJoinCodeRef.current = null;
        return;

      case "room.updated":
        setRooms((currentRooms) =>
          currentRooms.map((room) =>
            room.id === payload.room.id
              ? {
                  ...room,
                  memberCount: payload.room.memberCount,
                  host: payload.room.host,
                  name: payload.room.name,
                }
              : room,
          ),
        );
        setActiveRoom((currentRoom) =>
          currentRoom?.id === payload.room.id ? payload.room : currentRoom,
        );
        return;

      case "room.left":
        if (activeRoom?.id === payload.roomId) {
          setActiveRoom(null);
        }
        setStatusMessage("Left the server.");
        return;

      case "error":
        setErrorMessage(payload.message);
        if (payload.code === "UNAUTHORIZED") {
          setConnectionState("disconnected");
        }
        return;

      default:
        return;
    }
  });

  useEffect(() => {
    if (!session || !hasActivatedRooms) {
      return;
    }

    if (socketRef.current && socketRef.current.readyState < WebSocket.CLOSING) {
      return;
    }

    setConnectionState("connecting");

    const socket = new WebSocket(getRoomSocketUrl());
    socketRef.current = socket;

    socket.addEventListener("open", () => {
      sendSocketMessage({
        type: "rooms.list",
      });

      if (pendingJoinCodeRef.current) {
        sendSocketMessage({
          type: "rooms.join",
          code: pendingJoinCodeRef.current,
        });
      }
    });

    socket.addEventListener("message", handleSocketEvent);
    socket.addEventListener("close", () => {
      socketRef.current = null;
      setConnectionState("disconnected");
    });
    socket.addEventListener("error", () => {
      setErrorMessage("Unable to reach the room socket.");
    });

    return () => {
      socket.removeEventListener("message", handleSocketEvent);
      socket.close();
      socketRef.current = null;
    };
  }, [hasActivatedRooms, session]);

  useEffect(() => {
    if (!isQuickBattleOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsQuickBattleOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isQuickBattleOpen]);

  useEffect(() => {
    if (!copiedValue) {
      return;
    }

    const timeout = window.setTimeout(() => {
      setCopiedValue(null);
    }, 1500);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [copiedValue]);

  function sendSocketMessage(message: RoomSocketMessage) {
    const socket = socketRef.current;

    if (!socket || socket.readyState !== WebSocket.OPEN) {
      return;
    }

    socket.send(JSON.stringify(message));
  }

  function openQuickBattle(nextView: QuickBattleView = "home") {
    setHasActivatedRooms(true);
    setQuickBattleView(nextView);
    setIsQuickBattleOpen(true);
    setErrorMessage(null);
  }

  function handleMenuSelect(item: MenuItem) {
    if (item.label === "QUICK BATTLE") {
      openQuickBattle(initialRoomCode ? "browse" : "home");
      return;
    }

    setStatusMessage(`${item.label} is still offline in this build.`);
  }

  function handleCreateServer() {
    setErrorMessage(null);
    sendSocketMessage({
      type: "rooms.create",
      name: serverName.trim() || undefined,
    });
  }

  function handleJoinServer(code: string) {
    const normalizedCode = code.trim().toUpperCase();

    if (!normalizedCode) {
      setErrorMessage("Enter a room code first.");
      return;
    }

    setJoinCode(normalizedCode);
    setErrorMessage(null);

    if (socketRef.current?.readyState === WebSocket.OPEN) {
      sendSocketMessage({
        type: "rooms.join",
        code: normalizedCode,
      });
      return;
    }

    pendingJoinCodeRef.current = normalizedCode;
    openQuickBattle("browse");
  }

  function handleLeaveServer() {
    sendSocketMessage({
      type: "rooms.leave",
    });
  }

  async function copyValue(kind: "code" | "link", value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedValue(kind);
      setStatusMessage(kind === "code" ? "Server code copied." : "Invite link copied.");
    } catch {
      setErrorMessage("Clipboard access failed. Copy it manually.");
    }
  }

  const activeRoomLink = activeRoom?.joinUrl ?? null;
  const isSocketReady = connectionState === "connected";
  const normalizedInitialCode = initialRoomCode?.toUpperCase() ?? null;

  return (
    <>
      <PlayMenuNav
        items={items}
        activeLabel={isQuickBattleOpen ? "QUICK BATTLE" : null}
        onSelect={handleMenuSelect}
      />

      {statusMessage ? (
        <p className="mx-auto max-w-xl px-2 text-center font-sans text-sm uppercase tracking-[0.12em] text-bb-muted-strong md:text-base">
          {statusMessage}
        </p>
      ) : null}

      {isQuickBattleOpen ? (
        <div className="bb-room-overlay fixed inset-0 z-40 flex items-center justify-center px-4 py-8 md:px-10">
          <div
            className="absolute inset-0 bg-[rgba(7,3,3,0.8)] backdrop-blur-[2px]"
            onClick={() => setIsQuickBattleOpen(false)}
          />

          <section className="bb-room-panel relative z-10 grid w-full max-w-6xl gap-4 overflow-hidden border-2 border-bb-accent bg-bb-bg/96 p-4 shadow-[0_0_0_2px_rgba(255,77,61,0.16),18px_18px_0_0_rgba(0,0,0,0.38)] md:grid-cols-[260px_minmax(0,1fr)] md:p-6">
            <aside className="bb-room-side border-2 border-bb-border/70 bg-bb-surface/80 p-4">
              <div className="bb-room-side-header mb-4">
                <p className="font-sans text-xs uppercase tracking-[0.32em] text-bb-accent-soft">
                  Quick Battle
                </p>
                <h2 className="mt-3 font-display text-2xl uppercase text-bb-ink md:text-3xl">
                  Server Circuit
                </h2>
              </div>

              <div className="grid gap-2">
                <button
                  type="button"
                  onClick={() => setQuickBattleView("home")}
                  className={railButtonClass(quickBattleView === "home")}
                >
                  Overview
                </button>
                <button
                  type="button"
                  onClick={() => setQuickBattleView("create")}
                  className={railButtonClass(quickBattleView === "create")}
                >
                  Create Server
                </button>
                <button
                  type="button"
                  onClick={() => setQuickBattleView("browse")}
                  className={railButtonClass(quickBattleView === "browse")}
                >
                  Browse Servers
                </button>
              </div>

              <div className="mt-4 border-2 border-bb-border/70 bg-bb-bg/70 p-3 font-sans text-sm uppercase text-bb-muted-strong">
                <p>Socket: {connectionState}</p>
                <p className="mt-2">
                  {session
                    ? `Pilot: ${session.user.name.toUpperCase()}`
                    : "Pilot: login required"}
                </p>
                {normalizedInitialCode ? (
                  <p className="mt-2 text-bb-accent-soft">
                    Invite code: {normalizedInitialCode}
                  </p>
                ) : null}
              </div>

              <button
                type="button"
                onClick={() => setIsQuickBattleOpen(false)}
                className="bb-menu-item mt-4 w-full border-2 border-bb-border/70 bg-transparent px-3 py-2 font-sans text-sm uppercase text-bb-ink md:text-base"
              >
                Close Console
              </button>
            </aside>

            <div className="grid gap-4">
              {!session ? (
                <div className="bb-room-card grid gap-4 border-2 border-bb-border/70 bg-bb-surface/90 p-5">
                  <p className="font-sans text-xs uppercase tracking-[0.32em] text-bb-accent-soft">
                    Authentication Gate
                  </p>
                  <h3 className="font-display text-2xl uppercase text-bb-ink">
                    Log in to create or join a server
                  </h3>
                  <p className="font-sans text-sm leading-6 text-bb-muted">
                    The room socket uses your existing account session. Once you
                    sign in, this panel will light up and start listing live
                    servers.
                  </p>
                  <div>
                    <Link
                      href="/login"
                      className="bb-menu-item inline-flex border-2 border-bb-accent bg-bb-accent/12 px-4 py-2 font-display text-sm uppercase text-bb-ink"
                    >
                      Open Login
                    </Link>
                  </div>
                </div>
              ) : (
                <>
                  {activeRoom ? (
                    <div className="bb-room-card grid gap-4 border-2 border-bb-accent/70 bg-[linear-gradient(135deg,rgba(255,77,61,0.15),rgba(18,8,8,0.92))] p-5">
                      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                        <div>
                          <p className="font-sans text-xs uppercase tracking-[0.32em] text-bb-accent-soft">
                            Current Server
                          </p>
                          <h3 className="mt-3 font-display text-2xl uppercase text-bb-ink md:text-3xl">
                            {activeRoom.name}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={handleLeaveServer}
                          className="bb-menu-item border-2 border-bb-border/70 bg-bb-bg/70 px-3 py-2 font-sans text-sm uppercase text-bb-ink"
                        >
                          Leave Server
                        </button>
                      </div>

                      <div className="grid gap-3 md:grid-cols-[180px_minmax(0,1fr)]">
                        <div className="border-2 border-bb-border/70 bg-bb-bg/65 p-3">
                          <p className="font-sans text-xs uppercase tracking-[0.24em] text-bb-muted-strong">
                            Share Code
                          </p>
                          <p className="mt-3 font-display text-3xl uppercase text-bb-accent">
                            {activeRoom.code}
                          </p>
                          <button
                            type="button"
                            onClick={() => copyValue("code", activeRoom.code)}
                            className="bb-menu-item mt-3 w-full border-2 border-bb-border/70 bg-transparent px-3 py-2 font-sans text-sm uppercase text-bb-ink"
                          >
                            {copiedValue === "code" ? "Copied" : "Copy Code"}
                          </button>
                        </div>

                        <div className="border-2 border-bb-border/70 bg-bb-bg/65 p-3">
                          <p className="font-sans text-xs uppercase tracking-[0.24em] text-bb-muted-strong">
                            Invite Link
                          </p>
                          <p className="mt-3 break-all font-sans text-sm leading-6 text-bb-ink">
                            {activeRoomLink}
                          </p>
                          <button
                            type="button"
                            onClick={() => activeRoomLink && copyValue("link", activeRoomLink)}
                            className="bb-menu-item mt-3 border-2 border-bb-border/70 bg-transparent px-3 py-2 font-sans text-sm uppercase text-bb-ink"
                          >
                            {copiedValue === "link" ? "Copied" : "Copy Invite Link"}
                          </button>
                        </div>
                      </div>

                      <div className="grid gap-2 border-2 border-bb-border/70 bg-bb-bg/65 p-3">
                        <p className="font-sans text-xs uppercase tracking-[0.24em] text-bb-muted-strong">
                          Members Online
                        </p>
                        <div className="grid gap-2 md:grid-cols-2">
                          {activeRoom.members.map((member) => (
                            <div
                              key={member.userId}
                              className="flex items-center justify-between border-2 border-bb-border/60 bg-bb-surface/80 px-3 py-2"
                            >
                              <span className="font-sans text-sm uppercase text-bb-ink">
                                {member.displayName}
                              </span>
                              <span className="font-sans text-xs uppercase tracking-[0.18em] text-bb-accent-soft">
                                {member.userId === activeRoom.host.userId ? "Host" : "Member"}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {quickBattleView === "home" ? (
                    <div className="grid gap-4 md:grid-cols-2">
                      {(
                        [
                          ["create", "Create Server"],
                          ["browse", "Browse Servers"],
                        ] as const
                      ).map(([view, label]) => (
                        <button
                          key={view}
                          type="button"
                          onClick={() => setQuickBattleView(view)}
                          className="bb-room-card bb-menu-item flex flex-col items-start gap-3 border-2 border-bb-border/70 bg-bb-surface/90 p-5 text-left"
                        >
                          <span className="font-display text-2xl uppercase text-bb-ink">
                            {label}
                          </span>
                          <span className="font-sans text-sm leading-6 text-bb-muted">
                            {quickBattleLabels[view]}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : null}

                  {quickBattleView === "create" ? (
                    <div className="bb-room-card grid gap-4 border-2 border-bb-border/70 bg-bb-surface/90 p-5">
                      <div>
                        <p className="font-sans text-xs uppercase tracking-[0.32em] text-bb-accent-soft">
                          Create Server
                        </p>
                        <h3 className="mt-3 font-display text-2xl uppercase text-bb-ink">
                          Open a shareable room
                        </h3>
                      </div>

                      <label className="grid gap-2">
                        <span className="font-sans text-xs uppercase tracking-[0.24em] text-bb-muted-strong">
                          Server Name
                        </span>
                        <input
                          value={serverName}
                          onChange={(event) => setServerName(event.target.value)}
                          placeholder={`${session.user.name}'s server`}
                          className="border-2 border-bb-border/70 bg-bb-bg/80 px-4 py-3 font-sans text-sm uppercase text-bb-ink outline-none transition-colors focus:border-bb-accent"
                        />
                      </label>

                      <div className="flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={handleCreateServer}
                          disabled={!isSocketReady}
                          className="bb-menu-item border-2 border-bb-accent bg-bb-accent/14 px-4 py-3 font-display text-sm uppercase text-bb-ink disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isSocketReady ? "Launch Server" : "Connecting..."}
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuickBattleView("browse")}
                          className="bb-menu-item border-2 border-bb-border/70 bg-transparent px-4 py-3 font-sans text-sm uppercase text-bb-ink"
                        >
                          View Live Servers
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {quickBattleView === "browse" ? (
                    <div className="grid gap-4 xl:grid-cols-[280px_minmax(0,1fr)]">
                      <div className="bb-room-card grid gap-4 border-2 border-bb-border/70 bg-bb-surface/90 p-5">
                        <div>
                          <p className="font-sans text-xs uppercase tracking-[0.32em] text-bb-accent-soft">
                            Join by Code
                          </p>
                          <h3 className="mt-3 font-display text-2xl uppercase text-bb-ink">
                            Punch in the signal
                          </h3>
                        </div>

                        <input
                          value={joinCode}
                          onChange={(event) =>
                            setJoinCode(event.target.value.toUpperCase())
                          }
                          maxLength={6}
                          placeholder={ROOM_CODE_PARAM.toUpperCase()}
                          className="border-2 border-bb-border/70 bg-bb-bg/80 px-4 py-3 font-display text-2xl uppercase tracking-[0.3em] text-bb-ink outline-none transition-colors focus:border-bb-accent"
                        />

                        <button
                          type="button"
                          onClick={() => handleJoinServer(joinCode)}
                          className="bb-menu-item border-2 border-bb-accent bg-bb-accent/14 px-4 py-3 font-display text-sm uppercase text-bb-ink"
                        >
                          Join Server
                        </button>
                      </div>

                      <div className="bb-room-card grid gap-4 border-2 border-bb-border/70 bg-bb-surface/90 p-5">
                        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                          <div>
                            <p className="font-sans text-xs uppercase tracking-[0.32em] text-bb-accent-soft">
                              Live Directory
                            </p>
                            <h3 className="mt-3 font-display text-2xl uppercase text-bb-ink">
                              Browse active servers
                            </h3>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              sendSocketMessage({
                                type: "rooms.list",
                              })
                            }
                            className="bb-menu-item border-2 border-bb-border/70 bg-transparent px-3 py-2 font-sans text-sm uppercase text-bb-ink"
                          >
                            Refresh
                          </button>
                        </div>

                        <div className="grid gap-3">
                          {rooms.length === 0 ? (
                            <div className="border-2 border-dashed border-bb-border/70 bg-bb-bg/60 px-4 py-8 text-center font-sans text-sm uppercase text-bb-muted-strong">
                              No public servers yet. Create the first one.
                            </div>
                          ) : (
                            rooms.map((room) => (
                              <div
                                key={room.id}
                                className="grid gap-3 border-2 border-bb-border/70 bg-bb-bg/65 p-4 md:grid-cols-[minmax(0,1fr)_auto]"
                              >
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-display text-xl uppercase text-bb-ink">
                                      {room.name}
                                    </span>
                                    <span className="border border-bb-accent/70 px-2 py-1 font-sans text-[0.65rem] uppercase tracking-[0.2em] text-bb-accent-soft">
                                      {room.code}
                                    </span>
                                  </div>
                                  <p className="mt-3 font-sans text-sm uppercase text-bb-muted">
                                    Host {room.host.displayName} · {room.memberCount} online
                                  </p>
                                </div>
                                <div className="flex items-center">
                                  <button
                                    type="button"
                                    onClick={() => handleJoinServer(room.code)}
                                    className="bb-menu-item border-2 border-bb-accent bg-bb-accent/14 px-4 py-3 font-display text-sm uppercase text-bb-ink"
                                  >
                                    Join
                                  </button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {errorMessage ? (
                    <p className="border-2 border-[#8a2420] bg-[#2a0d0b] px-4 py-3 font-sans text-sm uppercase text-[#ffb0a7]">
                      {errorMessage}
                    </p>
                  ) : null}
                </>
              )}
            </div>
          </section>
        </div>
      ) : null}
    </>
  );
}

function railButtonClass(isActive: boolean) {
  return `bb-menu-item border-2 px-3 py-2 text-left font-sans text-sm uppercase md:text-base ${
    isActive
      ? "border-bb-accent bg-bb-accent/12 text-bb-ink"
      : "border-bb-border/70 bg-transparent text-bb-muted"
  }`;
}
