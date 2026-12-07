// Devolutiva (painel da UC): baixar o PDF e a planilha, mandar a mensagem, registrar o envio, prints e parceiros.
import { useEffect, useState } from 'react';
import { enviarImagem } from '../api';
import { APARELHO, baixar, csv, gerarPdf, type Rel } from '../relatorio';
import { enviar, P } from './enviar';

const arquivo = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

/** Baixar, mandar e registrar a devolutiva. */
export function Mandar({ rel, texto, tipo, alvo, de, ate, detalhes = true, pecas = [], prints = [] }: { rel: Rel; texto: string; tipo: 'anunciante' | 'apoiador'; alvo: number; de: string; ate: string; detalhes?: boolean; pecas?: any[]; prints?: any[] }) {
  const [msg, setMsg] = useState(texto);
  const [copiado, setCopiado] = useState(false);
  const [erro, setErro] = useState('');
  const [indo, setIndo] = useState(false);
  const pdf = async () => {
    setErro(''); setIndo(true);
    try { baixar(await gerarPdf(rel, { pecas, prints }), `relatorio-${arquivo(rel.alvo.nome)}-${de}-a-${ate}.pdf`); }
    catch (x) { setErro('Não foi possível gerar o PDF: ' + (x as Error).message); } finally { setIndo(false); }
  };
  const planilha = () => csv([
    ['Data', 'Exibições', 'Cliques'], ...rel.por_dia.map((d: any) => [d.dia.split('-').reverse().join('/'), +d.exib, +d.cliq]), [],
    ['Aparelho', 'Exibições', 'Cliques'], ...rel.por_aparelho.map((d: any) => [APARELHO[d.disp] || d.disp, +d.exib, +d.cliq]),
    ...(rel.por_posicao?.length ? [[], ['Lugar do portal', 'Exibições', 'Cliques'], ...rel.por_posicao.map((d: any) => [rel.posicoes?.[d.pos]?.nome || d.pos, +d.exib, +d.cliq])] : []),
  ], `midia-${arquivo(rel.alvo.nome)}-${de}-a-${ate}.csv`);
  return (
    <>
      <div className="pn-baixar">
        <button type="button" className="pn-b pn-b--ok" disabled={indo} onClick={pdf}>{indo ? 'Gerando o PDF...' : 'Baixar relatório em PDF'}</button>
        {detalhes && <button type="button" className="pn-b" onClick={planilha}>Baixar planilha</button>}
      </div>
      {texto && (
        <div className="pn-msg">
          <label className="pn-c"><span>Mensagem para mandar junto</span><textarea rows={7} value={msg} onChange={(e) => (setCopiado(false), setMsg(e.target.value))} /></label>
          <div className="pn-pe">
            <button type="button" className="pn-b" onClick={() => navigator.clipboard.writeText(msg).then(() => setCopiado(true))}>{copiado ? 'Copiada' : 'Copiar mensagem'}</button>
            <a className="pn-b" href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer">Abrir no WhatsApp</a>
            <a className="pn-b" href={`mailto:?subject=${encodeURIComponent('Resultado no Portal SíndicoLab')}&body=${encodeURIComponent(msg)}`}>Abrir no e-mail</a>
            <button type="button" className="pn-link1" onClick={() => enviar('envios', { tipo, alvo, de, ate }).then(() => location.reload()).catch((x) => setErro((x as Error).message))}>Já mandei, registrar</button>
          </div>
          <p className="pn-fraco">O PDF vai em anexo: baixe e junte à mensagem.</p>
        </div>
      )}
      {erro && <p className="pn-erro" role="alert">{erro}</p>}
    </>
  );
}

/** Prints do banner no portal: abre a página certa e recebe a captura (colar, arrastar ou escolher). */
export function Prints({ anunciante, lugares, lista }: { anunciante: number; lugares: { href: string; nome: string }[]; lista: { id: number; arquivo: string; legenda: string; quando: string }[] }) {
  const [erro, setErro] = useState('');
  const [indo, setIndo] = useState(false);
  const [leg, setLeg] = useState('');
  const subir = async (f?: File | null) => {
    if (!f) return;
    setErro(''); setIndo(true);
    try {
      const up = await enviarImagem(f, { max: 1800 });
      await enviar(`prints/${anunciante}`, { arquivo: up.url, legenda: leg });
      location.reload();
    } catch (x) { setErro((x as Error).message); setIndo(false); }
  };
  useEffect(() => {
    const cola = (e: ClipboardEvent) => {
      const f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith('image/'));
      if (f) { e.preventDefault(); subir(f); }
    };
    addEventListener('paste', cola);
    return () => removeEventListener('paste', cola);
  });
  return (
    <div className="pn-prints">
      {lugares.length > 0 && (
        <div>
          <p>1. Abra o portal já com o banner na tela e tire o print (Windows + Shift + S):</p>
          <div className="pn-fichas">{lugares.map((l) => <a key={l.href + l.nome} href={l.href} target="_blank" rel="noreferrer">{l.nome}</a>)}</div>
        </div>
      )}
      <div>
        <p>2. Volte aqui e cole com Ctrl + V, ou escolha o arquivo. Ele entra no PDF.</p>
        <div className="pn-pe">
          <input className="pn-campo pn-prints__l" placeholder="Legenda (opcional)" aria-label="Legenda" value={leg} maxLength={160} onChange={(e) => setLeg(e.target.value)} />
          <label className="pn-b">{indo ? 'Enviando...' : 'Escolher print'}<input type="file" accept="image/*" className="pn-so" disabled={indo} onChange={(e) => subir(e.target.files?.[0])} /></label>
        </div>
      </div>
      {erro && <p className="pn-erro" role="alert">{erro}</p>}
      {lista.length > 0 && <ul className="pn-prints__g">{lista.map((p) => <li key={p.id}><img src={p.arquivo} alt={p.legenda || 'Print do banner no portal'} loading="lazy" /><span>{p.legenda || 'Sem legenda'}<small>{p.quando.split('-').reverse().join('/')}</small></span><button type="button" className="pn-link1 pn-link1--sai" onClick={() => confirm('Tirar este print do relatório?') && enviar(`prints/tirar/${p.id}`).then(() => location.reload()).catch((x) => setErro((x as Error).message))}>Tirar</button></li>)}</ul>}
    </div>
  );
}

