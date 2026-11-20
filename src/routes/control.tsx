import { createFileRoute, useRouter, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { LockKeyhole, LogOut, RefreshCw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getControl, unlockControl, lockControl } from "@/lib/control.functions";
import { normalize, titleCase } from "@/lib/guests";
import wordmark from "@/assets/mileworld-wordmark-official-opt.webp.asset.json";

const controlQuery = queryOptions({ queryKey: ["private-visits"], queryFn: () => getControl(), staleTime: 0 });

export const Route = createFileRoute("/control")({
  loader: ({ context }) => context.queryClient.ensureQueryData(controlQuery),
  head: () => ({ meta: [
    { title: "Control de visitas — MILEWORLD" },
    { name: "description", content: "Panel privado de aperturas de la invitación MILEWORLD." },
    { property: "og:title", content: "Control de visitas — MILEWORLD" },
    { property: "og:description", content: "Panel privado de la invitación de Milena Montiel." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: Control,
  errorComponent: ({ reset }) => <main className="min-h-svh bg-background px-6 py-20 text-foreground"><p>No se pudieron cargar las visitas.</p><Button onClick={reset} className="mt-6">Intentar de nuevo</Button></main>,
});

function lastSeen(value: string | null) {
  if (!value) return "Sin visitas";
  return new Intl.DateTimeFormat("es-PY", { dateStyle: "short", timeStyle: "short", timeZone: "America/Asuncion" }).format(new Date(value));
}

function Control() {
  const router = useRouter();
  const { queryClient } = Route.useRouteContext();
  const { data, isFetching, refetch, error: queryError } = useSuspenseQuery({ ...controlQuery,
    refetchInterval: (query) => query.state.data?.unlocked ? 30000 : false,
    refetchIntervalInBackground: false,
  });
  const unlock = useServerFn(unlockControl);
  const lock = useServerFn(lockControl);
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"ranking" | "pending">("ranking");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const result = await unlock({ data: { pin } });
      setPin("");
      if (!result.ok) { setError("PIN incorrecto."); return; }
      await queryClient.invalidateQueries({ queryKey: controlQuery.queryKey });
      await router.invalidate();
    } catch { setError("No se pudo abrir el panel. Intentá de nuevo."); }
    finally { setBusy(false); }
  }
  async function logout() {
    setBusy(true); setError("");
    try {
      await lock();
      queryClient.setQueryData(controlQuery.queryKey, { unlocked: false, rows: [] });
      await router.invalidate();
    } catch { setError("No se pudo cerrar el panel. Intentá de nuevo."); }
    finally { setBusy(false); }
  }
  const opened = data.rows.filter((row) => row.visits > 0).length;
  const totalVisits = data.rows.reduce((sum, row) => sum + row.visits, 0);
  const rows = data.rows.filter((row) => (tab === "pending" ? row.visits === 0 : row.visits > 0) && normalize(row.name).includes(normalize(search)));
  return <main className="min-h-svh bg-background text-foreground px-6 py-10 font-sans">
    <div className="mx-auto w-full max-w-xl">
      <header className="flex items-center justify-between gap-4 border-b border-border pb-6">
        <img src={wordmark.url} alt="MILEWORLD" className="w-40 object-contain" />
        {data.unlocked && <Button variant="ghost" size="icon" className="h-12 w-12" title="Cerrar panel" aria-label="Cerrar panel" disabled={busy} onClick={logout}><LogOut /></Button>}
      </header>
      {!data.unlocked ? <section className="py-16">
        <LockKeyhole className="h-6 w-6 text-muted-foreground" />
        <h1 className="mt-6 font-display text-4xl">Panel privado</h1>
        <form onSubmit={submit} className="mt-10 space-y-5 max-w-sm">
          <label htmlFor="control-pin" className="block text-sm text-muted-foreground">PIN de acceso</label>
          <Input id="control-pin" name="pin" type="password" inputMode="numeric" autoComplete="current-password" maxLength={4} pattern="[0-9]{4}" required value={pin} onChange={(event) => setPin(event.target.value.replace(/\D/g, ""))} className="h-14 text-lg" />
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="h-14 w-full" disabled={busy || pin.length !== 4}>{busy ? "Abriendo…" : "Entrar al panel"}</Button>
        </form>
      </section> : <>
        <div className="flex items-center justify-between gap-3 mt-10">
          <h1 className="font-display text-4xl">Visitas</h1>
          <Button variant="outline" size="icon" className="h-12 w-12" aria-label="Actualizar visitas" title="Actualizar visitas" disabled={isFetching} onClick={() => void refetch()}><RefreshCw className={isFetching ? "animate-spin" : ""} /></Button>
        </div>
        <section className="py-8 border-b border-border">
          <p className="font-display text-5xl tabular-nums">{opened} <span className="text-muted-foreground text-2xl">de {data.rows.length}</span></p>
          <p className="mt-3 text-sm text-muted-foreground">invitados ya abrieron su invitación</p>
          <div className="flex gap-8 mt-7 text-sm"><p><strong>{totalVisits}</strong> visitas totales</p><p><strong>{data.rows.length - opened}</strong> pendientes</p></div>
        </section>
        {(error || queryError) && <p role="alert" className="mt-5 text-sm text-destructive">{error || "No se pudo actualizar. Intentá de nuevo."}</p>}
        <div role="tablist" aria-label="Listas de invitados" className="flex border-b border-border mt-6">
          <Button role="tab" aria-selected={tab === "ranking"} variant={tab === "ranking" ? "secondary" : "ghost"} className="h-12 flex-1 rounded-none" onClick={() => setTab("ranking")}>Ranking</Button>
          <Button role="tab" aria-selected={tab === "pending"} variant={tab === "pending" ? "secondary" : "ghost"} className="h-12 flex-1 rounded-none" onClick={() => setTab("pending")}>Pendientes</Button>
        </div>
        <div className="relative mt-6"><Search aria-hidden className="absolute left-3 top-4 h-5 w-5 text-muted-foreground" /><Input aria-label="Buscar invitado" placeholder="Buscar invitado" value={search} onChange={(event) => setSearch(event.target.value)} className="h-14 pl-11" /></div>
        <ul className="mt-5 divide-y divide-border">
          {rows.map((row) => <li key={row.name} className="py-5 flex items-start justify-between gap-4">
            <div className="min-w-0"><p className="text-base break-words">{titleCase(row.name)}</p><p className="mt-2 text-xs text-muted-foreground">{row.lastVisit ? `Última vez: ${lastSeen(row.lastVisit)}` : "Todavía no abrió su invitación"}</p></div>
            {row.visits > 0 && <p className="shrink-0 text-sm tabular-nums">{row.visits} {row.visits === 1 ? "visita" : "visitas"}</p>}
          </li>)}
        </ul>
        {rows.length === 0 && <p className="py-12 text-muted-foreground text-sm">{search ? "No hay coincidencias." : tab === "pending" ? "Todos abrieron su invitación." : "Todavía no hay visitas registradas."}</p>}
      </>}
      <Button asChild variant="link" className="mt-8 px-0"><Link to="/">Volver a la invitación</Link></Button>
    </div>
  </main>;
}