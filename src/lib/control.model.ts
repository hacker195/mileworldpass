export interface VisitStat { guest_name: string; visits: number; last_visit: string }
export interface VisitRow { name: string; visits: number; lastVisit: string | null }

export function buildVisitRows(names: string[], stats: VisitStat[]): VisitRow[] {
  const lookup = new Map(stats.map((stat) => [stat.guest_name, stat]));
  return names.map((name) => {
    const stat = lookup.get(name);
    return { name, visits: stat?.visits ?? 0, lastVisit: stat?.last_visit ?? null };
  }).sort((a, b) => b.visits - a.visits || (b.lastVisit ?? "").localeCompare(a.lastVisit ?? "") || a.name.localeCompare(b.name, "es"));
}