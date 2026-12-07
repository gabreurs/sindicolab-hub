import type { Posicao } from './posicoes';

/* Desenho simplificado de cada página do portal, para mostrar onde o banner fica. */
export type R = [x: number, y: number, w: number, h: number];
type Pagina = { h: number; blocos: R[]; vagas: Partial<Record<Posicao, R>> };

const TOPO: R = [6, 10, 88, 11];
const LADO: R = [68, 34, 26, 22];
const linhas = (x: number, y: number, w: number, n: number): R[] => Array.from({ length: n }, (_, k) => [x, y + k * 5, k === n - 1 ? w * 0.6 : w, 2.4] as R);

const PAGINAS: Pagina[] = [
  {
    h: 196,
    blocos: [[6, 26, 58, 22], [68, 26, 26, 22], [6, 56, 27, 32], [37, 56, 27, 32], [6, 108, 27, 22], [37, 108, 27, 22], [68, 108, 26, 22], [6, 134, 88, 10], [6, 148, 88, 16], [6, 168, 88, 6]],
    vagas: { topo: TOPO, 'home-lateral': [68, 56, 26, 20], 'home-meio': [6, 93, 88, 11], 'home-fim': [6, 178, 88, 11] },
  },
  { h: 100, blocos: [[6, 25, 60, 5], [6, 34, 58, 20], ...linhas(6, 58, 58, 2), ...linhas(6, 82, 58, 3)], vagas: { 'materia-meio': [6, 69, 58, 9], 'materia-lateral': LADO } },
  { h: 100, blocos: [[6, 25, 40, 5], [6, 34, 58, 18], [6, 56, 58, 9], [6, 68, 58, 9], [6, 80, 58, 9]], vagas: { 'lista-lateral': LADO } },
];

/** Trecho de 100 × 100 em volta do lugar: blocos cinza, outras vagas e o lugar do banner. */
export function desenho(pos: Posicao) {
  const p = PAGINAS.find((x) => x.vagas[pos])!, alvo = p.vagas[pos]!, alto = pos === 'topo' ? 100 : p.h;
  const de = Math.max(0, Math.min(alto - 100, alvo[1] + alvo[3] / 2 - 50));
  const outras = Object.entries({ topo: TOPO, ...p.vagas }).filter(([k]) => k !== pos).map(([, r]) => r);
  return { de, blocos: p.blocos, outras, alvo, cab: [[6, 3, 22, 3.4], [58, 3, 36, 3.4]] as R[] };
}
