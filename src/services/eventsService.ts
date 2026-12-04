// Eventos do site: vêm do painel do SíndicoLab (/portal/painel > Site > Eventos), pela API pública do portal.
// O Supabase do /admin antigo foi desligado; editar é só pelo painel.

export type EventFormat = "presencial" | "online";
export type EventStatus = "published" | "draft";

export type SiteEvent = {
  id: string;
  title: string;
  slug: string;
  short_description: string;
  content: string;
  cover_url: string | null;
  /** ISO — data/hora de início */
  starts_at: string;
  /** rótulo de horário exibido ("14h às 18h") */
  time_label: string | null;
  /** ISO — encerramento */
  ends_at: string | null;
  location: string | null;
  format: EventFormat;
  city: string | null;
  external_url: string | null;
  sympla_url: string | null;
  status: EventStatus;
  is_featured: boolean;
};

export type SiteEventInput = Omit<SiteEvent, "id"> & { id?: string };

const API = "/portal/api/site/eventos";
const PAINEL = "Eventos agora são editados no painel: /portal/painel";
/** "2026-10-16 20:18:52+00" (formato do Postgres) vira ISO que o navegador entende. */
const iso = (v: string | null) => (v ? new Date(v.replace(" ", "T").replace(/\+00$/, "Z")).toISOString() : null);

function isPast(ev: SiteEvent) {
  const ref = ev.ends_at ?? ev.starts_at;
  return new Date(ref).getTime() < Date.now();
}

export const eventsService = {
  async list(): Promise<SiteEvent[]> {
    const r = await fetch(API).catch(() => null);
    const rows = (r && r.ok ? await r.json() : []) as SiteEvent[];
    return rows.map((e) => ({ ...e, starts_at: iso(e.starts_at)!, ends_at: iso(e.ends_at) })).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  },

  /** Próximos primeiro (crescente) e realizados depois (mais recente primeiro). */
  async listSplit() {
    const all = await eventsService.list();
    const upcoming = all.filter((e) => !isPast(e));
    const past = all.filter(isPast).sort((a, b) => b.starts_at.localeCompare(a.starts_at));
    return { upcoming, past };
  },

  async getBySlug(slug: string): Promise<SiteEvent | null> {
    return (await eventsService.list()).find((e) => e.slug === slug) ?? null;
  },

  isPast,

  async create(_: SiteEventInput): Promise<SiteEvent> { throw new Error(PAINEL); },
  async update(_id: string, _p: Partial<SiteEventInput>) { throw new Error(PAINEL); },
  async remove(_id: string) { throw new Error(PAINEL); },
};
