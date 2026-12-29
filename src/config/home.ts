import { isPlatformHost } from "@/lib/tenant/TenantProvider";

/**
 * HOME ADORMECIDA: enquanto for true, a raiz (/) do SíndicoLab abre direto no portal (/portal/).
 * A home em React (HomeEntry e IntroLoader) continua no código e pode ser vista em /?home=antiga.
 * Para reativar: ponha false aqui E apague o trecho "HOME ADORMECIDA" do script no <head> do index.html,
 * além de devolver a URL "/" ao public/sitemap.xml.
 */
export const HOME_ADORMECIDA: boolean = true;

/** Parâmetros que a raiz ainda trata sozinha (login e escolha de empresa). Mesma lista do index.html. */
const NA_BUSCA = /[?&](home=antiga|tenant|code|token_hash|access_token|refresh_token|type|error|error_code)(=|&|$)/;
const NO_HASH = /[#&](access_token|refresh_token|type|error|error_code)=/;

/** A raiz, neste endereço, deve ir para o portal? Clientes white-label seguem para a Academy deles. */
export function raizVaiParaPortal(loc: Location) {
  return HOME_ADORMECIDA && isPlatformHost(loc.hostname) && !NA_BUSCA.test(loc.search) && !NO_HASH.test(loc.hash);
}
