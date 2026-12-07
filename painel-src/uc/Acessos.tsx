// Pessoas com acesso ao painel (painel da UC).
import { useState } from 'react';
import { enviar } from './enviar';

const PAPEL: [string, string, string][] = [
  ['editor', 'Matérias e banners', 'Escrever e publicar matérias, cuidar dos banners e baixar relatórios.'],
  ['redacao', 'Só matérias', 'Escrever e publicar matérias.'],
  ['midia', 'Só banners', 'Cuidar dos banners e baixar relatórios.'],
  ['admin', 'Tudo', 'Matérias, banners, site, Academy, clientes e ainda dar e retirar acesso de outras pessoas.'],
];
type A = { id: number; nome: string; email: string; papel: string; ativo: number; ultimo: string | null; ativado: number };

export function Acessos({ eu, lista }: { eu: number; lista: A[] }) {
  const [link, setLink] = useState<{ url: string; nome: string; email: string } | null>(null);
  const [erro, setErro] = useState('');
  const [copiado, setCopiado] = useState(false);
  const tentar = async (f: () => Promise<void>) => { setErro(''); try { await f(); } catch (x) { setErro((x as Error).message); } };
  const mostrar = (l: unknown, nome: string, email: string) => {
    setCopiado(false);
    const u = String(l);
    setLink({ url: /^https?:/.test(u) ? u : location.origin + u, nome, email });
    scrollTo({ top: 0, behavior: 'smooth' });
  };
  const recado = link ? `${link.nome.split(' ')[0]}, segue seu acesso ao painel do SíndicoLab. É só abrir e criar a senha (vale por 7 dias):\n${link.url}` : '';
  return (
    <>
      {link && (
        <div className="pn-link" role="status">
          <p>Link criado. O painel não envia sozinho: mande para {link.nome} por aqui. A pessoa abre e cria a própria senha. Vale 7 dias e uma vez só.</p>
          <code>{link.url}</code>
          <div className="pn-pe">
            <a className="pn-b" href={`https://wa.me/?text=${encodeURIComponent(recado)}`} target="_blank" rel="noreferrer">Mandar no WhatsApp</a>
            <a className="pn-b" href={`mailto:${link.email}?subject=${encodeURIComponent('Acesso ao painel do SíndicoLab')}&body=${encodeURIComponent(recado)}`}>Mandar por e-mail</a>
            <button type="button" className="pn-b" onClick={() => navigator.clipboard.writeText(link.url).then(() => setCopiado(true))}>{copiado ? 'Copiado' : 'Copiar link'}</button>
          </div>
        </div>
      )}
      {erro && <p className="pn-erro" role="alert">{erro}</p>}
      <section className="pn-caixa">
        <h2>Dar acesso a alguém</h2>
        <form className="pn-form" onSubmit={(e) => {
          e.preventDefault();
          const f = e.currentTarget, d = Object.fromEntries(new FormData(f));
          tentar(async () => { mostrar((await enviar('acessos', d)).link, String(d.nome), String(d.email)); f.reset(); });
        }}>
          <div className="pn-par">
            <label className="pn-c"><span>Nome</span><input name="nome" required maxLength={80} /></label>
            <label className="pn-c"><span>E-mail para entrar (nada é enviado para ele)</span><input name="email" type="email" required /></label>
          </div>
          <fieldset className="pn-ops">
            <legend>O que a pessoa pode fazer?</legend>
            {PAPEL.map(([v, n, t], k) => <label key={v}><input type="radio" name="papel" value={v} defaultChecked={!k} /><span><b>{n}</b>{t}</span></label>)}
          </fieldset>
          <div className="pn-pe"><button className="pn-b pn-b--ok">Criar link de acesso</button></div>
        </form>
      </section>
      <section className="pn-caixa">
        <h2>Quem tem acesso</h2>
        <ul className="pn-gente">
          {lista.map((a) => (
            <li key={a.id}>
              <div><p>{a.nome}{a.id === eu ? ' (você)' : ''}</p><p>{a.email}</p></div>
              <div>
                {+a.ativo && a.id !== eu ? (
                  <label className="pn-c pn-papel"><span className="pn-so">O que {a.nome} pode fazer</span><select defaultValue={a.papel} onChange={(e) => tentar(async () => { await enviar(`acessos/${a.id}/papel`, { papel: e.target.value }); location.reload(); })}>{PAPEL.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>
                ) : <p>{+a.ativo ? PAPEL.find(([v]) => v === a.papel)?.[1] : 'Sem acesso'}</p>}
                <p>{!+a.ativado ? 'Ainda não criou a senha' : a.ultimo ? `Entrou em ${new Date(a.ultimo).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' })}` : 'Nunca entrou'}</p>
              </div>
              {a.id !== eu && (
                <div className="pn-gente__b">
                  {!!+a.ativo && <button type="button" className="pn-b" onClick={() => tentar(async () => mostrar((await enviar(`acessos/${a.id}/link`)).link, a.nome, a.email))}>{!+a.ativado ? 'Novo link' : 'Trocar senha'}</button>}
                  <button type="button" className="pn-link1" onClick={() => (!+a.ativo || confirm(`Retirar o acesso de ${a.nome}?`)) && tentar(async () => { await enviar(`acessos/${a.id}`, { ativo: !+a.ativo }); location.reload(); })}>{+a.ativo ? 'Retirar acesso' : 'Devolver acesso'}</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
