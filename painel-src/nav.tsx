// Navegação interna do painel (sem recarregar a página).
export type Eu = { id: number; nome: string; email: string; papel: string };
export const BASE = '/portal/painel';

export const ir = (caminho: string) => {
  history.pushState(null, '', BASE + caminho);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo(0, 0);
};

export const Link = ({ para, children, ...r }: any) => (
  <a href={BASE + para} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.button) return; e.preventDefault(); ir(para); }} {...r}>{children}</a>
);

export const parametro = (k: string) => new URLSearchParams(location.search).get(k) || '';
