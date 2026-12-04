import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";

// O painel do SíndicoLab é um só: /portal/painel. O console antigo (/admin) falava com o Supabase do Rafael, que foi
// desligado; tudo o que ele tinha (site, Academy, clientes) foi importado para o painel. Quem abrir /admin vai para lá.
export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({ meta: [{ title: "Painel SíndicoLab" }, { name: "robots", content: "noindex" }] }),
  component: () => {
    useEffect(() => { window.location.replace("/portal/painel"); }, []);
    return null;
  },
});
