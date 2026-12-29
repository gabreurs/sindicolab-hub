import type { AnchorHTMLAttributes } from "react";
import { Link } from "@tanstack/react-router";
import { HOME_ADORMECIDA } from "@/config/home";
import { isPlatformHost } from "@/lib/tenant/TenantProvider";

/**
 * Link "início" do site. Com a home adormecida, vai direto para o portal com <a> comum (sem piscar a raiz).
 * Em endereço de cliente white-label continua sendo "/", como antes.
 */
export function LinkInicio(props: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  const portal =
    HOME_ADORMECIDA && (typeof window === "undefined" || isPlatformHost(window.location.hostname));
  if (portal) return <a {...props} href="/portal/" />;
  return <Link to="/" {...props} />;
}