/* ── parceiros ── */
type Ap = { id: number; nome: string; logo: string; link: string | null; ativo: number; exib: number; cliq: number };
export function Parceiros({ lista }: { lista: Ap[] }) {
  const [abre, setAbre] = useState<number | 0 | null>(null);
  const [erro, setErro] = useState('');
  const [indo, setIndo] = useState(false);
  const faz = (f: () => Promise<unknown>) => { setErro(''); f().then(() => location.reload()).catch((x) => (setErro((x as Error).message), setIndo(false))); };
  const N = new Intl.NumberFormat('pt-BR');
  const salvar = (a: Ap | undefined, form: HTMLFormElement) => {
    const d = new FormData(form), arq = d.get('logo') as File | null;
    setIndo(true);
    faz(async () => {
      const logo = arq && arq.size ? (await enviarImagem(arq, { max: 600 })).url : '';
      return enviar(a ? `apoiadores/${a.id}` : 'apoiadores', { nome: d.get('nome'), link: d.get('link'), logo });
    });
  };
  const form = (a?: Ap) => (
    <form className="pn-ed" onSubmit={(e) => { e.preventDefault(); salvar(a, e.currentTarget); }}>
      <div className="pn-par">
        <label className="pn-c"><span>Nome</span><input name="nome" defaultValue={a?.nome} required maxLength={80} /></label>
        <label className="pn-c"><span>Site do parceiro (opcional)</span><input name="link" defaultValue={a?.link || ''} placeholder="https://" maxLength={400} /></label>
      </div>
      <label className="pn-c"><span>{a ? 'Trocar o logo (PNG, JPG ou WebP)' : 'Logo (PNG, JPG ou WebP)'}</span><input type="file" name="logo" accept="image/png,image/jpeg,image/webp" required={!a} /></label>
      <div className="pn-pe"><button className="pn-b pn-b--ok" disabled={indo}>{a ? 'Salvar' : 'Adicionar'}</button><button type="button" className="pn-link1" onClick={() => setAbre(null)}>Cancelar</button></div>
    </form>
  );
  return (
    <>
      {erro && <p className="pn-erro" role="alert">{erro}</p>}
      <ul className="pn-apo">
        {lista.map((a, k) => abre === a.id ? <li key={a.id} className="is-ed">{form(a)}</li> : (
          <li key={a.id}>
            <span className="pn-apo__l"><img src={a.logo} alt="" /></span>
            <span><b>{a.nome}</b><small>{+a.ativo ? (a.link ? a.link.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '') : 'Sem link') : 'Fora do portal'}</small></span>
            <span><small>{N.format(+a.exib)} exibições e {N.format(+a.cliq)} cliques em 30 dias</small></span>
            <span className="pn-apo__b">
              <a className="pn-b" href={P(`/relatorios?apoiador=${a.id}`)}>Relatório</a>
              <button type="button" className="pn-link1" onClick={() => setAbre(a.id)}>Editar</button>
              <button type="button" className="pn-link1" onClick={() => faz(() => enviar(`apoiadores/${a.id}/ligar`, { ativo: !+a.ativo }))}>{+a.ativo ? 'Tirar do portal' : 'Colocar no portal'}</button>
              <button type="button" className="pn-link1" aria-label={`Subir ${a.nome}`} disabled={!k} onClick={() => faz(() => enviar(`apoiadores/${a.id}/mover`, { passo: -1 }))}>↑</button>
              <button type="button" className="pn-link1" aria-label={`Descer ${a.nome}`} disabled={k === lista.length - 1} onClick={() => faz(() => enviar(`apoiadores/${a.id}/mover`, { passo: 1 }))}>↓</button>
            </span>
          </li>
        ))}
      </ul>
      {abre === 0 ? form() : <button type="button" className="pn-b" onClick={() => setAbre(0)}>Adicionar parceiro</button>}
    </>
  );
}
