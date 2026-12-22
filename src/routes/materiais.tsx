import { createFileRoute, Link } from "@tanstack/react-router";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, BookOpen, MessageCircle, Search, Sparkles } from "lucide-react";
import { Baixar, CartaoMaterial, destaques, IconeTipo } from "@/components/site/MaterialCards";
import { buildSeo } from "@/lib/seo";
import { materialsService, type Material } from "@/services/materialsService";
import { matchesSearch } from "@/lib/searchText";
import { whatsappRafaelUrl } from "@/config/external-links";

export const Route = createFileRoute("/materiais")({
  head: () =>
    buildSeo({
      title: "Materiais gratuitos para síndicos: modelos, checklists e guias | SíndicoLab",
      description:
        "Baixe grátis modelos de edital, notificação, checklists de assembleia, reforma e prestação de contas e guias para o condomínio. PDF pronto para usar, sem cadastro.",
      path: "/materiais",
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "Materiais gratuitos para síndicos",
        url: "https://sindicolab.com/materiais",
        inLanguage: "pt-BR",
      },
    }),
  component: MateriaisPage,
});

function MateriaisPage() {
  const [q, setQ] = useState("");
  const [tipo, setTipo] = useState("Todos");
  const [itens, setItens] = useState<Material[] | null>(null);

  useEffect(() => {
    let fim = false;
    materialsService.list().then((l) => !fim && setItens(l)).catch(() => !fim && setItens([]));
    return () => { fim = true; };
  }, []);

  const lista = itens ?? [];
  const destaque = lista.find((m) => m.is_featured) ?? null;
  const tipos = useMemo(() => {
    const c = new Map<string, number>();
    lista.forEach((m) => c.set(m.type, (c.get(m.type) || 0) + 1));
    return [...c.entries()].sort((a, b) => b[1] - a[1]);
  }, [lista]);
  const filtrados = useMemo(
    () => lista.filter((m) => (tipo === "Todos" || m.type === tipo) && matchesSearch(q, m.title, m.category, m.type, m.description)),
    [lista, q, tipo],
  );
  const buscando = q.trim() !== "" || tipo !== "Todos";
  const grade = buscando || !destaque ? filtrados : filtrados.filter((m) => m.id !== destaque.id);
  const capas = lista.filter((m) => m.cover_url).slice(0, 3);

  return (
    <main className="flex min-h-screen flex-col bg-background text-ink">
      <Header />
      <Breadcrumbs items={[{ label: "Materiais" }]} />

      {/* Abertura: o que é, por que vale a pena e busca */}
      <section className="relative overflow-hidden border-b border-border bg-secondary/40 pb-14 pt-6 md:pt-10">
        <div className="container-x grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-brand">Biblioteca gratuita</p>
            <h1 className="mt-4 max-w-2xl font-display text-4xl leading-[1.02] tracking-[-0.04em] text-balance md:text-6xl">
              Modelos, checklists e guias para o dia a dia do condomínio.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-soft md:text-lg">
              Materiais prontos para usar na assembleia, na cobrança, nas obras e na prestação de contas, escritos a partir do texto da lei.
            </p>
            <ul className="mt-6 flex flex-wrap gap-2 text-[13px]">
              {["Grátis", "Sem cadastro", "PDF pronto para imprimir", "Com a base legal"].map((x) => (
                <li key={x} className="rounded-full border border-border bg-background px-3 py-1.5 text-ink-soft">{x}</li>
              ))}
            </ul>
            <label className="mt-8 flex max-w-xl items-center gap-3 rounded-2xl border border-border bg-background px-5 py-4 shadow-soft focus-within:border-brand">
              <Search className="h-5 w-5 text-ink-soft" aria-hidden />
              <span className="sr-only">Buscar material</span>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar por assembleia, reforma, cobrança…"
                className="flex-1 bg-transparent text-ink outline-none placeholder:text-ink-soft/60"
              />
            </label>
          </div>
          {capas.length > 0 && (
            <div className="relative hidden h-[380px] lg:block" aria-hidden>
              {capas.map((m, k) => (
                <img
                  key={m.id}
                  src={m.cover_url!}
                  alt=""
                  className="absolute w-[80%] rounded-2xl border border-white/70 shadow-card"
                  style={{ right: `${k * 9}%`, top: `${k * 15}%`, transform: `rotate(${(1 - k) * 4}deg)`, zIndex: 3 - k }}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Destaque */}
      {destaque && !buscando && (
        <section className="border-b border-border py-12">
          <div className="container-x">
            <article className="grid overflow-hidden rounded-3xl border border-border bg-card shadow-card md:grid-cols-[1.05fr_1fr]">
              <Link to="/materiais/$slug" params={{ slug: destaque.slug }} className="block bg-secondary" tabIndex={-1} aria-hidden>
                {destaque.cover_url && <img src={destaque.cover_url} alt="" className="h-full w-full object-cover" />}
              </Link>
              <div className="flex flex-col justify-center gap-4 p-7 md:p-10">
                <p className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-brand"><Sparkles className="h-3.5 w-3.5" aria-hidden />Em destaque · {destaque.type}</p>
                <h2 className="font-display text-2xl leading-tight tracking-[-0.03em] text-balance md:text-4xl">{destaque.title}</h2>
                <p className="leading-relaxed text-ink-soft">{destaque.description}</p>
                {destaques(destaque).length > 0 && (
                  <ul className="grid gap-2 text-sm">
                    {destaques(destaque).map((x) => <li key={x} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 flex-none rounded-full bg-brand" />{x}</li>)}
                  </ul>
                )}
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <Baixar m={destaque} grande />
                  <Link to="/materiais/$slug" params={{ slug: destaque.slug }} className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink">
                    Ver o que tem dentro <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                </div>
              </div>
            </article>
          </div>
        </section>
      )}

      {/* Todos os materiais */}
      <section className="border-b border-border py-14">
        <div className="container-x">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl tracking-[-0.03em] md:text-3xl">{buscando ? "Resultado da busca" : "Todos os materiais"}</h2>
              {itens && <p className="mt-1 text-sm text-ink-soft">{filtrados.length} {filtrados.length === 1 ? "material" : "materiais"}</p>}
            </div>
            {tipos.length > 1 && (
              <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por tipo">
                {[["Todos", lista.length] as [string, number], ...tipos].map(([t, n]) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={tipo === t}
                    onClick={() => setTipo(t)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] transition ${tipo === t ? "border-ink bg-ink text-background" : "border-border text-ink-soft hover:border-ink hover:text-ink"}`}
                  >
                    {t !== "Todos" && <IconeTipo tipo={t} className="h-3.5 w-3.5" />}
                    {t} <span className="opacity-60">{n}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {!itens ? (
            <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((k) => <div key={k} className="h-80 animate-pulse rounded-2xl bg-border/50" />)}</div>
          ) : grade.length ? (
            <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{grade.map((m) => <CartaoMaterial key={m.id} m={m} />)}</div>
          ) : (
            <div className="mt-8 rounded-2xl border border-dashed border-border px-6 py-16 text-center text-ink-soft">
              {lista.length ? "Nenhum material encontrado para essa busca." : "Os materiais estão sendo preparados. Volte em breve."}
            </div>
          )}
        </div>
      </section>

      {/* Pedido e próximo passo */}
      <section className="py-14">
        <div className="container-x grid gap-5 md:grid-cols-2">
          <div className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-8 shadow-soft">
            <MessageCircle className="h-6 w-6 text-brand" aria-hidden />
            <h2 className="font-display text-2xl tracking-[-0.03em]">Precisa de um modelo que não está aqui?</h2>
            <p className="text-ink-soft">Conte o que você precisa. Os pedidos mais frequentes viram os próximos materiais da biblioteca.</p>
            <a href={whatsappRafaelUrl("Olá, Rafael! Vim pela página de materiais do SíndicoLab e queria sugerir um modelo: ")} target="_blank" rel="noopener noreferrer" className="mt-auto inline-flex w-fit items-center gap-2 rounded-full border border-border px-5 py-3 text-sm font-medium transition hover:border-ink">
              Pedir um material <ArrowRight className="h-4 w-4" aria-hidden />
            </a>
          </div>
          <div className="flex flex-col gap-3 rounded-3xl p-8 text-white shadow-card gradient-lab">
            <BookOpen className="h-6 w-6" aria-hidden />
            <h2 className="font-display text-2xl tracking-[-0.03em]">Do checklist à prática</h2>
            <p className="text-white/80">Na SíndicoLab Academy, as trilhas para síndicos, conselheiros e equipes mostram como aplicar tudo isso na rotina do prédio.</p>
            <Link to="/academy/catalogo" className="mt-auto inline-flex w-fit items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-medium text-ink transition hover:bg-white/90">
              Ver os cursos <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
