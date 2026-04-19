# BeatBattle Repository Guide

## Mission

BeatBattle is a realtime multiplayer music game built around three service pillars:

- `apps/web`: the stateless web layer for UI, auth, profiles, shop, leaderboards, uploads, and game-session ticket issuance
- `apps/game-server`: the stateful Bun WebSocket server for matchmaking, lobby chat, battle phases, voting, and live state sync
- `apps/workers`: background workers for audio trimming, upload ingestion, analysis, and other non-realtime jobs

The repository is organized so cross-service contracts and core game rules are shared, while runtime adapters stay inside their owning service.

## Service Map

### Apps

- `apps/web`
  - Owns browser-facing HTTP, authentication, server actions, route handlers, and rendering.
  - May read and write durable data through shared DB/auth/storage packages.
  - Mints short-lived `GameSessionTicket` tokens for WebSocket joins.
- `apps/game-server`
  - Owns WebSocket connections, matchmaking, lobby lifecycle, battle state, vote intake, and realtime fan-out.
  - Uses Redis as the source of truth for live game state.
  - Exposes only minimal operational HTTP endpoints such as health and metrics.
- `apps/workers`
  - Owns BullMQ queue consumers and background pipelines.
  - Processes audio/media work and other asynchronous jobs.
  - Updates PostgreSQL and publishes completion/progress notifications when needed.

### Shared packages

- `packages/contracts`
  - All cross-service schemas, DTOs, events, queue payloads, and ticket shapes.
  - Must stay runtime-agnostic.
- `packages/domain`
  - Pure business rules for matchmaking, battles, voting, progression, Beatbucks, and shop behavior.
  - No framework or transport dependencies.
- `packages/db`
  - Prisma schema, generated client, migrations, seeds, and repository helpers for PostgreSQL.
- `packages/auth`
  - Better Auth setup, session helpers, permission checks, and game-ticket signing/verification.
- `packages/storage`
  - Object storage abstractions, signed-upload helpers, and asset URL builders.
- `packages/config`
  - Shared env parsing, logger setup, and runtime configuration defaults.
- `packages/ui`
  - Shared React UI primitives used by `apps/web` only.

## Hard Rules

- Do not treat in-process memory as the source of truth for lobbies, matches, or live vote state.
- Do not place Prisma queries or domain/business logic directly in React components.
- Do not invent ad hoc cross-service payloads; define them in `packages/contracts` first.
- Do not run CPU-heavy audio or media processing in HTTP handlers, server actions, or WebSocket handlers.
- Do not import app code into shared packages.
- Do not place framework-specific types or Bun/Next.js APIs inside `packages/domain`.
- Do not make the game server a general-purpose HTTP API; browser-facing HTTP belongs in `apps/web`.
- Do not bypass shared contracts for Redis payloads, queue jobs, or WebSocket messages.

## Data Ownership

- PostgreSQL is the durable system of record for users, beats, inventories, purchases, rank progression, ledgers, and match summaries.
- Redis is the live source of truth for matchmaking, lobby membership, battle state, connection presence, and realtime coordination.
- Object storage is the source of truth for uploaded audio and derived media artifacts.
- CDN-delivered static assets should stay off the core app servers whenever practical.

## Change Workflow

When a change crosses service boundaries, follow this order:

1. Update `packages/contracts`.
2. Update `packages/domain` if business rules changed.
3. Update service adapters in `apps/web`, `apps/game-server`, and/or `apps/workers`.
4. Add or update tests at the touched package boundary and the touched app boundary.

When a change is local to one service, keep the change inside that service unless it clearly belongs in a shared package.

## Expected App Structure

### `apps/web`

- `app/`: layouts, routes, server components, route handlers
- `src/server/queries`: read-side database access
- `src/server/actions`: server actions for first-party mutations
- `src/server/game-session`: game ticket issuance
- `src/lib`: client-safe helpers only

### `apps/game-server`

- `src/bootstrap`: startup and env wiring
- `src/ws`: connection, auth, and session handling
- `src/lobbies`: matchmaking and lobby lifecycle
- `src/battles`: battle state machine and timers
- `src/state`: Redis repositories, locks, pub/sub, presence
- `src/persistence`: durable writes at match boundaries

### `apps/workers`

- `src/queues`: queue registration
- `src/processors`: job processors
- `src/pipelines`: multi-step orchestration
- `src/notifications`: completion/progress publishing

## Commands

These are the expected repo-level workflows. Keep command names aligned with them as the codebase grows.

- Root development:
  - `bun run dev`
  - `bun run build`
  - `bun run check-types`
  - `bun run lint`
- Filtered app development:
  - `bun --filter web run dev`
  - `bun --filter game-server run dev`
  - `bun --filter workers run dev`
- Database:
  - `bun --filter @repo/db run prisma:generate`
  - `bun --filter @repo/db run prisma:migrate`
  - `bun --filter @repo/db run prisma:seed`
- Workers:
  - `bun --filter workers run dev`
  - `bun --filter workers run test`
- Integration and package tests:
  - `bun --filter @repo/contracts test`
  - `bun --filter @repo/domain test`
  - `bun --filter @repo/db test`
  - `bun --filter game-server test`
  - `bun --filter web test`

## Testing Expectations

- Add unit tests in `packages/domain` for game rules and economy logic.
- Add contract tests in `packages/contracts` for WebSocket payloads, queue payloads, and ticket shapes.
- Add repository/integration tests in `packages/db` for durable writes and read models.
- Add Redis-backed integration tests for `apps/game-server`.
- Add queue/integration tests for `apps/workers`.
- Add web integration tests for auth, uploads, shop flows, profiles, leaderboards, and game-ticket issuance.
- Preserve an end-to-end path covering login, beat submission, lobby join, battle completion, voting, and reward persistence.

## Local AGENTS Files

- The root `AGENTS.md` is the canonical guide for the entire repo.
- App-level `AGENTS.md` files should be short supplements for framework/runtime caveats only.
- `apps/web/AGENTS.md` should contain only Next.js-specific guidance and should point back to this root file.
- Do not duplicate architecture, ownership, or domain rules in app-level supplements unless a local exception is unavoidable.

## Implementation Defaults

- Use Better Auth for web authentication and mint short-lived signed `GameSessionTicket` tokens for the game server.
- Use BullMQ with Redis for background processing.
- Keep shared contracts runtime-agnostic and shared domain logic pure.
- Prefer a single-primary-region deployment model first; do not assume multi-region active/active semantics.
