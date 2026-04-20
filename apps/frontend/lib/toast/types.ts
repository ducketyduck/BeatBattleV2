export type PresenceTone =
  | "join"
  | "leave"
  | "kick"
  | "rematch"
  | "disconnect";

export type ToastPayload =
  | {
      kind: "error";
      message: string;
      hint?: string;
      duration?: number;
    }
  | {
      kind: "presence";
      tone: PresenceTone;
      message: string;
      duration?: number;
    };

export type QueuedToast = { id: string } & ToastPayload;
