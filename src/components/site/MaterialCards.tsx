// Peças da biblioteca de materiais (lista e página de cada material). Os materiais vêm do painel
// (/portal/painel > Site > Materiais). Tipos conhecidos ganham ícone próprio.
import { Link } from "@tanstack/react-router";
import { BookOpen, Download, FileSignature, FileText, ListChecks, Sheet } from "lucide-react";
import type { Material } from "@/services/materialsService";
import { trackMaterialDownload } from "@/services/analyticsService";

const ICONE: Record<string, typeof FileText> = { Modelo: FileSignature, Checklist: ListChecks, Guia: BookOpen, Planilha: Sheet, "E-book": FileText };
export const IconeTipo = ({ tipo, className }: { tipo: string; className?: string }) => {
  const I = ICONE[tipo] ?? FileText;
  return <I className={className} aria-hidden />;
};
export const formato = (m: Material) => [m.format || (m.file_url?.split("?")[0].split(".").pop() ?? "").toUpperCase(), m.pages ? `${m.pages} ${m.pages === 1 ? "página" : "páginas"}` : ""].filter(Boolean).join(" · ");
export const destaques = (m: Material) => (m.highlights || "").split("\n").map((x) => x.trim()).filter(Boolean);

/** Botão de download direto (sem passar pela página do material). */
export function Baixar({ m, grande }: { m: Material; grande?: boolean }) {
  if (!m.file_url) return null;
  return (
    <a
      href={m.file_url}
      download
      onClick={() => trackMaterialDownload(m)}
      className={`inline-flex items-center justify-center gap-2 rounded-full bg-ink font-medium text-background transition hover:bg-brand ${grande ? "px-6 py-3.5 text-sm" : "px-4 py-2.5 text-[13px]"}`}
    >
      <Download className="h-4 w-4" aria-hidden />
      {m.cta_label || "Baixar grátis"}
    </a>
  );
}

export function CartaoMaterial({ m }: { m: Material }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-soft transition hover:-translate-y-0.5 hover:shadow-card">
      <Link to="/materiais/$slug" params={{ slug: m.slug }} className="block aspect-[16/10] overflow-hidden bg-secondary" tabIndex={-1} aria-hidden>
        {m.cover_url ? (
          <img src={m.cover_url} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" />
        ) : (
          <span className="grid h-full place-items-center"><IconeTipo tipo={m.type} className="h-10 w-10 text-ink-soft" /></span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.12em]">
          <span className="text-brand">{m.type}</span>
          <span className="text-ink-soft">· {m.category}</span>
        </div>
        <h3 className="mt-2 font-display text-lg leading-snug tracking-[-0.02em] text-balance">
          <Link to="/materiais/$slug" params={{ slug: m.slug }} className="hover:text-brand">{m.title}</Link>
        </h3>
        {m.description && <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink-soft">{m.description}</p>}
        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <span className="text-xs text-ink-soft">{formato(m)}</span>
          <Baixar m={m} />
        </div>
      </div>
    </article>
  );
}

