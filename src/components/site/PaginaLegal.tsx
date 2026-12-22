// Molde das páginas institucionais de texto (privacidade, termos): cabeçalho, sumário e texto em coluna de leitura.
import type { ReactNode } from "react";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";

export function PaginaLegal({ titulo, resumo, atualizada, secoes }: { titulo: string; resumo: string; atualizada?: string; secoes: { id: string; t: string; c: ReactNode }[] }) {
  return (
    <main className="flex min-h-screen flex-col bg-background text-ink">
      <Header />
      <Breadcrumbs items={[{ label: titulo }]} />
      <section className="border-b border-border bg-secondary/40 pb-12 pt-6 md:pt-10">
        <div className="container-x">
          <h1 className="max-w-3xl font-display text-4xl leading-[1.04] tracking-[-0.04em] text-balance md:text-5xl">{titulo}</h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-soft md:text-lg">{resumo}</p>
          {atualizada && <p className="mt-4 text-sm text-ink-soft">Atualizada em {atualizada}.</p>}
        </div>
      </section>
      <section className="py-12">
        <div className="container-x grid gap-10 lg:grid-cols-[240px_1fr]">
          <nav aria-label="Nesta página" className="hidden lg:block">
            <ol className="sticky top-28 grid gap-2 text-sm text-ink-soft">
              {secoes.map((s, k) => <li key={s.id}><a href={`#${s.id}`} className="hover:text-ink">{k + 1}. {s.t}</a></li>)}
            </ol>
          </nav>
          <div className="max-w-3xl">
            {secoes.map((s, k) => (
              <section key={s.id} id={s.id} className="scroll-mt-28 border-b border-border py-7 first:pt-0 last:border-0 [&_li]:mt-1.5 [&_p+p]:mt-3 [&_p]:leading-relaxed [&_p]:text-ink-soft [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:text-ink-soft">
                <h2 className="mb-3 font-display text-xl tracking-[-0.02em] md:text-2xl">{k + 1}. {s.t}</h2>
                {s.c}
              </section>
            ))}
          </div>
        </div>
      </section>
      <Footer />
    </main>
  );
}
