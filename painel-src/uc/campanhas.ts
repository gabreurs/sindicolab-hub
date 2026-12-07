// Regras de campanha do painel da UC (estado, datas em frase, conflitos e ocupação), calculadas no navegador.
import { POSICOES, type Posicao } from './posicoes';

export type Peca = { id: number; campanha_id: number; nome: string; tipo: 'imagem' | 'composta' | 'adsense'; arte: any; link: string | null; w: number; h: number; posicoes: Posicao[]; temas: string[]; situacao: 'ativa' | 'pausada' };
export type Estado = 'no ar' | 'agendada' | 'encerrada' | 'pausada' | 'sem arte';
export type Campanha = { id: number; anunciante_id: number; anunciante: string; nome: string; inicio: string; fim: string | null; exclusiva: number; preferencial: number; situacao: string; por: string | null; pecas: Peca[]; estado: Estado; exib?: number; cliq?: number };

export function estado(c: { inicio: string; fim: string | null; situacao: string; pecas: Peca[] }, dia: string): Estado {
  if (c.situacao !== 'ativa') return 'pausada';
  if (c.fim && c.fim < dia) return 'encerrada';
  if (c.inicio > dia) return 'agendada';
  return c.pecas.some((p) => p.situacao === 'ativa' && p.posicoes.length) ? 'no ar' : 'sem arte';
}
const br = (d: string) => d.split('-').reverse().join('/');
/** Datas em frase. As campanhas que vieram do portal antigo não têm data de entrada conhecida. */
export function quando(c: Campanha, hoje: string) {
  if (c.fim && c.fim < hoje) return `Saiu do ar em ${br(c.fim)}`;
  const sai = c.fim ? `sai em ${br(c.fim)}` : 'sem data para sair';
  if (c.inicio > hoje) return `Entra em ${br(c.inicio)}, ${sai}`;
  return c.por === 'carga inicial' ? sai[0].toUpperCase() + sai.slice(1) : `Desde ${br(c.inicio)}, ${sai}`;
}
const cruza = (a: Campanha, b: Campanha) => a.inicio <= (b.fim || '9999-12-31') && b.inicio <= (a.fim || '9999-12-31');
const pegaEm = (c: Campanha, p: Posicao) => c.pecas.filter((x) => x.situacao === 'ativa' && x.posicoes.includes(p));
/** Exclusividade que tira outra campanha do ar, ou duas exclusivas no mesmo lugar. */
export function conflitos(c: Campanha, todas: Campanha[]) {
  const l: string[] = [];
  if (c.situacao !== 'ativa' || c.estado === 'encerrada') return l;
  for (const o of todas) {
    if (o.id === c.id || o.situacao !== 'ativa' || o.estado === 'encerrada' || !cruza(c, o)) continue;
    const pos = (Object.keys(POSICOES) as Posicao[]).filter((p) => {
      const a = pegaEm(c, p), b = pegaEm(o, p);
      return a.length && b.length && (a.some((x) => !x.temas.length) || b.some((x) => !x.temas.length) || a.some((x) => b.some((y) => x.temas.some((t) => y.temas.includes(t)))));
    });
    if (!pos.length) continue;
    const onde = pos.map((p) => POSICOES[p].nome).join('; ');
    const quem = `${o.anunciante} (${o.nome})`;
    if (c.exclusiva && o.exclusiva) l.push(`${quem} também está como único em: ${onde}. Os dois vão se revezar.`);
    else if (c.exclusiva) l.push(`${quem} não aparece enquanto esta campanha estiver sozinha em: ${onde}.`);
    else if (o.exclusiva) l.push(`${quem} está como único em: ${onde}. Esta campanha não aparece aí enquanto isso.`);
  }
  return l;
}
/** Quem está em cada lugar hoje e com que frequência aparece. */
export function ocupacao(todas: Campanha[]) {
  const noAr = todas.filter((c) => c.estado === 'no ar');
  return (Object.keys(POSICOES) as Posicao[]).map((p) => {
    const l = noAr.map((c) => ({ c, pecas: pegaEm(c, p) })).filter((x) => x.pecas.length);
    const geral = l.filter((x) => x.pecas.some((y) => !y.temas.length));
    const ex = geral.filter((x) => x.c.exclusiva);
    const base = ex.length ? ex : geral;
    const soma = base.reduce((s, x) => s + (x.c.preferencial ? 4 : 1), 0);
    return {
      pos: p,
      itens: l.map((x) => ({ campanha: x.c, peca: x.pecas[0], temas: [...new Set(x.pecas.flatMap((y) => y.temas))], parte: base.includes(x) ? (x.c.preferencial ? 4 : 1) / soma : null })),
    };
  });
}
export type Quem = Partial<Record<Posicao, { id: number; nome: string }[]>>;
/** Nome de quem está em cada lugar hoje. */
export const quemEsta = (todas: Campanha[]) => Object.fromEntries(ocupacao(todas).map((o) => [o.pos, o.itens.map((i) => ({ id: i.campanha.id, nome: i.campanha.anunciante }))])) as Quem;

/* números */
export type Soma = { exib: number; cliq: number };
const N = new Intl.NumberFormat('pt-BR'), P = new Intl.NumberFormat('pt-BR', { style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const num = (n: number) => N.format(n);
export const taxa = (s: Soma) => (s.exib ? s.cliq / s.exib : null);
export const pct = (t: number | null) => (t === null ? '—' : P.format(t));
export const dataBR = (d: string) => (d ? d.slice(0, 10).split('-').reverse().join('/') : '');
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const mesBR = (m: string) => `${MESES[+m.slice(5, 7) - 1]} de ${m.slice(0, 4)}`;
export const somaDias = (d: string, n: number) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
