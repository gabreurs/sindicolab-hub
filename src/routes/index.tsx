import { useEffect } from "react";
import { createFileRoute, Navigate } from "@tanstack/react-router";
import { raizVaiParaPortal } from "@/config/home";
import { useTenant, isPlatformHost } from "@/lib/tenant/TenantProvider";
import { buildSeo } from "@/lib/seo";
import { IntroLoader } from "@/components/site/IntroLoader";
import { Header } from "@/components/site/Header";
import { HomeEntry } from "@/components/site/v2/HomeEntry";
import { Footer } from "@/components/site/Footer";
import { SmoothScroll } from "@/components/site/SmoothScroll";

export const Route = createFileRoute("/")({
  head: () =>
    buildSeo({
      title: "Síndico profissional, cursos e materiais para condomínio | SíndicoLab",
      description:
        "SíndicoLab é o ecossistema condominial brasileiro: encontre síndico profissional, acesse cursos para síndicos, baixe materiais para condomínio e leia conteúdo de gestão condominial.",
      path: "/",
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "SíndicoLab",
          url: "https://sindicolab.com",
          logo: "https://sindicolab.com/brand/logo-sindicolab-ink.svg",
          sameAs: ["https://quero1sindico.com", "https://downloads.sindicolab.com"],
        },
        {
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "SíndicoLab",
          url: "https://sindicolab.com",
          potentialAction: {
            "@type": "SearchAction",
            target: "https://sindicolab.com/portal/busca?q={search_term_string}",
            "query-input": "required name=search_term_string",
          },
        },
      ],
    }),
  component: Index,
});

function Index() {
  const { tenant, loading } = useTenant();
  const slug = tenant?.organization?.slug;
  // Endereço de uma empresa white-label: a entrada é a Academy pública dela.
  const clientHost = typeof window !== "undefined" && !isPlatformHost(window.location.hostname);
  // Home adormecida (src/config/home.ts): a raiz abre no portal, que é uma página PHP (carga completa).
  const paraPortal = typeof window !== "undefined" && raizVaiParaPortal(window.location);
  useEffect(() => {
    if (paraPortal) window.location.replace("/portal/" + window.location.search + window.location.hash);
  }, [paraPortal]);
  if (paraPortal) return null;
  // Endereço de cliente vai direto para a Academy dele, sem abertura do SíndicoLab.
  if (clientHost || (!loading && slug && slug !== "sindicolab")) {
    return <Navigate to="/academy" replace />;
  }
  return (
    <>
      <SmoothScroll />
      <IntroLoader />
      <main className="min-h-screen bg-background text-ink flex flex-col">
        <Header />
        <HomeEntry />
        <Footer />
      </main>
    </>
  );
}
