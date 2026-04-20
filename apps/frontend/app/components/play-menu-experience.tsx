"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import {
  ROOM_CODE_LENGTH,
  ROOM_CODE_PARAM,
  ROOM_GENRES,
  ROOM_VISIBILITIES,
  type Room,
  type RoomGenre,
  type RoomSocketEvent,
  type RoomSocketMessage,
  type RoomSummary,
  type RoomVisibility,
} from "@repo/api/rooms";
import { authClient } from "../../lib/auth-client";
import type { AuthSession } from "../../lib/auth";
import { getRoomSocketUrl } from "../../lib/room-socket";
import { useToast } from "../../lib/toast";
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
type BattleMode = "singleplayer" | "multiplayer";

const quickBattleLabels = {
  home: "Pick a lane and move straight into a room flow.",
  create: "Open your own room, mint a code, and start gathering players.",
  browse: "Scan live rooms or punch in a code to jump directly in.",
} as const;

export function PlayMenuExperience({
  initialSession,
  initialRoomCode,
  items,
}: PlayMenuExperienceProps) {
  const sessionState = authClient.useSession();
  const session = sessionState.data ?? initialSession;
  const isDiscordAuthenticated = Boolean(session?.user.id);
  const [isQuickBattleOpen, setIsQuickBattleOpen] = useState(
    initialRoomCode !== null,
  );
  const [isClosingQuickBattle, setIsClosingQuickBattle] = useState(false);
  const [quickBattleView, setQuickBattleView] = useState<QuickBattleView>(
    initialRoomCode ? "browse" : "home",
  );
  const [hasActivatedRooms, setHasActivatedRooms] = useState(
    initialRoomCode !== null,
  );
  const [connectionState, setConnectionState] =
    useState<ConnectionState>("idle");
  const [battleMode, setBattleMode] = useState<BattleMode>(
    initialRoomCode !== null && initialSession !== null ? "multiplayer" : "singleplayer",
  );
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [activeRoom, setActiveRoom] = useState<Room | null>(null);
  const [serverName, setServerName] = useState("");
  const [serverGenre, setServerGenre] = useState<RoomGenre>("trap");
  const [serverVisibility, setServerVisibility] = useState<RoomVisibility>("public");
  const [serverSpice, setServerSpice] = useState([true, true, true]);
  const [joinCode, setJoinCode] = useState(initialRoomCode ?? "");
  const [statusMessage, setStatusMessage] = useState<string | null>(
    initialRoomCode
      ? `Invite link detected. Joining server ${initialRoomCode.toUpperCase()} as soon as the socket opens.`
      : null,
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedValue, setCopiedValue] = useState<"code" | "link" | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const codeMenuRef = useRef<HTMLDivElement>(null);
  const codeMenuId = useId();
  const pendingJoinCodeRef = useRef(initialRoomCode?.toUpperCase() ?? null);
  const [isCodeMenuOpen, setIsCodeMenuOpen] = useState(false);
  const closeQuickBattleTimeoutRef = useRef<number | null>(null);
  const multiplayerPanelTimeoutRef = useRef<number | null>(null);
  const [isMultiplayerPanelVisible, setIsMultiplayerPanelVisible] = useState(
    battleMode === "multiplayer",
  );
  const [isMultiplayerPanelClosing, setIsMultiplayerPanelClosing] =
    useState(false);
  const toast = useToast();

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
        setErrorMessage(null);
        setStatusMessage(
          `Socket online. Signed in as ${payload.user.displayName.toUpperCase()}.`,
        );
        return;

      case "rooms.list":
        setErrorMessage(null);
        setRooms(payload.rooms);
        return;

      case "room.created":
        setActiveRoom(payload.room);
        setQuickBattleView("create");
        setStatusMessage(
          `Room ${payload.room.code} is live. Share the code or the invite link.`,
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
        setActiveRoom((currentRoom) =>
          currentRoom?.id === payload.roomId ? null : currentRoom,
        );
        setStatusMessage("Left the room.");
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
    if (!session?.user.id || !hasActivatedRooms) {
      return;
    }

    setConnectionState("connecting");

    const socket = new WebSocket(getRoomSocketUrl());
    socketRef.current = socket;

    const handleOpen = () => {
      socket.send(
        JSON.stringify({
          type: "rooms.list",
        } satisfies RoomSocketMessage),
      );

      if (pendingJoinCodeRef.current) {
        socket.send(
          JSON.stringify({
            type: "rooms.join",
            code: pendingJoinCodeRef.current,
          } satisfies RoomSocketMessage),
        );
      }
    };

    const handleClose = (event: CloseEvent) => {
      if (socketRef.current === socket) {
        socketRef.current = null;
      }

      setConnectionState("disconnected");

      if (event.code === 4401) {
        setErrorMessage("Socket rejected the session. Sign in again and retry.");
        return;
      }

      if (event.code !== 1000) {
        setErrorMessage(
          event.reason
            ? `Socket closed (${event.code}): ${event.reason}`
            : `Socket closed unexpectedly (${event.code}).`,
        );
      }
    };

    const handleError = () => {
      setErrorMessage(
        "Socket connection failed before the backend returned a reason.",
      );
    };

    socket.addEventListener("open", handleOpen);
    socket.addEventListener("message", handleSocketEvent);
    socket.addEventListener("close", handleClose);
    socket.addEventListener("error", handleError);

    return () => {
      socket.removeEventListener("open", handleOpen);
      socket.removeEventListener("message", handleSocketEvent);
      socket.removeEventListener("close", handleClose);
      socket.removeEventListener("error", handleError);

      if (socketRef.current === socket) {
        socketRef.current = null;
      }

      socket.close();
    };
  }, [hasActivatedRooms, session?.user.id]);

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

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (!codeMenuRef.current?.contains(event.target as Node)) {
        setIsCodeMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsCodeMenuOpen(false);
      }
    }

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (closeQuickBattleTimeoutRef.current !== null) {
        window.clearTimeout(closeQuickBattleTimeoutRef.current);
      }
    };
  }, []);

  function sendSocketMessage(message: RoomSocketMessage) {
    const socket = socketRef.current;

    if (!socket || socket.readyState !== WebSocket.OPEN) {
      return;
    }

    socket.send(JSON.stringify(message));
  }

  function openQuickBattle(nextView: QuickBattleView = "home") {
    if (closeQuickBattleTimeoutRef.current !== null) {
      window.clearTimeout(closeQuickBattleTimeoutRef.current);
      closeQuickBattleTimeoutRef.current = null;
    }
    setIsClosingQuickBattle(false);
    setHasActivatedRooms(true);
    setQuickBattleView(nextView);
    setIsQuickBattleOpen(true);
    setErrorMessage(null);
  }

  function closeQuickBattle() {
    if (closeQuickBattleTimeoutRef.current !== null) {
      window.clearTimeout(closeQuickBattleTimeoutRef.current);
    }
    setIsClosingQuickBattle(true);
    closeQuickBattleTimeoutRef.current = window.setTimeout(() => {
      setIsQuickBattleOpen(false);
      setIsClosingQuickBattle(false);
      closeQuickBattleTimeoutRef.current = null;
    }, 170);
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
      genre: serverGenre,
      visibility: serverVisibility,
      spiceLevel: serverSpice.filter(Boolean).length,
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
      setIsCodeMenuOpen(false);
      toast.presence(
        "join",
        kind === "code" ? "Room code copied." : "Invite link copied.",
      );
    } catch {
      toast.error(
        "Clipboard access failed.",
        "Copy the code or link manually.",
      );
      setErrorMessage("Clipboard access failed. Copy it manually.");
    }
  }

  const activeRoomLink = activeRoom?.joinUrl ?? null;
  const isMultiplayerMode = battleMode === "multiplayer";
  const isInLobby = activeRoom !== null;
  const hasJoinedRoom = quickBattleView === "browse" && activeRoom !== null;
  const hasCreatedRoom = quickBattleView === "create" && activeRoom !== null;
  const multiplayerPanelTitle =
    hasJoinedRoom || hasCreatedRoom
      ? activeRoom.name
      : quickBattleView === "create"
        ? "Create Room"
        : quickBattleView === "browse"
          ? "Join by Code"
          : "Active Rooms";
  useEffect(() => {
    if (!isDiscordAuthenticated && battleMode === "multiplayer") {
      setBattleMode("singleplayer");
    }
  }, [battleMode, isDiscordAuthenticated]);

  useEffect(() => {
    if (multiplayerPanelTimeoutRef.current !== null) {
      window.clearTimeout(multiplayerPanelTimeoutRef.current);
      multiplayerPanelTimeoutRef.current = null;
    }

    if (isMultiplayerMode) {
      setIsMultiplayerPanelVisible(true);
      setIsMultiplayerPanelClosing(false);
      return;
    }

    if (!isMultiplayerPanelVisible) {
      return;
    }

    setIsMultiplayerPanelClosing(true);
    multiplayerPanelTimeoutRef.current = window.setTimeout(() => {
      setIsMultiplayerPanelVisible(false);
      setIsMultiplayerPanelClosing(false);
      multiplayerPanelTimeoutRef.current = null;
    }, 220);
  }, [isMultiplayerMode, isMultiplayerPanelVisible]);

  useEffect(() => {
    return () => {
      if (multiplayerPanelTimeoutRef.current !== null) {
        window.clearTimeout(multiplayerPanelTimeoutRef.current);
      }
    };
  }, []);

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
        <div className="bb-room-overlay fixed inset-0 z-40 flex items-center justify-center px-4 py-6 md:px-8">
          <div
            className={`absolute inset-0 bg-[rgba(7,3,3,0.82)] backdrop-blur-[2px] ${
              isClosingQuickBattle
                ? "animate-[bb-overlay-dim-out_170ms_ease-out_forwards]"
                : "animate-[bb-overlay-dim-in_250ms_ease-out]"
            }`}
          />

          <section
            className={`relative z-10 w-full overflow-hidden border-2 border-bb-accent bg-bb-bg/96 shadow-[0_0_0_2px_rgba(255,77,61,0.16),18px_18px_0_0_rgba(0,0,0,0.38)] transition-[max-width,height,padding] duration-300 ease-out ${
              isClosingQuickBattle
                ? "animate-[bb-panel-close_170ms_ease-out_forwards]"
                : "animate-[bb-panel-open_250ms_ease-out]"
            } ${
              isMultiplayerPanelVisible
                ? "grid h-[760px] max-w-[82rem] gap-6 pt-6 pr-6 pb-6 pl-6 lg:grid-cols-[410px_minmax(0,1fr)]"
                : "grid h-[440px] max-w-[30rem] grid-cols-1 gap-6 pt-6 pr-6 pb-6 pl-6"
            }`}
          >
            <button
              type="button"
              onClick={closeQuickBattle}
              className="bb-menu-item absolute top-3 right-3 z-40 flex h-9 w-9 items-center justify-center border-2 border-bb-border/60 bg-bb-surface/78 text-base text-bb-ink"
              aria-label="Close quick battle"
            >
              X
            </button>

            <div className="pointer-events-none absolute inset-0 opacity-35">
              <div className="bb-red-grid pointer-events-none absolute inset-0" />
            </div>

            <aside
              className={`relative z-20 flex min-h-0 w-full flex-col border-2 border-bb-border/70 bg-bb-surface/86 p-6 transition-[max-width,width,margin,transform] duration-300 ease-out ${
                isMultiplayerPanelVisible
                  ? "gap-7 lg:w-[410px]"
                  : "h-fit max-w-[29rem] self-center justify-self-center justify-center gap-6"
              }`}
            >
              <div className="relative z-30 pointer-events-auto border-2 border-bb-border/70 bg-[linear-gradient(160deg,rgba(255,77,61,0.18),rgba(18,8,8,0.92))] px-4 pt-3 pb-4">
                <p className="bb-text-depth font-display text-[2rem] uppercase leading-[1.35] tracking-[0.1em] text-bb-ink md:text-[2.35rem]">
                  Quick Battle
                </p>
                <div className="mt-6 grid w-full grid-cols-2 gap-3 border-2 border-bb-accent bg-bb-bg/70 p-3">
                  <button
                    type="button"
                    onMouseDown={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      setBattleMode("singleplayer");
                    }}
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      setBattleMode("singleplayer");
                    }}
                    className={modePillClass(battleMode === "singleplayer")}
                  >
                    Singleplayer
                  </button>
                  {isDiscordAuthenticated ? (
                    <button
                      type="button"
                      onMouseDown={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        setBattleMode("multiplayer");
                      }}
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        setBattleMode("multiplayer");
                      }}
                      className={modePillClass(battleMode === "multiplayer")}
                    >
                      Multiplayer
                    </button>
                  ) : (
                    <Link href="/login" className={`${modePillClass(false)} group w-full`}>
                      <span className="group-hover:hidden group-focus-visible:hidden">
                        Multiplayer
                      </span>
                      <span className="hidden text-bb-accent underline decoration-2 underline-offset-4 group-hover:inline group-focus-visible:inline">
                        Log In
                      </span>
                    </Link>
                  )}
                </div>
                {battleMode === "singleplayer" ? (
                  <button
                    type="button"
                    className="bb-menu-item mt-6 w-full border-2 border-bb-accent bg-bb-accent/14 px-4 py-3.5 font-display text-[1.1rem] uppercase text-bb-ink bb-text-depth"
                  >
                    Play
                  </button>
                ) : null}
              </div>

            </aside>

            {isMultiplayerPanelVisible ? (
              <div
                className={`relative z-10 flex h-full min-h-0 flex-col border-2 border-bb-border/70 bg-bb-surface/86 transition-[opacity,transform] duration-220 ease-out ${
                  isMultiplayerPanelClosing
                    ? "pointer-events-none translate-x-2 opacity-0"
                    : "translate-x-0 opacity-100"
                }`}
              >
                <div className="flex items-center justify-between gap-5 border-b-2 border-bb-border/70 px-6 py-5">
                  <div
                    key={multiplayerPanelTitle}
                    className="animate-[bb-panel-enter_220ms_ease-out]"
                  >
                    <p className="relative -top-1 font-display text-[1.35rem] leading-none uppercase tracking-[0.1em] text-bb-ink bb-text-depth">
                      {multiplayerPanelTitle}
                    </p>
                  </div>
                  <div className="grid grid-cols-3 gap-2 border-2 border-bb-border/70 bg-bb-bg/50 p-2">
                    <button
                      type="button"
                      onClick={() => setQuickBattleView("home")}
                      className={headerPillClass(quickBattleView === "home")}
                    >
                      Rooms
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickBattleView("create")}
                      className={headerPillClass(quickBattleView === "create")}
                    >
                      Create
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuickBattleView("browse")}
                      className={headerPillClass(quickBattleView === "browse")}
                    >
                      {isInLobby ? "Room" : "Join"}
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto px-5 py-4">
                  <div
                    key={quickBattleView}
                    className="animate-[bb-panel-enter_220ms_ease-out]"
                  >
                    {quickBattleView === "home" ? (
                      rooms.length > 0 ? (
                        <div className="grid gap-2.5">
                          {rooms.map((room) => {
                            const isActiveRoom = activeRoom?.id === room.id;

                            return (
                              <button
                                key={room.id}
                                type="button"
                                onClick={() => {
                                  setJoinCode(room.code);
                                  handleJoinServer(room.code);
                                }}
                                className={`bb-menu-item flex w-full items-start justify-between gap-4 border-2 px-3.5 py-3 text-left transition-colors ${
                                  isActiveRoom
                                    ? "border-bb-accent bg-bb-accent/10"
                                    : "border-bb-border/70 bg-bb-bg/40"
                                }`}
                              >
                                <span className="min-w-0">
                                  <span className="block font-display text-[0.95rem] uppercase tracking-[0.08em] text-bb-ink bb-text-depth md:text-[1rem]">
                                    {room.name}
                                  </span>
                                  <span className="mt-1 block font-sans text-[0.8rem] uppercase tracking-[0.12em] text-bb-muted-strong md:text-[0.85rem]">
                                    {room.host.displayName} · {room.memberCount}/20
                                  </span>
                                </span>
                                <span className="flex shrink-0 flex-col items-end gap-1">
                                  <span className="border border-bb-border/70 px-2 py-1 font-sans text-[0.68rem] uppercase tracking-[0.14em] text-bb-accent-soft">{room.code}</span>
                                  <span className="border border-bb-border/50 px-2 py-0.5 font-sans text-[0.62rem] uppercase tracking-[0.14em] text-bb-muted-strong">{room.genre}</span>
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="flex h-full min-h-[220px] items-center justify-center border-2 border-dashed border-bb-border/60 bg-bb-bg/30 px-8 text-center">
                          <p className="font-sans text-[1rem] uppercase tracking-[0.14em] text-bb-muted-strong">
                            No active rooms yet.
                          </p>
                        </div>
                      )
                    ) : quickBattleView === "create" ? (
                      hasCreatedRoom ? (
                      <div className="flex min-h-full flex-1 flex-col gap-4">
                        <div className="flex h-[500px] flex-col gap-3 border-2 border-bb-border/70 bg-bb-bg/30 p-4">
                          <div className="flex items-center justify-between gap-3">
                            <p className="font-sans text-[0.82rem] uppercase tracking-[0.14em] text-bb-muted-strong">Members</p>
                            <p className="font-sans text-[0.82rem] uppercase tracking-[0.14em] text-bb-muted-strong">{activeRoom.memberCount}/20</p>
                          </div>
                          <div className="grid min-h-0 flex-1 gap-2 overflow-y-auto pr-1">
                            {activeRoom.members.map((member) => (
                              <div key={member.userId} className="flex items-center justify-between gap-2 border border-bb-border/60 bg-bb-bg/30 px-3 py-1.5">
                                <span className="font-display text-[0.75rem] uppercase tracking-[0.05em] text-bb-ink bb-text-depth md:text-[0.8rem]">{member.displayName}</span>
                                {member.userId === activeRoom.host.userId ? (
                                  <span className="font-sans text-[0.62rem] uppercase tracking-[0.1em] text-bb-accent-soft">Host</span>
                                ) : null}
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="mt-auto grid items-stretch gap-3 md:grid-cols-[minmax(0,1fr)_auto_auto]">
                          <button type="button" onClick={handleLeaveServer} className="bb-menu-item flex h-full w-full items-center justify-center border-2 border-bb-border/70 bg-bb-surface/72 px-4 py-3 font-sans text-[0.9rem] uppercase text-bb-ink">Leave Room</button>
                          <div ref={codeMenuRef} className="relative flex h-full justify-self-end">
                            <button type="button" aria-expanded={isCodeMenuOpen} aria-controls={codeMenuId} onClick={() => setIsCodeMenuOpen((o) => !o)} className="bb-menu-item flex h-full items-center justify-center border-2 border-bb-border/70 bg-bb-bg/40 px-4 py-3 font-display text-[0.9rem] uppercase text-bb-ink bb-text-depth">{activeRoom.code}</button>
                            <div id={codeMenuId} className={`absolute right-0 bottom-full z-20 mb-1.5 w-[10rem] origin-bottom-right border-2 border-bb-border bg-bb-surface p-1.5 shadow-[6px_6px_0_0_var(--bb-shadow)] transition-[opacity,transform] duration-180 ease-out ${isCodeMenuOpen ? "pointer-events-auto translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0"}`}>
                              <button type="button" onClick={() => copyValue("code", activeRoom.code)} className="bb-menu-item w-full border-2 border-bb-border/60 bg-bb-surface/78 px-3 py-2.5 text-left font-sans text-[0.85rem] uppercase text-bb-ink">Copy Code</button>
                              {activeRoomLink ? (
                                <button type="button" onClick={() => copyValue("link", activeRoomLink)} className="bb-menu-item mt-1.5 w-full border-2 border-bb-border/60 bg-bb-surface/78 px-3 py-2.5 text-left font-sans text-[0.85rem] uppercase text-bb-ink">Copy Link</button>
                              ) : null}
                            </div>
                          </div>
                          <button type="button" className="bb-menu-item flex h-full items-center justify-center border-2 border-bb-accent/70 bg-bb-accent/10 px-4 py-3 font-sans text-[0.9rem] uppercase text-bb-ink">Ready</button>
                        </div>
                      </div>
                      ) : (
                      <div className="grid gap-4">
                        <label className="grid gap-2.5">
                          <span className="font-sans text-[0.82rem] uppercase tracking-[0.14em] text-bb-muted-strong">
                            Server Name <span className="text-bb-muted">(optional)</span>
                          </span>
                          <input
                            value={serverName}
                            onChange={(e) => setServerName(e.target.value)}
                            maxLength={64}
                            placeholder="My Battle Room"
                            className="border-2 border-bb-border/70 bg-bb-bg/40 px-4 py-3 font-display text-[1.2rem] uppercase tracking-[0.16em] text-bb-ink outline-none placeholder:text-bb-muted focus:border-bb-accent bb-text-depth"
                          />
                        </label>
                        <div className="grid gap-2.5">
                          <span className="font-sans text-[0.82rem] uppercase tracking-[0.14em] text-bb-muted-strong">Genre</span>
                          <div className="grid grid-cols-2 gap-1 border-2 border-bb-border/70 bg-bb-bg/50 p-1">
                            {ROOM_GENRES.map((g) => (
                              <button key={g} type="button" onClick={() => setServerGenre(g)} className={optionPillClass(serverGenre === g)}>{g}</button>
                            ))}
                          </div>
                        </div>
                        <div className="grid gap-2.5">
                          <span className="font-sans text-[0.82rem] uppercase tracking-[0.14em] text-bb-muted-strong">Visibility</span>
                          <div className="grid grid-cols-2 gap-1 border-2 border-bb-border/70 bg-bb-bg/50 p-1">
                            {ROOM_VISIBILITIES.map((v) => (
                              <button key={v} type="button" onClick={() => setServerVisibility(v)} className={optionPillClass(serverVisibility === v)}>
                                {v === "code_only" ? "Code Only" : v}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="grid gap-2.5">
                          <span className="font-sans text-[0.82rem] uppercase tracking-[0.14em] text-bb-muted-strong">Spice Level</span>
                          <div className="flex gap-2">
                            {serverSpice.map((active, i) => (
                              <button
                                key={i}
                                type="button"
                                onClick={() => setServerSpice((prev) => prev.map((v, j) => (j === i ? !v : v)))}
                                className={`bb-menu-item flex h-14 flex-1 items-center justify-center gap-0.5 border-2 transition-all ${active ? "border-bb-border/70 bg-bb-bg/40" : "border-bb-border/30 bg-bb-bg/20"}`}
                              >
                                {Array.from({ length: i + 1 }, (_, j) => (
                                  <img key={j} src="/images/chili.png" alt="chili" className={`h-7 w-7 object-contain transition-all ${active ? "opacity-100" : "opacity-25 grayscale"}`} />
                                ))}
                              </button>
                            ))}
                          </div>
                        </div>
                        <button type="button" onClick={handleCreateServer} className="bb-menu-item w-full border-2 border-bb-accent bg-bb-accent/10 px-4 py-3 font-display text-[1rem] uppercase text-bb-ink bb-text-depth">
                          Create Room
                        </button>
                        {errorMessage ? (
                          <p className="font-sans text-[0.72rem] uppercase tracking-[0.12em] text-[#ffb0a7]">{errorMessage}</p>
                        ) : null}
                      </div>
                      )
                    ) : hasJoinedRoom ? (
                      <div className="flex min-h-full flex-1 flex-col gap-4">
                        <div className="flex h-[500px] flex-col gap-3 border-2 border-bb-border/70 bg-bb-bg/30 p-4">
                          <div className="flex items-center justify-between gap-3">
                            <p className="font-sans text-[0.82rem] uppercase tracking-[0.14em] text-bb-muted-strong">
                              Members
                            </p>
                            <p className="font-sans text-[0.82rem] uppercase tracking-[0.14em] text-bb-muted-strong">
                              {activeRoom.memberCount}/20
                            </p>
                          </div>
                          <div className="grid min-h-0 flex-1 gap-2 overflow-y-auto pr-1">
                            {activeRoom.members.map((member) => (
                              <div
                                key={member.userId}
                                className="flex items-center justify-between gap-2 border border-bb-border/60 bg-bb-bg/30 px-3 py-1.5"
                              >
                                <span className="font-display text-[0.75rem] uppercase tracking-[0.05em] text-bb-ink bb-text-depth md:text-[0.8rem]">
                                  {member.displayName}
                                </span>
                                {member.userId === activeRoom.host.userId ? (
                                  <span className="font-sans text-[0.62rem] uppercase tracking-[0.1em] text-bb-accent-soft">
                                    Host
                                  </span>
                                ) : null}
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="mt-auto grid items-stretch gap-3 md:grid-cols-[minmax(0,1fr)_auto_auto]">
                          <button
                            type="button"
                            onClick={handleLeaveServer}
                            className="bb-menu-item flex h-full w-full items-center justify-center border-2 border-bb-border/70 bg-bb-surface/72 px-4 py-3 font-sans text-[0.9rem] uppercase text-bb-ink"
                          >
                            Leave Room
                          </button>
                          <div
                            ref={codeMenuRef}
                            className="relative flex h-full justify-self-end"
                          >
                            <button
                              type="button"
                              aria-expanded={isCodeMenuOpen}
                              aria-controls={codeMenuId}
                              onClick={() =>
                                setIsCodeMenuOpen((currentOpen) => !currentOpen)
                              }
                              className="bb-menu-item flex h-full items-center justify-center border-2 border-bb-border/70 bg-bb-bg/40 px-4 py-3 font-display text-[0.9rem] uppercase text-bb-ink bb-text-depth"
                            >
                              {activeRoom.code}
                            </button>
                            <div
                              id={codeMenuId}
                              className={`absolute right-0 bottom-full z-20 mb-1.5 w-[10rem] origin-bottom-right border-2 border-bb-border bg-bb-surface p-1.5 shadow-[6px_6px_0_0_var(--bb-shadow)] transition-[opacity,transform] duration-180 ease-out ${
                                isCodeMenuOpen
                                  ? "pointer-events-auto translate-y-0 opacity-100"
                                  : "pointer-events-none translate-y-2 opacity-0"
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => copyValue("code", activeRoom.code)}
                                className="bb-menu-item w-full border-2 border-bb-border/60 bg-bb-surface/78 px-3 py-2.5 text-left font-sans text-[0.85rem] uppercase text-bb-ink"
                              >
                                Copy Code
                              </button>
                              {activeRoomLink ? (
                                <button
                                  type="button"
                                  onClick={() => copyValue("link", activeRoomLink)}
                                  className="bb-menu-item mt-1.5 w-full border-2 border-bb-border/60 bg-bb-surface/78 px-3 py-2.5 text-left font-sans text-[0.85rem] uppercase text-bb-ink"
                                >
                                  Copy Link
                                </button>
                              ) : null}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="bb-menu-item flex h-full items-center justify-center border-2 border-bb-accent/70 bg-bb-accent/10 px-4 py-3 font-sans text-[0.9rem] uppercase text-bb-ink"
                          >
                            Ready
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="grid gap-4">
                        <label className="grid gap-2.5">
                          <span className="font-sans text-[0.82rem] uppercase tracking-[0.14em] text-bb-muted-strong">
                            Room Code
                          </span>
                          <input
                            value={joinCode}
                            onChange={(event) =>
                              setJoinCode(event.target.value.toUpperCase())
                            }
                            maxLength={ROOM_CODE_LENGTH}
                            placeholder="ABC123"
                            className="border-2 border-bb-border/70 bg-bb-bg/40 px-4 py-3 font-display text-[1.2rem] uppercase tracking-[0.16em] text-bb-ink outline-none placeholder:text-bb-muted focus:border-bb-accent bb-text-depth"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => handleJoinServer(joinCode)}
                          className="bb-menu-item w-full border-2 border-bb-accent bg-bb-accent/10 px-4 py-3 font-display text-[1rem] uppercase text-bb-ink bb-text-depth"
                        >
                          Join Room
                        </button>
                        {errorMessage ? (
                          <p className="font-sans text-[0.72rem] uppercase tracking-[0.12em] text-[#ffb0a7]">
                            {errorMessage}
                          </p>
                        ) : null}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : null}
          </section>
        </div>
      ) : null}
    </>
  );
}

function modePillClass(isActive: boolean, isDisabled = false) {
  return `flex min-h-[3.9rem] min-w-0 items-center justify-center border px-4 py-3 text-center font-sans text-[0.82rem] uppercase tracking-[0.12em] transition-colors md:text-[0.88rem] ${
    isDisabled
      ? "cursor-not-allowed border-bb-border/40 bg-bb-bg/35 text-bb-muted/60"
      : isActive
        ? "cursor-pointer border-bb-selection-ink bg-bb-accent text-bb-selection-ink"
        : "cursor-pointer border-transparent bg-bb-surface/72 text-bb-muted hover:border-bb-accent/40 hover:text-bb-ink"
  }`;
}

function optionPillClass(isActive: boolean) {
  return `bb-menu-item px-3 py-2.5 text-center font-sans text-[0.82rem] uppercase tracking-[0.12em] transition-colors ${
    isActive
      ? "border border-bb-selection-ink bg-bb-accent text-bb-selection-ink"
      : "border border-transparent bg-bb-surface/72 text-bb-muted hover:border-bb-accent/40 hover:text-bb-ink"
  }`;
}

function headerPillClass(isActive: boolean) {
  const depth = !isActive ? "bb-text-depth " : "";
  return `${depth}bb-menu-item min-w-[6rem] border px-3.5 py-2.5 text-center font-sans text-[0.86rem] uppercase tracking-[0.12em] transition-colors ${
    isActive
      ? "border-bb-selection-ink bg-bb-accent text-bb-selection-ink"
      : "border-transparent bg-bb-surface/72 text-bb-muted hover:border-bb-accent/40 hover:text-bb-ink"
  }`;
}
