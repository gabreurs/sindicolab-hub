// Início do painel: números da semana e atalhos.
import { useEffect, useState } from 'react';
import { api, dataBr, num, pct } from '../api';
import { Aviso, Botao, Icone } from '../ui';
import { ir, Link, type Eu } from '../nav';

const DIA = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit' }).replace('.', '');

export function Inicio({ eu }: { eu: Eu }) {
  const [r, setR] = useState<any>(null);
  const [erro, setErro] = useState('');
  useEffect(() => { api('resumo').then(setR).catch((e) => setErro(e.message)); }, []);
  const dias = r ? Object.entries(r.dias as Record<string, any>) : [];
  const tot = (k: string) => dias.reduce((s, [, v]) => s + v[k], 0);
  const max = Math.max(1, ...dias.map(([, v]) => v.exib));
  const redacao = ['admin', 'editor', 'redacao'].includes(eu.papel);
  return (
    <div className="pg">
      <header className="pg__h"><div><h1>Olá, {eu.nome.split(' ')[0]}</h1><p>O que aconteceu no portal nos últimos 7 dias.</p></div>
        {redacao && <Botao tipo="amb" icone="mais" onClick={() => ir('/materias/nova')}>Nova matéria</Botao>}</header>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      {r && <>
        <div className="kpis">
          <div className="kpi"><span>Leituras de matéria</span><b>{num(tot('leit'))}</b><small>7 dias</small></div>
          <div className="kpi"><span>Exibições de banner</span><b>{num(tot('exib'))}</b><small>7 dias</small></div>
          <div className="kpi"><span>Cliques em banner</span><b>{num(tot('cliq'))}</b><small>taxa {pct(tot('cliq'), tot('exib'))}</small></div>
          <div className="kpi"><span>Matérias no ar</span><b>{num(r.publicadas)}</b><small>{r.agendadas ? `${r.agendadas} agendada(s) · ` : ''}{r.rascunhos} rascunho(s)</small></div>
        </div>
        {r.exemplos > 0 && redacao && <Aviso tipo="atencao"><b>{r.exemplos} matérias no ar vieram do conteúdo de exemplo do Lovable</b> (datas em série, autores como "Dr. Paulo S."). Veja e decida quais ficam: <Link para="/materias?filtro=exemplos">abrir a lista</Link>.</Aviso>}
        <div className="duas">
          <section className="caixa">
            <h2>Exibições de banner por dia</h2>
            <div className="barras" role="img" aria-label="Exibições por dia">
              {dias.map(([d, v]) => <div key={d} className="barras__c"><span className="barras__v">{num(v.exib)}</span><i style={{ height: `${(v.exib / max) * 100}%` }} /><small>{DIA(d)}</small></div>)}
            </div>
            <p className="nota">A contagem começou quando o portal novo entrou no ar. Quem está logado no painel não conta.</p>
          </section>
          <section className="caixa">
            <h2>Mais lidas da semana</h2>
            {r.mais_lidas.length ? <ol className="lista-n">{r.mais_lidas.map((m: any) => <li key={m.id}><a href={`/portal/noticia/${m.slug}`} target="_blank" rel="noopener">{m.titulo}</a><b>{num(m.n)}</b></li>)}</ol>
              : <p className="nota">Ainda não há leituras suficientes.</p>}
          </section>
        </div>
        {redacao && <section className="caixa">
          <h2>Mexidas por último</h2>
          <ul className="lista-s">{r.recentes.map((a: any) => <li key={a.id}><Link para={`/materias/${a.id}`}>{a.titulo}</Link><span className={`est est--${a.estado}`}>{a.estado}</span><small>{dataBr(a.atualizado_em || a.publicado_em, true)}</small></li>)}</ul>
        </section>}
        <p className="nota"><Icone n="banners" /> {r.banners} peça(s) de banner no ar agora.</p>
      </>}
    </div>
  );
}
