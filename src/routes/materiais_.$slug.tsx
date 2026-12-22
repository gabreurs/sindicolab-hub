import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, BookOpen, Check, FileText, Share2 } from "lucide-react";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { Baixar, CartaoMaterial, destaques, formato } from "@/components/site/MaterialCards";
import { materialsService, type Material } from "@/services/materialsService";

export const Route = createFileRoute("/materiais_/$slug")({
  component: MaterialPage,
});

/** Título, descrição e imagem de compartilhamento do material (a página é montada no navegador). */
function useMeta(m: Material | null) {
  useEffect(() => {
    if (!m) return;
    const antes = document.title;
    document.title = `${m.title}: ${m.type.toLowerCase()} grátis para síndicos | SíndicoLab`;
    const set = (sel: string, attr: string, v: string) => document.querySelectorAll(sel).forEach((e) => e.setAttribute(attr, v));
    set('meta[name="description"]', "content", m.description);
    set('meta[property="og:title"]', "content", m.title);
    set('meta[property="og:description"]', "content", m.description);
    if (m.cover_url) set('meta[property="og:image"]', "content", new URL(m.cover_url, location.origin).href);
    return () => { document.title = antes; };
  }, [m]);
}

function MaterialPage() {
  const { slug } = Route.useParams();
  const [todos, setTodos] = useState<Material[] | null>(null);

  useEffect(() => {
    let fim = false;
    materialsService.list().then((l) => !fim && setTodos(l)).catch(() => !fim && setTodos([]));
    return () => { fim = true; };
  }, [slug]);

  const m = todos?.find((x) => x.slug === slug) ?? null;
  useMeta(m);
  const outros = m && todos ? [...todos.filter((x) => x.id !== m.id && x.category === m.category), ...todos.filter((x) => x.id !== m.id && x.category !== m.category)].slice(0, 3) : [];
  const itens = m ? destaques(m) : [];
  const compartilhar = m ? `https://wa.me/?text=${encodeURIComponent(`${m.title}, grátis no SíndicoLab: ${location.origin}/materiais/${m.slug}`)}` : "";

  return (
    <main className="flex min-h-screen flex-col bg-background text-ink">
      <Header />
      <Breadcrumbs items={[{ label: "Materiais", to: "/materiais" }, { label: m?.title ?? "Material" }]} />

      <section className="border-b border-border bg-secondary/40 pb-14 pt-6 md:pt-10">
        <div className="container-x">
          {!todos ? (
            <div className="grid gap-10 lg:grid-cols-2"><div className="h-72 animate-pulse rounded-2xl bg-border/50" /><div className="hidden h-72 animate-pulse rounded-2xl bg-border/50 lg:block" /></div>
          ) : m ? (
            <div className="grid items-center gap-10 lg:grid-cols-[1fr_1fr]">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.14em]"><span className="text-brand">{m.type}</span> <span className="text-ink-soft">· {m.category}</span></p>
                <h1 className="mt-4 max-w-2xl font-display text-3xl leading-[1.04] tracking-[-0.04em] text-balance md:text-5xl">{m.title}</h1>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-soft md:text-lg">{m.description}</p>
                <ul className="mt-6 flex flex-wrap gap-2 text-[13px]">
                  {[formato(m), "Grátis", "Sem cadastro", m.size_kb ? `${m.size_kb} KB` : ""].filter(Boolean).map((x) => (
                    <li key={x} className="rounded-full border border-border bg-background px-3 py-1.5 text-ink-soft">{x}</li>
                  ))}
                </ul>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  {m.file_url ? <Baixar m={m} grande /> : (
                    <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-5 py-3 text-sm text-ink-soft"><FileText className="h-4 w-4" aria-hidden />Arquivo em preparação</span>
                  )}
                  <a href={compartilhar} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-3 text-sm text-ink-soft transition hover:border-ink hover:text-ink">
                    <Share2 className="h-4 w-4" aria-hidden />Mandar para alguém
                  </a>
                </div>
              </div>
              {m.cover_url && <img src={m.cover_url} alt={`Capa do material ${m.title}`} className="w-full rounded-3xl border border-white/70 shadow-card" />}
            </div>
          ) : (
            <>
              <h1 className="font-display text-3xl tracking-[-0.03em] md:text-4xl">Material não encontrado</h1>
              <p className="mt-3 text-ink-soft">Esse material pode ter saído do ar ou o endereço está incorreto.</p>
              <Link to="/materiais" className="mt-6 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-medium text-background transition hover:bg-brand">
                <ArrowLeft className="h-4 w-4" aria-hidden />Voltar para os materiais
              </Link>
            </>
          )}
        </div>
      </section>

      {m && itens.length > 0 && (
        <section className="border-b border-border py-14">
          <div className="container-x grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <h2 className="font-display text-2xl tracking-[-0.03em] md:text-3xl">O que tem dentro</h2>
              <p className="mt-3 max-w-sm text-ink-soft">Para imprimir, preencher e usar na rotina do condomínio. A base legal vem no fim de cada material.</p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {itens.map((x) => (
                <li key={x} className="flex gap-3 rounded-2xl border border-border bg-card p-5 shadow-soft">
                  <span className="grid h-7 w-7 flex-none place-items-center rounded-full bg-brand-soft text-brand"><Check className="h-4 w-4" aria-hidden /></span>
                  <span className="leading-snug">{x}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {m && outros.length > 0 && (
        <section className="border-b border-border py-14">
          <div className="container-x">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="font-display text-2xl tracking-[-0.03em] md:text-3xl">Use junto</h2>
              <Link to="/materiais" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink">Todos os materiais <ArrowRight className="h-4 w-4" aria-hidden /></Link>
            </div>
            <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{outros.map((x) => <CartaoMaterial key={x.id} m={x} />)}</div>
          </div>
        </section>
      )}

      {m && (
        <section className="py-14">
          <div className="container-x">
            <div className="flex flex-col items-start gap-4 rounded-3xl p-8 text-white shadow-card gradient-lab md:flex-row md:items-center md:justify-between md:p-10">
              <div>
                <BookOpen className="h-6 w-6" aria-hidden />
                <h2 className="mt-3 font-display text-2xl tracking-[-0.03em] md:text-3xl">Quer ir além do material?</h2>
                <p className="mt-2 max-w-xl text-white/80">Na SíndicoLab Academy, as trilhas para síndicos, conselheiros e equipes mostram como aplicar isso na prática.</p>
              </div>
              <Link to="/academy/catalogo" className="inline-flex flex-none items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-medium text-ink transition hover:bg-white/90">
                Ver os cursos <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </div>
        </section>
      )}

      <Footer />
    </main>
  );
}
