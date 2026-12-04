// Materiais do site: vêm do painel do SíndicoLab (/portal/painel > Site > Materiais), pela API pública do portal.

export type MaterialStatus = "published" | "draft";

export type Material = {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  type: string;
  cover_url: string | null;
  file_url: string;
  cta_label: string;
  status: MaterialStatus;
  is_featured: boolean;
  published_at: string;
};

export type MaterialInput = Omit<Material, "id"> & { id?: string };

const API = "/portal/api/site/materiais";
const PAINEL = "Materiais agora são editados no painel: /portal/painel";

export const materialsService = {
  async list(): Promise<Material[]> {
    const r = await fetch(API).catch(() => null);
    const rows = (r && r.ok ? await r.json() : []) as Material[];
    return rows.sort((a, b) => String(b.published_at).localeCompare(String(a.published_at)));
  },

  async getBySlug(slug: string): Promise<Material | null> {
    return (await materialsService.list()).find((m) => m.slug === slug) ?? null;
  },

  async create(_: MaterialInput): Promise<Material> { throw new Error(PAINEL); },
  async update(_id: string, _p: Partial<MaterialInput>) { throw new Error(PAINEL); },
  async remove(_id: string) { throw new Error(PAINEL); },
};
