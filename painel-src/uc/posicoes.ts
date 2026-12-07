// Lugares de banner do Portal SíndicoLab e as medidas aceitas (espelho de app/anuncios.php). Mesmo modelo do painel da UC.
export type Formato = 'super' | 'faixa' | 'retangulo';

export const FORMATOS: Record<Formato, { nome: string; w: number; h: number }> = {
  super: { nome: 'Banner largo', w: 1200, h: 150 },
  faixa: { nome: 'Faixa do texto', w: 1200, h: 200 },
  retangulo: { nome: 'Banner lateral', w: 300, h: 250 },
};

const G = { todas: 'Todas as páginas', home: 'Página inicial', mat: 'Matérias', lis: 'Editorias, autores e busca' } as const;
const MAT = '/portal/noticia/portaria-remota-o-que-avaliar';

/** nome: como aparece em relatório; curto: dentro do grupo; pagina: exemplo para abrir no site. */
export const POSICOES = {
  topo: { nome: 'Topo de todas as páginas', curto: 'Topo', formato: 'super', grupo: G.todas, temas: false, pagina: '/portal/' },
  'home-lateral': { nome: 'Página inicial, ao lado das últimas', curto: 'Ao lado das últimas', formato: 'retangulo', grupo: G.home, temas: false, pagina: '/portal/' },
  'home-meio': { nome: 'Página inicial, depois das últimas', curto: 'Depois das últimas', formato: 'super', grupo: G.home, temas: false, pagina: '/portal/' },
  'home-fim': { nome: 'Página inicial, antes do rodapé', curto: 'Fim da página', formato: 'super', grupo: G.home, temas: false, pagina: '/portal/' },
  'materia-meio': { nome: 'Matérias, no meio do texto', curto: 'No meio do texto', formato: 'faixa', grupo: G.mat, temas: true, pagina: MAT },
  'materia-lateral': { nome: 'Matérias, ao lado do texto', curto: 'Ao lado do texto', formato: 'retangulo', grupo: G.mat, temas: true, pagina: MAT },
  'lista-lateral': { nome: 'Editorias, autores e busca, lateral', curto: 'Lateral das listas', formato: 'retangulo', grupo: G.lis, temas: true, pagina: '/portal/categoria/noticias' },
} as const satisfies Record<string, { nome: string; curto: string; formato: Formato; grupo: string; temas: boolean; pagina: string }>;

export type Posicao = keyof typeof POSICOES;
export const LISTA_POSICOES = Object.keys(POSICOES) as Posicao[];
export const ehPosicao = (p: unknown): p is Posicao => typeof p === 'string' && Object.hasOwn(POSICOES, p);

const dif = (w: number, h: number, f: Formato) => Math.abs(w / h / (FORMATOS[f].w / FORMATOS[f].h) - 1);
/** A arte serve no lugar quando a proporção fica a até 9% da proporção do formato. */
export const cabe = (w: number, h: number, p: Posicao) => dif(w, h, POSICOES[p].formato) <= 0.09;
export const posicoesDaArte = (w: number, h: number) => LISTA_POSICOES.filter((p) => cabe(w, h, p));
export const formatoDaArte = (w: number, h: number): Formato | null => {
  const l = (Object.keys(FORMATOS) as Formato[]).sort((a, b) => dif(w, h, a) - dif(w, h, b));
  return dif(w, h, l[0]) <= 0.09 ? l[0] : null;
};
