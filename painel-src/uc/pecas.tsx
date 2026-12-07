// Peças do painel da UC: selo de situação, números, gráfico de barras, mapa do lugar, abas e filtros de período.
import { useState, type ReactNode } from 'react';
import { desenho } from './mapa';
import type { Posicao } from './posicoes';
import { num, pct, taxa, type Estado, type Soma } from './campanhas';
import { enviar, P } from './enviar';

const SELO: Record<Estado, string> = { 'no ar': 'No ar', agendada: 'Agendada', encerrada: 'Terminou', pausada: 'Fora do ar', 'sem arte': 'Falta o banner' };
export const Selo = ({ e }: { e: Estado }) => <span className={`pn-selo pn-selo--${e.replace(' ', '-')}`}>{SELO[e]}</span>;

/** Os três números, cada um dizendo o que é. */
export function Numeros({ s, oque = 'um banner' }: { s: Soma; oque?: string }) {
  const itens: [string, string, string][] = [
    ['Exibições', num(s.exib), `vezes em que ${oque} apareceu na tela de alguém`],
    ['Cliques', num(s.cliq), 'vezes em que alguém clicou'],
    ['Taxa de clique', pct(taxa(s)), 'cliques a cada 100 exibições'],
  ];
  return (
    <dl className="pn-nums">
      {itens.map(([a, b, c]) => (
        <div key={a}><dt>{a}</dt><dd>{b}</dd><dd className="pn-nums__o">{c}</dd></div>
      ))}
    </dl>
  );
}
export const SemNumeros = () => <p className="pn-vazio">Ainda não há números neste período. Eles aparecem aqui conforme as pessoas visitam o portal.</p>;

export function Tabela({ titulo, col, linhas }: { titulo: string; col: string; linhas: ({ k: string | number; nome: ReactNode } & Soma)[] }) {
  if (!linhas.length) return null;
  return (
    <section>
      <h3>{titulo}</h3>
      <div className="pn-tab">
        <table>
          <thead><tr><th scope="col">{col}</th><th scope="col">Exibições</th><th scope="col">Cliques</th><th scope="col">Taxa</th></tr></thead>
          <tbody>{linhas.map((l) => <tr key={l.k}><th scope="row">{l.nome}</th><td>{num(l.exib)}</td><td>{num(l.cliq)}</td><td>{pct(taxa(l))}</td></tr>)}</tbody>
        </table>
      </div>
    </section>
  );
}

type Ponto = { r: string; longo: string; v: number };
const N = new Intl.NumberFormat('pt-BR');
/** Barras de uma série só: o título diz o que é; dica ao passar o mouse e no foco. */
export function Barras({ titulo, pontos, unidade }: { titulo: string; pontos: Ponto[]; unidade: [string, string] }) {
  const [k, setK] = useState<number | null>(null);
  const max = Math.max(...pontos.map((p) => p.v), 0);
  const passo = 100 / Math.max(1, pontos.length);
  const salto = Math.ceil(pontos.length / 7) || 1;
  return (
    <figure className="pn-g">
      <figcaption>{titulo}</figcaption>
      {max === 0 ? <p className="pn-vazio">Sem números neste período.</p> : (
        <div className="pn-g__area" onMouseLeave={() => setK(null)}>
          <span className="pn-g__max">{N.format(max)}</span>
          <div className="pn-g__barras">
            {pontos.map((p, i) => (
              <button type="button" key={i} aria-label={`${p.longo}: ${N.format(p.v)} ${p.v === 1 ? unidade[0] : unidade[1]}`} onMouseEnter={() => setK(i)} onFocus={() => setK(i)} onBlur={() => setK(null)}>
                <i style={{ height: `${(p.v / max) * 100}%` }} />
              </button>
            ))}
          </div>
          <div className="pn-g__eixo" aria-hidden>{pontos.map((p, i) => i % salto === 0 && <span key={i} style={{ left: `${(i + 0.5) * passo}%` }}>{p.r}</span>)}</div>
          {k !== null && (
            <p className="pn-g__dica" style={{ left: `clamp(70px, ${(k + 0.5) * passo}%, calc(100% - 70px))` }}>
              <b>{N.format(pontos[k].v)}</b> {pontos[k].v === 1 ? unidade[0] : unidade[1]}<span>{pontos[k].longo}</span>
            </p>
          )}
        </div>
      )}
    </figure>
  );
}

