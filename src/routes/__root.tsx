import { useEffect } from "react";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
} from "@tanstack/react-router";
import type { QueryClient } from "@tanstack/react-query";
import { TransitionProvider } from "@/providers/TransitionProvider";
import { AuthProvider } from "@/lib/auth/AuthProvider";
import { clearNativeScrollLock } from "@/lib/scroll-lock";
import { WhatsAppDock } from "@/components/site/WhatsAppDock";
import { LinkInicio } from "@/components/site/LinkInicio";
import { GlobalSearch } from "@/components/site/GlobalSearch";
import { clearTenantOverride, isPlatformHost } from "@/lib/tenant/TenantProvider";

/** Tags padrão do index.html (descrição, og:*, canonical), guardadas para voltar quando a página não traz as suas. */
const padroes = new Map<string, Element>();

// Endereços do site antigo (WordPress) que ainda aparecem no Google e em links de fora.
const LEGADO: [RegExp, string][] = [
  [/^\/category\/.*/, "/portal/"],
  [/^\/termos-de-uso\/?$/, "/termos"],
  [/^\/politica-de-privacidade\/$/, "/politica-de-privacidade"],
  [/^\/(downloads|materiais-gratuitos)\/?$/, "/materiais"],
  [/^\/curso-para-sindico-profissional\/?$/, "/cursos"],
  [/^\/cursos\/professores-sindicol(\/.*)?$/, "/quem-somos"],
];

function NotFoundComponent() {
  useEffect(() => {
    const p = location.pathname;
    const destino = LEGADO.find(([r]) => r.test(p))?.[1];
    if (destino) { location.replace(destino); return; }
    // página que não existe: o Google não deve indexar
    const m = document.createElement("meta");
    m.setAttribute("name", "robots"); m.setAttribute("content", "noindex"); m.setAttribute("data-404", "");
    document.head.querySelector('meta[name="robots"]:not([data-404])')?.remove();
    document.head.appendChild(m);
    document.title = "Página não encontrada | SíndicoLab";
    return () => m.remove();
  }, []);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="font-display text-7xl text-ink">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-ink">Página não encontrada</h2>
        <p className="mt-2 text-sm text-ink-soft">
          O endereço que você buscou não existe no SíndicoLab.
        </p>
        <div className="mt-6">
          <LinkInicio
            className="inline-flex items-center justify-center rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-background transition-colors hover:bg-brand"
          >
            Voltar para a home
          </LinkInicio>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold text-ink">Esta página não carregou</h1>
        <p className="mt-2 text-sm text-ink-soft">Algo deu errado. Tente novamente.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="rounded-full bg-ink px-4 py-2 text-sm text-background hover:bg-brand"
          >
            Tentar novamente
          </button>
          <LinkInicio className="rounded-full border border-border px-4 py-2 text-sm">
            Home
          </LinkInicio>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootComponent() {
  const matches = useRouterState({ select: (s) => s.matches });
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    clearNativeScrollLock();
    // Qualquer página do site SíndicoLab (fora de Academy/painéis) volta ao
    // tenant SíndicoLab; domínios de clientes não são afetados.
    if (!/^\/(academy|empresa|admin)(\/|$)/.test(pathname)) clearTenantOverride();
  }, [pathname]);

  // Aplica head() de cada match (title, meta, link, ld+json) no <head> real.
  // Em SPA não há SSR, então fazemos isso no cliente para que o navegador
  // mostre o título correto e crawlers que executam JS leiam OG/JSON-LD.
  useEffect(() => {
    const collected: Array<{ type: string; el: HTMLElement }> = [];
    let title: string | undefined;

    for (const m of matches) {
      const match = m as unknown as {
        meta?:
          | Array<Record<string, string>>
          | {
              meta?: Array<Record<string, string>>;
              links?: Array<Record<string, string>>;
              scripts?: Array<{ type?: string; children?: string }>;
            };
        links?: Array<Record<string, string>>;
        scripts?: Array<{ type?: string; children?: string }>;
      };
      const nested = Array.isArray(match.meta) ? undefined : match.meta;
      const meta = Array.isArray(match.meta) ? match.meta : nested?.meta;
      const links = match.links ?? nested?.links;
      const scripts = match.scripts ?? nested?.scripts;

      meta?.forEach((tag) => {
        if ("title" in tag && tag.title) {
          title = tag.title;
          return;
        }
        const el = document.createElement("meta");
        Object.entries(tag).forEach(([k, v]) => el.setAttribute(k, v));
        collected.push({ type: "meta", el });
      });
      links?.forEach((link) => {
        const el = document.createElement("link");
        Object.entries(link).forEach(([k, v]) => el.setAttribute(k, v));
        collected.push({ type: "link", el });
      });
      scripts?.forEach((s) => {
        const el = document.createElement("script");
        if (s.type) el.setAttribute("type", s.type);
        if (s.children) el.textContent = s.children;
        collected.push({ type: "script", el });
      });
    }

    // Remove tags injetadas anteriormente e devolve as padrão do index.html
    document.head.querySelectorAll("[data-rh]").forEach((n) => n.remove());
    const chave = (el: Element) =>
      el.tagName === "LINK" ? (el.getAttribute("rel") === "canonical" ? "canonical" : "") : el.getAttribute("name") ? `n:${el.getAttribute("name")}` : el.getAttribute("property") ? `p:${el.getAttribute("property")}` : "";
    if (!padroes.size) document.head.querySelectorAll("meta[name], meta[property], link[rel=canonical]").forEach((el) => { const k = chave(el); if (k) padroes.set(k, el); });
    padroes.forEach((el) => { if (!el.isConnected) document.head.appendChild(el); });

    if (title) document.title = title;
    collected.forEach(({ el }) => {
      // a tag da página substitui a padrão de mesmo nome (descrição, og:*, canonical...)
      const k = chave(el);
      if (k && padroes.has(k)) padroes.get(k)!.remove();
      el.setAttribute("data-rh", "");
      document.head.appendChild(el);
    });
  }, [matches]);

  const labHost = typeof window === "undefined" || isPlatformHost(window.location.hostname);
  return (
    <AuthProvider>
      <TransitionProvider>
        <Outlet />
        {labHost && <GlobalSearch />}
        {labHost && <WhatsAppDock />}
      </TransitionProvider>
    </AuthProvider>
  );
}
