// Painel do Portal SíndicoLab: entrada, navegação e telas. Compilado por scripts/build-painel.mjs em public/_portal/assets/painel.js.
import { createRoot } from 'react-dom/client';
import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import { Icone, Toasts } from './ui';
import { Entrar, Primeiro, Convite } from './telas/Entrar';
import { Inicio } from './telas/Inicio';
import { Materias } from './telas/Materias';
import { Editor } from './telas/Editor';
import { Banners } from './telas/Banners';
import { Editorias } from './telas/Editorias';
import { Equipe } from './telas/Equipe';
import { Relatorios } from './telas/Relatorios';
import { Clientes, Cursos, Eventos, Liberacoes, Materiais, Metricas, Pessoas } from './telas/Plataforma';
import { BASE, ir, Link, type Eu } from './nav';

function rota() { return location.pathname.replace(BASE, '') || '/'; }

// Menu em grupos. Este é o único painel do SíndicoLab: o /admin antigo redireciona para cá, e o que ele guardava no
// Supabase (site, Academy e clientes) vive aqui, em registros do SQLite (importados do backup de 27/11).
type Item = { p: string; n: string; i: string; papeis: string[] };
const TODOS = ['admin', 'editor', 'redacao', 'midia'];
const MENU: { g: string; itens: Item[] }[] = [
  { g: '', itens: [{ p: '/', n: 'Início', i: 'inicio', papeis: TODOS }] },
  { g: 'Portal', itens: [
    { p: '/materias', n: 'Matérias', i: 'materias', papeis: ['admin', 'editor', 'redacao'] },
    { p: '/editorias', n: 'Editorias e autores', i: 'editorias', papeis: ['admin', 'editor'] },
  ] },
  { g: 'Mídia', itens: [
    { p: '/banners', n: 'Banners e AdSense', i: 'banners', papeis: ['admin', 'editor', 'midia'] },
    { p: '/relatorios', n: 'Relatórios', i: 'grafico', papeis: ['admin', 'editor', 'midia'] },
  ] },
  { g: 'Site', itens: [
    { p: '/site/eventos', n: 'Eventos', i: 'agenda', papeis: ['admin'] },
    { p: '/site/materiais', n: 'Materiais', i: 'baixar', papeis: ['admin'] },
  ] },
  { g: 'Academy', itens: [
    { p: '/academy/cursos', n: 'Cursos e aulas', i: 'curso', papeis: ['admin'] },
    { p: '/academy/liberacoes', n: 'Quem vê cada curso', i: 'olho', papeis: ['admin'] },
  ] },
  { g: 'Clientes', itens: [
    { p: '/clientes/organizacoes', n: 'Organizações e marca', i: 'predio', papeis: ['admin'] },
    { p: '/clientes/membros', n: 'Membros e convites', i: 'equipe', papeis: ['admin'] },
  ] },
  { g: 'Sistema', itens: [
    { p: '/equipe', n: 'Equipe do painel', i: 'chave', papeis: ['admin'] },
    { p: '/sistema/metricas', n: 'Métricas do site', i: 'grafico', papeis: ['admin'] },
  ] },
];

function App() {
  const [eu, setEu] = useState<Eu | null | undefined>(undefined);
  const [primeiro, setPrimeiro] = useState(false);
  const [r, setR] = useState(rota());
  const [menu, setMenu] = useState(false);

  const carregar = useCallback(() => api('eu').then((j) => { setEu(j.eu); setPrimeiro(j.primeiro); }).catch(() => setEu(null)), []);
  useEffect(() => { carregar(); }, [carregar]);
  useEffect(() => {
    const f = () => { setR(rota()); setMenu(false); };
    const saiu = () => setEu(null);
    addEventListener('popstate', f);
    addEventListener('painel:saiu', saiu);
    return () => { removeEventListener('popstate', f); removeEventListener('painel:saiu', saiu); };
  }, []);

  const conv = r.match(/^\/convite\/([\w-]+)$/);
  if (conv) return <Convite token={conv[1]} pronto={() => { ir('/'); carregar(); }} />;
  if (eu === undefined) return <div className="carregando">Carregando o painel…</div>;
  if (!eu) return primeiro ? <Primeiro pronto={carregar} /> : <Entrar pronto={carregar} />;

  const grupos = MENU.map((g) => ({ ...g, itens: g.itens.filter((m) => m.papeis.includes(eu.papel)) })).filter((g) => g.itens.length);
  const ed = r.match(/^\/materias\/(nova|\d+)$/);
  let tela;
  if (ed) tela = <Editor id={ed[1] === 'nova' ? 0 : +ed[1]} eu={eu} />;
  else if (r === '/materias') tela = <Materias />;
  else if (r === '/banners' || r.startsWith('/banners/')) tela = <Banners eu={eu} rota={r} />;
  else if (r === '/relatorios' || r.startsWith('/relatorios/')) tela = <Relatorios rota={r} />;
  else if (r === '/editorias') tela = <Editorias />;
  else if (r === '/equipe') tela = <Equipe eu={eu} />;
  else if (r === '/site/eventos') tela = <Eventos />;
  else if (r === '/site/materiais') tela = <Materiais />;
  else if (r === '/academy/cursos') tela = <Cursos />;
  else if (r === '/academy/liberacoes') tela = <Liberacoes />;
  else if (r === '/clientes/organizacoes') tela = <Clientes />;
  else if (r === '/clientes/membros') tela = <Pessoas />;
  else if (r === '/sistema/metricas') tela = <Metricas />;
  else tela = <Inicio eu={eu} />;

  const sair = async () => { await api('sair').catch(() => {}); setEu(null); };
  const ativo = (p: string) => (p === '/' ? r === '/' : r.startsWith(p));
  return (
    <div className={`casca${menu ? ' casca--menu' : ''}`}>
      <aside className="lado">
        <div className="lado__topo">
          <Link para="/" className="lado__logo"><img src="/_portal/marcas/logo-sindicolab-cor-branco.svg" alt="SíndicoLab" width="130" height="21" /><span>Painel</span></Link>
          <button type="button" className="ib lado__x" onClick={() => setMenu(false)} aria-label="Fechar menu"><Icone n="x" /></button>
        </div>
        <nav className="lado__nav">
          {grupos.map((g) => <div key={g.g || 'inicio'} className="lado__g">{g.g && <small>{g.g}</small>}
            {g.itens.map((m) => <Link key={m.p} para={m.p} className={ativo(m.p) ? 'on' : ''} aria-current={ativo(m.p) ? 'page' : undefined}><Icone n={m.i} />{m.n}</Link>)}
          </div>)}
        </nav>
        <a className="lado__site" href="/portal/" target="_blank" rel="noopener"><Icone n="olho" />Ver o portal</a>
        <div className="lado__eu"><span className="av">{eu.nome.slice(0, 1).toUpperCase()}</span><div><b>{eu.nome}</b><small>{eu.email}</small></div>
          <button type="button" className="ib" onClick={sair} title="Sair" aria-label="Sair"><Icone n="sair" /></button></div>
      </aside>
      <div className="fundo-menu" onClick={() => setMenu(false)} />
      <main className="miolo">
        <div className="topo-m"><button type="button" className="ib" onClick={() => setMenu(true)} aria-label="Abrir menu"><Icone n="menu" t={22} /></button><b>Painel SíndicoLab</b></div>
        {tela}
      </main>
      <Toasts />
    </div>
  );
}

createRoot(document.getElementById('painel')!).render(<App />);
