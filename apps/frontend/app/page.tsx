import { api } from "@/lib/api-client";

export const dynamic = "force-dynamic";

async function loadApiState() {
  const health = await api.api.health.get();
  const battle = await api.api.battles({ id: "spring-finals" }).get();

  return {
    battle: battle.data,
    health: health.data,
  };
}

export default async function Home() {
  const { battle, health } = await loadApiState();

  return (
    <main className="min-h-screen bg-stone-950 px-6 py-16 text-stone-100">
      <div className="mx-auto flex max-w-4xl flex-col gap-8">
        <div className="space-y-3">
          <p className="text-sm uppercase tracking-[0.3em] text-amber-300">Eden + Elysia</p>
          <h1 className="text-4xl font-semibold tracking-tight">Frontend and backend now share one typed API contract.</h1>
          <p className="max-w-2xl text-base leading-7 text-stone-300">
            This page is calling the backend through Eden Treaty with the route types inferred from the shared Elysia app definition in the workspace.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <section className="rounded-3xl border border-stone-800 bg-stone-900/70 p-6">
            <p className="text-sm uppercase tracking-[0.2em] text-stone-400">Health</p>
            <pre className="mt-4 overflow-x-auto text-sm text-emerald-300">{JSON.stringify(health, null, 2)}</pre>
          </section>

          <section className="rounded-3xl border border-stone-800 bg-stone-900/70 p-6">
            <p className="text-sm uppercase tracking-[0.2em] text-stone-400">Sample Battle</p>
            <pre className="mt-4 overflow-x-auto text-sm text-sky-300">{JSON.stringify(battle, null, 2)}</pre>
          </section>
        </div>
      </div>
    </main>
  );
}
