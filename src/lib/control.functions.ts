import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { buildVisitRows, type VisitRow } from "./control.model";

export const recordVisit = createServerFn({ method: "POST" })
  .inputValidator(z.object({ name: z.string().min(1).max(120), eventId: z.string().uuid() }))
  .handler(async ({ data }) => {
    const { findReservationByGuestName, normalize } = await import("./guests");
    const reservation = findReservationByGuestName(data.name);
    const member = reservation?.integrantes.find((m) => normalize(m.nombre) === normalize(data.name));
    if (!reservation || !member) return { ok: false };
    // Narrow public write: only a known guest, server-owned time and code, no read access.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("invitation_visits").upsert({
      id: data.eventId, guest_name: member.nombre, access_code: reservation.accessCode,
    }, { onConflict: "id", ignoreDuplicates: true });
    if (error) console.error("Visit registration failed", error.code);
    return { ok: !error };
  });

export const unlockControl = createServerFn({ method: "POST" })
  .inputValidator(z.object({ pin: z.string().regex(/^\d{4}$/) }))
  .handler(async ({ data }) => {
    setResponseHeader("Cache-Control", "no-store");
    const { passwordMatches, controlSession } = await import("./control.server");
    const expected = process.env['CONTROL_PIN'];
    if (!expected) throw new Error("El panel privado no está disponible.");
    if (!passwordMatches(data.pin, expected)) return { ok: false };
    const session = await controlSession();
    await session.update({ unlocked: true });
    return { ok: true };
  });

export const getControl = createServerFn({ method: "GET" }).handler(async (): Promise<{ unlocked: boolean; rows: VisitRow[] }> => {
  setResponseHeader("Cache-Control", "no-store");
  const { controlSession } = await import("./control.server");
  const session = await controlSession();
  if (!session.data.unlocked) return { unlocked: false, rows: [] };
  // The shared-PIN session is verified before privileged reads.
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.rpc("invitation_visit_stats");
  if (error) throw new Error("No se pudieron cargar las visitas. Intentá de nuevo.");
  const { RESERVATIONS } = await import("./guests");
  const names = [...new Set(RESERVATIONS.flatMap((reservation) => reservation.integrantes.map((member) => member.nombre)))];
  return { unlocked: true, rows: buildVisitRows(names, (data ?? []).map((stat) => ({ ...stat, visits: Number(stat.visits) }))) };
});

export const lockControl = createServerFn({ method: "POST" }).handler(async () => {
  const { controlSession } = await import("./control.server");
  const session = await controlSession();
  await session.clear();
  return { ok: true };
});