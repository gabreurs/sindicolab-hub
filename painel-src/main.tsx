// Painel do SíndicoLab: o mesmo painel da UC (menu no topo, telas por tarefa, responsivo), com as áreas que só o
// SíndicoLab tem (site, Academy e clientes). Este é o único painel: o /admin antigo redireciona para cá.
// Compilado por scripts/build-painel.mjs em public/_portal/assets/painel.js.
import { createRoot } from 'react-dom/client';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { api } from './api';
import { Toasts } from './ui';
import { Entrar, Primeiro, Convite } from './telas/Entrar';
import { Editor } from './telas/Editor';
import { Editorias } from './telas/Editorias';
import { Clientes, Cursos, Eventos, Liberacoes, Materiais, Metricas, Pessoas as Membros } from './telas/Plataforma';
import { Banners, CampanhaPg, Inicio, Lugares, Materias, NovaPg, ParceirosPg, Pessoas, RelatoriosPg } from './uc/Telas';
import { enviar, P } from './uc/enviar';
import { BASE, ir, type Eu } from './nav';

function rota() { return location.pathname.replace(BASE, '') || '/'; }

type Area = 'artigos' | 'banners' | 'admin' | '';
const ITENS: [string, string, RegExp, Area][] = [
  ['/', 'Início', /^\/$/, ''],
  ['/materias', 'Matérias', /^\/(materias|editorias)/, 'artigos'],
  ['/banners', 'Banners', /^\/banners/, 'banners'],
  ['/relatorios', 'Relatórios', /^\/relatorios/, 'banners'],
  ['/site/eventos', 'Site', /^\/site/, 'admin'],
  ['/academy/cursos', 'Academy', /^\/academy/, 'admin'],
  ['/clientes/organizacoes', 'Clientes', /^\/clientes/, 'admin'],
  ['/pessoas', 'Pessoas', /^\/(pessoas|equipe)/, 'admin'],
];
const pode = (eu: Eu, a: Area) => !a || eu.papel === 'admin' || (a === 'artigos' && ['editor', 'redacao'].includes(eu.papel)) || (a === 'banners' && ['editor', 'midia'].includes(eu.papel));

/** Abas de uma área (site, Academy, clientes), no mesmo estilo das abas de banners da UC. */
const Sub = ({ r, abas }: { r: string; abas: [string, string][] }) => (
  <nav className="pn-fichas" aria-label="Nesta área">{abas.map(([h, n]) => <a key={h} href={P(h)} aria-current={r === h ? 'page' : undefined}>{n}</a>)}</nav>
);
const SITE: [string, string][] = [['/site/eventos', 'Eventos'], ['/site/materiais', 'Materiais para download']];
const ACADEMY: [string, string][] = [['/academy/cursos', 'Cursos e aulas'], ['/academy/liberacoes', 'Quem vê cada curso']];
const CLIENTES: [string, string][] = [['/clientes/organizacoes', 'Organizações, domínios e marca'], ['/clientes/membros', 'Membros e convites'], ['/clientes/metricas', 'Métricas do site']];

function Menu({ eu, r }: { eu: Eu; r: string }) {
  return (
    <header className="pn-menu">
      <a href={P()} aria-label="Início do painel"><img className="pn-menu__logo" src="/_portal/marcas/logo-sindicolab-cor.svg" alt="SíndicoLab" width="150" height="25" /></a>
      <nav aria-label="Painel">
        {ITENS.filter(([, , , a]) => pode(eu, a)).map(([h, n, x]) => <a key={h} href={P(h === '/' ? '' : h)} aria-current={x.test(r) ? 'page' : undefined}>{n}</a>)}
      </nav>
      <p className="pn-menu__eu">
        <a href="/portal/" target="_blank" rel="noopener">Ver o portal</a>
        <span>{eu.nome}</span>
        <button type="button" onClick={() => enviar('sair')}>Sair</button>
      </p>
    </header>
  );
}

function App() {
  const [eu, setEu] = useState<Eu | null | undefined>(undefined);
  const [primeiro, setPrimeiro] = useState(false);
  const [r, setR] = useState(rota());

  const carregar = useCallback(() => api('eu').then((j) => { setEu(j.eu); setPrimeiro(j.primeiro); }).catch(() => setEu(null)), []);
  useEffect(() => { carregar(); }, [carregar]);
  useEffect(() => {
    const f = () => setR(rota());
    const saiu = () => setEu(null);
    addEventListener('popstate', f);
    addEventListener('painel:saiu', saiu);
    return () => { removeEventListener('popstate', f); removeEventListener('painel:saiu', saiu); };
  }, []);

  const conv = r.match(/^\/convite\/([\w-]+)$/);
  if (conv) return <Convite token={conv[1]} pronto={() => { ir('/'); carregar(); }} />;
  if (eu === undefined) return <div className="carregando">Carregando o painel…</div>;
  if (!eu) return primeiro ? <Primeiro pronto={carregar} /> : <Entrar pronto={carregar} />;

  const ed = r.match(/^\/materias\/(nova|\d+)$/), camp = r.match(/^\/banners\/(\d+)$/);
  let tela: ReactNode;
  if (ed) tela = <Editor id={ed[1] === 'nova' ? 0 : +ed[1]} eu={eu} />;
  else if (r === '/materias') tela = <Materias />;
  else if (r === '/editorias') tela = <><div className="pn-cab"><a className="pn-volta" href={P('/materias')}>Matérias</a></div><Editorias /></>;
  else if (r === '/banners') tela = <Banners />;
  else if (r === '/banners/lugares') tela = <Lugares />;
  else if (r === '/banners/parceiros') tela = <ParceirosPg />;
  else if (r === '/banners/nova') tela = <NovaPg />;
  else if (camp) tela = <CampanhaPg id={+camp[1]} />;
  else if (r === '/relatorios') tela = <RelatoriosPg />;
  else if (r === '/pessoas' || r === '/equipe') tela = <Pessoas eu={eu} />;
  else if (r === '/site/eventos') tela = <><Sub r={r} abas={SITE} /><Eventos /></>;
  else if (r === '/site/materiais') tela = <><Sub r={r} abas={SITE} /><Materiais /></>;
  else if (r === '/academy/cursos') tela = <><Sub r={r} abas={ACADEMY} /><Cursos /></>;
  else if (r === '/academy/liberacoes') tela = <><Sub r={r} abas={ACADEMY} /><Liberacoes /></>;
  else if (r === '/clientes/organizacoes') tela = <><Sub r={r} abas={CLIENTES} /><Clientes /></>;
  else if (r === '/clientes/membros') tela = <><Sub r={r} abas={CLIENTES} /><Membros /></>;
  else if (r === '/clientes/metricas' || r === '/sistema/metricas') tela = <><Sub r="/clientes/metricas" abas={CLIENTES} /><Metricas /></>;
  else tela = <Inicio eu={eu} />;

  return (
    <div className="pn">
      <Menu eu={eu} r={r} />
      <div className="pn-corpo">{tela}</div>
      <Toasts />
    </div>
  );
}

createRoot(document.getElementById('painel')!).render(<App />);
