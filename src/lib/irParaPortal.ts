/**
 * O portal (/portal/...) é servido pelo PHP, fora do React. Quando a navegação interna do React chega a um endereço do
 * portal, a página precisa ser recarregada de verdade para o servidor responder. Sem isso, o React mostrava o portal
 * antigo, que lia do Supabase desligado.
 */
export function irParaPortal(caminho = "/portal/"): never {
  if (typeof window !== "undefined") window.location.replace(caminho);
  throw new Promise(() => {}); // segura a rota até a página trocar
}