/** Desenho da página com o lugar do banner pintado. */
export function Mapa({ pos }: { pos: Posicao }) {
  const { de, blocos, outras, alvo, cab } = desenho(pos);
  return (
    <svg className="pn-mapa" viewBox={`0 ${de} 100 100`} aria-hidden>
      <rect x="0" y={de} width="100" height="100" fill="#fff" />
      {cab.map(([a, b, c, d], k) => <rect key={k} x={a} y={b} width={c} height={d} rx="1" fill={k ? '#e9edf6' : '#d6deef'} />)}
      {blocos.map(([a, b, c, d], k) => <rect key={k} x={a} y={b} width={c} height={d} rx="1.2" fill="#e9edf6" />)}
      {outras.map(([a, b, c, d], k) => <rect key={k} x={a} y={b} width={c} height={d} rx="1.2" fill="#d6deef" />)}
      <rect x={alvo[0]} y={alvo[1]} width={alvo[2]} height={alvo[3]} rx="1.6" fill="#406dff" />
    </svg>
  );
}

export const Abas = ({ atual }: { atual: 'anunciante' | 'lugar' | 'parceiros' }) => (
  <nav className="pn-fichas" aria-label="Ver banners">
    <a href={P('/banners')} aria-current={atual === 'anunciante' ? 'page' : undefined}>Por anunciante</a>
    <a href={P('/banners/lugares')} aria-current={atual === 'lugar' ? 'page' : undefined}>Por lugar do portal</a>
    <a href={P('/banners/parceiros')} aria-current={atual === 'parceiros' ? 'page' : undefined}>Parceiros</a>
  </nav>
);
export const NovoBotao = () => <a className="pn-b pn-b--ok" href={P('/banners/nova')}>Colocar um banner</a>;

/** Liga e desliga a campanha inteira. */
export function Situacao({ id, ativa }: { id: number; ativa: boolean }) {
  const [erro, setErro] = useState('');
  const mudar = async () => {
    if (ativa && !confirm('Tirar do portal todos os banners desta campanha? Você pode colocar de volta quando quiser.')) return;
    try {
      await enviar(`campanhas/${id}/situacao`, { situacao: ativa ? 'pausada' : 'ativa' });
      location.href = P(`/banners/${id}?ok=${ativa ? 'retirado' : 'voltou'}`);
    } catch (x) { setErro((x as Error).message); }
  };
  return (
    <>
      <button type="button" className={ativa ? 'pn-b' : 'pn-b pn-b--ok'} onClick={mudar}>{ativa ? 'Tirar do ar' : 'Colocar no ar de novo'}</button>
      {erro && <p className="pn-erro" role="alert">{erro}</p>}
    </>
  );
}

type F = { anunciante: string; campanha: string; apoiador?: string; de: string; ate: string };
const menos = (d: string, n: number) => new Date(Date.parse(d + 'T12:00:00Z') - n * 864e5).toISOString().slice(0, 10);
/** Escolha do período e, se houver mais de uma, da campanha. Muda a página na hora. */
export function Filtros({ campanhas, inicial, hoje }: { campanhas: { id: number; nome: string }[]; inicial: F; hoje: string }) {
  const ini = hoje.slice(0, 8) + '01', fimAnt = menos(ini, 1);
  const op: [string, string, string][] = [
    ['Últimos 7 dias', menos(hoje, 6), hoje], ['Últimos 30 dias', menos(hoje, 29), hoje], ['Este mês', ini, hoje], ['Mês passado', fimAnt.slice(0, 8) + '01', fimAnt],
  ];
  const k = op.findIndex(([, a, b]) => a === inicial.de && b === inicial.ate);
  const [datas, setDatas] = useState(k < 0);
  const ir = (m: Partial<F>) => {
    const f = { ...inicial, ...m };
    if (f.de <= f.ate) location.assign(P('/relatorios?') + new URLSearchParams(Object.entries(f).filter(([, v]) => v) as [string, string][]).toString());
  };
  return (
    <div className="pn-filtros">
      <div className="pn-fichas" role="group" aria-label="Período">
        {op.map(([n, de, ate], i) => <button type="button" key={n} aria-pressed={i === k && !datas} onClick={() => ir({ de, ate })}>{n}</button>)}
        <button type="button" aria-pressed={datas} onClick={() => setDatas(true)}>Escolher datas</button>
      </div>
      {datas && (
        <div className="pn-filtros__d">
          <label className="pn-c"><span>De</span><input type="date" value={inicial.de} max={inicial.ate} onChange={(e) => e.target.value && ir({ de: e.target.value })} /></label>
          <label className="pn-c"><span>Até</span><input type="date" value={inicial.ate} min={inicial.de} max={hoje} onChange={(e) => e.target.value && ir({ ate: e.target.value })} /></label>
        </div>
      )}
      {campanhas.length > 1 && (
        <label className="pn-c pn-filtros__c"><span>Campanha</span>
          <select value={inicial.campanha} onChange={(e) => ir({ campanha: e.target.value })}>
            <option value="">Todas as campanhas</option>
            {campanhas.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </label>
      )}
    </div>
  );
}

/** Carregando e erro, no mesmo estilo. */
export const Carregando = () => <p className="pn-fraco">Carregando…</p>;
export const Falhou = ({ t }: { t: string }) => <p className="pn-erro" role="alert">{t}</p>;
