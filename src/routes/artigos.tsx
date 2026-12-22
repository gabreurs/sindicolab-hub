import { createFileRoute } from "@tanstack/react-router";
import { irParaPortal } from "@/lib/irParaPortal";

// Endereço do portal: quem responde é o PHP (ver lib/irParaPortal).
export const Route = createFileRoute("/artigos")({
  beforeLoad: () => irParaPortal("/portal/"),
  component: () => null,
});
