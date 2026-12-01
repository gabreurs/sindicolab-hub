// Editor de matéria: texto (Tiptap), capa, editoria, autor, publicação/agendamento, versões e análise de SEO e leitura
// (mesmos critérios do portal da UC, em painel-src/analise).
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Youtube from '@tiptap/extension-youtube';
import Placeholder from '@tiptap/extension-placeholder';
import { api, dataBr, enviarImagem } from '../api';
import { Aviso, Botao, Campo, Icone, Luz, Modal, toast } from '../ui';
import { ir, type Eu } from '../nav';
import { leitura, larguraTitulo, preparar, seo, type Item, type Resultado } from '../analise/analise';

const NOME = 'Portal SíndicoLab';
const slugDe = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90);
const localDe = (iso?: string | null) => { if (!iso) return ''; const d = new Date(iso); if (isNaN(+d)) return ''; const p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };

type Ficha = {
  titulo: string; resumo: string; html: string; slug: string; capa: string; capa_alt: string; categoria_id: number | ''; autor_id: number | ''; autor_nome: string;
  seo_titulo: string; seo_desc: string; frase: string; sinonimos: string; destaque: boolean; publicado_em: string;
};
const VAZIA: Ficha = { titulo: '', resumo: '', html: '', slug: '', capa: '', capa_alt: '', categoria_id: '', autor_id: '', autor_nome: '', seo_titulo: '', seo_desc: '', frase: '', sinonimos: '', destaque: false, publicado_em: '' };

function Barra({ ed, imagem }: { ed: any; imagem: () => void }) {
  const st = useEditorState({ editor: ed, selector: (c: any) => ({
    h2: c.editor.isActive('heading', { level: 2 }), h3: c.editor.isActive('heading', { level: 3 }), b: c.editor.isActive('bold'), i: c.editor.isActive('italic'),
    ul: c.editor.isActive('bulletList'), ol: c.editor.isActive('orderedList'), q: c.editor.isActive('blockquote'), a: c.editor.isActive('link'),
    desf: c.editor.can().undo(), ref: c.editor.can().redo() }) });
  const b = (on: boolean, rot: string, f: () => void, conteudo: any) => <button type="button" className={on ? 'on' : ''} aria-pressed={on} title={rot} aria-label={rot} onMouseDown={(e) => e.preventDefault()} onClick={f}>{conteudo}</button>;
  const c = () => ed.chain().focus();
  const link = () => {
    const atual = ed.getAttributes('link').href || '';
    const url = prompt('Endereço do link (deixe vazio para tirar o link):', atual);
    if (url === null) return;
    if (!url.trim()) { c().extendMarkRange('link').unsetLink().run(); return; }
    const href = /^(https?:\/\/|\/|mailto:)/.test(url.trim()) ? url.trim() : 'https://' + url.trim();
    c().extendMarkRange('link').setLink({ href }).run();
  };
  const video = () => {
    const url = prompt('Link do vídeo no YouTube:');
    if (url && /youtu\.?be/.test(url)) c().setYoutubeVideo({ src: url }).run();
    else if (url) toast('Use um link do YouTube.', 'erro');
  };
  return (
    <div className="barra-ed" role="toolbar" aria-label="Formatação">
      {b(st.h2, 'Intertítulo', () => c().toggleHeading({ level: 2 }).run(), 'H2')}
      {b(st.h3, 'Subintertítulo', () => c().toggleHeading({ level: 3 }).run(), 'H3')}
      <span className="sep" />
      {b(st.b, 'Negrito', () => c().toggleBold().run(), <b>N</b>)}
      {b(st.i, 'Itálico', () => c().toggleItalic().run(), <i>I</i>)}
      {b(st.a, 'Link', link, <Icone n="link" />)}
      <span className="sep" />
      {b(st.ul, 'Lista', () => c().toggleBulletList().run(), '• Lista')}
      {b(st.ol, 'Lista numerada', () => c().toggleOrderedList().run(), '1. Lista')}
      {b(st.q, 'Citação', () => c().toggleBlockquote().run(), '“ ”')}
      <span className="sep" />
      {b(false, 'Imagem', imagem, <Icone n="imagem" />)}
      {b(false, 'Vídeo do YouTube', video, <Icone n="video" />)}
      {b(false, 'Linha', () => c().setHorizontalRule().run(), '—')}
      <span className="sep" />
      <button type="button" title="Desfazer" aria-label="Desfazer" disabled={!st.desf} onClick={() => c().undo().run()}>↶</button>
      <button type="button" title="Refazer" aria-label="Refazer" disabled={!st.ref} onClick={() => c().redo().run()}>↷</button>
    </div>
  );
}

function Itens({ r }: { r: Resultado }) {
  const ordem = { ruim: 0, medio: 1, bom: 2, neutro: 3 } as Record<string, number>;
  const l = [...r.itens].sort((a, b) => ordem[a.cor] - ordem[b.cor]);
  return <ul className="itens">{l.map((i: Item) => <li key={i.id} className={`it it--${i.cor}`}><i /><div><span>{i.texto}</span>{i.como && <small>{i.como}</small>}</div></li>)}</ul>;
}

export function Editor({ id, eu }: { id: number; eu: Eu }) {
  const [base, setBase] = useState<any>(null);
  const [f, setF] = useState<Ficha>(VAZIA);
  const [art, setArt] = useState<any>(null);
  const [sujo, setSujo] = useState(false);
  const [indo, setIndo] = useState('');
  const [erro, setErro] = useState('');
  const [aba, setAba] = useState<'publicar' | 'seo' | 'leitura'>('publicar');
  const [slugManual, setSlugManual] = useState(false);
  const [versoes, setVersoes] = useState(false);
  const arqImg = useRef<HTMLInputElement>(null);
  const arqCapa = useRef<HTMLInputElement>(null);
  const m = (k: keyof Ficha, v: any) => { setF((x) => ({ ...x, [k]: v })); setSujo(true); };

  const ed = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, autolink: true, HTMLAttributes: { rel: 'noopener' } }, code: false, codeBlock: false }),
      Image.configure({ HTMLAttributes: { loading: 'lazy' } }),
      Youtube.configure({ nocookie: true, width: 720, height: 405 }),
      Placeholder.configure({ placeholder: 'Escreva a matéria. Use H2 para dividir em partes.' }),
    ],
    content: '',
    immediatelyRender: false,
    onUpdate: ({ editor }) => { setF((x) => ({ ...x, html: editor.getHTML() })); setSujo(true); },
  });

  const abrir = useCallback(() => {
    api('artigo', { id }).then((j) => {
      setBase(j);
      const a = j.artigo;
      setArt(a);
      if (a) {
        const sin = (() => { try { return JSON.parse(a.sinonimos || '[]').join(', '); } catch { return ''; } })();
        setF({ titulo: a.titulo || '', resumo: a.resumo || '', html: a.html || '', slug: a.slug || '', capa: a.capa || '', capa_alt: a.capa_alt || '', categoria_id: a.categoria_id || '', autor_id: a.autor_id || '', autor_nome: '',
          seo_titulo: a.seo_titulo || '', seo_desc: a.seo_desc || '', frase: a.frase || '', sinonimos: sin, destaque: !!+a.destaque, publicado_em: localDe(a.publicado_em) });
        setSlugManual(true);
      } else {
        const autor = j.autores.find((x: any) => x.nome === eu.nome);
        setF({ ...VAZIA, autor_id: autor ? autor.id : '' });
      }
      setSujo(false);
    }).catch((e) => setErro(e.message));
  }, [id]);
  useEffect(abrir, [abrir]);
  useEffect(() => { if (ed && base) ed.commands.setContent(base.artigo?.html || '', { emitUpdate: false }); }, [ed, base]);
  useEffect(() => { if (!slugManual) setF((x) => ({ ...x, slug: slugDe(x.titulo) })); }, [f.titulo, slugManual]);
  useEffect(() => {
    const aviso = (e: BeforeUnloadEvent) => { if (sujo) { e.preventDefault(); e.returnValue = ''; } };
    addEventListener('beforeunload', aviso);
    return () => removeEventListener('beforeunload', aviso);
  }, [sujo]);

  // análise (adiada para não travar a digitação)
  const fd = useDeferredValue(f);
  const seoTit = fd.seo_titulo.trim() || (`${fd.titulo.trim()} | ${NOME}`.length <= 62 ? `${fd.titulo.trim()} | ${NOME}` : fd.titulo.trim());
  const usadas = base?.frases?.[fd.frase.trim().toLowerCase()] || [];
  const an = useMemo(() => {
    const t = preparar(fd.html);
    const e = { titulo: fd.titulo, corpo: fd.html, slug: fd.slug, seoTitulo: seoTit, desc: fd.seo_desc || fd.resumo, frase: fd.frase, sinonimos: fd.sinonimos.split(',').map((s) => s.trim()).filter(Boolean), pilar: false, imagem: fd.capa ? { alt: fd.capa_alt } : null, usadas };
    return { seo: seo(e, t), leitura: leitura({ corpo: fd.html, pilar: false }, t) };
  }, [fd, seoTit, usadas]);

  const agora = new Date();
  const quando = f.publicado_em ? new Date(f.publicado_em) : null;
  const noAr = art?.estado === 'publicado' && art?.publicado_em && new Date(art.publicado_em) <= agora;
  const agendada = art?.estado === 'publicado' && art?.publicado_em && new Date(art.publicado_em) > agora;
  const futuro = quando && quando > agora;

  const salvar = async (estado: 'rascunho' | 'publicado', rot: string) => {
    setErro(''); setIndo(rot);
    try {
      const r = await api('artigo_salvar', { id: art?.id || 0, ...f, estado, publicado_em: f.publicado_em ? new Date(f.publicado_em).toISOString() : '',
        sinonimos: f.sinonimos.split(',').map((s) => s.trim()).filter(Boolean), seo_nota: an.seo.nota, leitura_nota: an.leitura.nota });
      setSujo(false);
      toast(estado === 'publicado' ? (futuro ? 'Agendada' : noAr ? 'Atualizada no ar' : 'Publicada') : 'Rascunho salvo');
      if (!art?.id) { ir(`/materias/${r.id}`); return r; }
      abrir();
      return r;
    } catch (e: any) { setErro(e.message); toast(e.message, 'erro'); return null; } finally { setIndo(''); }
  };
  const previa = async () => {
    let i = art?.id;
    if (!i || sujo) { const r = await salvar(art?.estado === 'publicado' ? 'publicado' : 'rascunho', 'previa'); i = r?.id; }
    if (i) window.open(`/portal/painel/previa/${i}`, '_blank', 'noopener');
  };
  const estado = async (para: string) => {
    if (para === 'lixeira' && !confirm('Mandar esta matéria para a lixeira? Ela sai do ar, mas dá para restaurar.')) return;
    try { await api('artigos_estado', { ids: [art.id], para }); toast(para === 'lixeira' ? 'Na lixeira' : 'Tirada do ar'); if (para === 'lixeira') ir('/materias'); else abrir(); } catch (e: any) { toast(e.message, 'erro'); }
  };
  const subirImagem = async (arq: File, capa: boolean) => {
    setIndo('imagem');
    try {
      const r = await enviarImagem(arq, { max: capa ? 1600 : 1400 });
      if (capa) { m('capa', r.url); if (!f.capa_alt) m('capa_alt', f.titulo); }
      else ed?.chain().focus().setImage({ src: r.url, alt: '' }).run();
    } catch (e: any) { toast(e.message, 'erro'); } finally { setIndo(''); }
  };
  const restaurar = async (rid: number) => {
    try {
      const { revisao } = await api('revisao', { id: rid });
      const d = JSON.parse(revisao.dados || '{}');
      if (!d.titulo) { toast('Esta versão só registra uma mudança de estado.', 'erro'); return; }
      const sin = (() => { try { return JSON.parse(d.sinonimos || '[]').join(', '); } catch { return ''; } })();
      setF((x) => ({ ...x, titulo: d.titulo, resumo: d.resumo || '', html: d.html || '', slug: d.slug, capa: d.capa || '', capa_alt: d.capa_alt || '', categoria_id: d.categoria_id || '', autor_id: d.autor_id || '',
        seo_titulo: d.seo_titulo || '', seo_desc: d.seo_desc || '', frase: d.frase || '', sinonimos: sin, destaque: !!+d.destaque }));
      ed?.commands.setContent(d.html || '', { emitUpdate: false });
      setSujo(true); setVersoes(false);
      toast('Versão carregada. Salve para manter.');
    } catch (e: any) { toast(e.message, 'erro'); }
  };

  if (!base) return <div className="pg">{erro ? <Aviso tipo="erro">{erro}</Aviso> : <div className="carregando">Abrindo a matéria…</div>}</div>;
  const larg = larguraTitulo(seoTit);
  const dlen = (f.seo_desc || f.resumo).trim().length;
  return (
    <div className="pg pg--ed">
      <header className="ed-h">
        <button type="button" className="lk" onClick={() => ir('/materias')}><Icone n="volta" />Matérias</button>
        <span className={`est est--${noAr ? 'publicado' : agendada ? 'agendada' : art?.estado === 'lixeira' ? 'lixeira' : 'rascunho'}`}>{noAr ? 'No ar' : agendada ? `Agendada para ${dataBr(art.publicado_em, true)}` : art?.estado === 'lixeira' ? 'Na lixeira' : art ? 'Rascunho' : 'Nova matéria'}</span>
        {sujo && <span className="sujo">Alterações não salvas</span>}
        <div className="ed-h__a">
          {art?.origem === 'exemplo' && <span className="tag-ex">Exemplo do Lovable</span>}
          <Botao icone="olho" onClick={previa} disabled={!!indo}>Prévia</Botao>
          {noAr && <a className="bt bt--claro" href={`/portal/noticia/${art.slug}`} target="_blank" rel="noopener">Ver no ar</a>}
        </div>
      </header>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      <div className="ed">
        <div className="ed__main">
          <textarea className="ed__titulo" rows={2} placeholder="Título da matéria" value={f.titulo} onChange={(e) => m('titulo', e.target.value)} aria-label="Título" />
          <textarea className="ed__resumo" rows={2} placeholder="Linha fina: o resumo que aparece abaixo do título e nas listas" value={f.resumo} onChange={(e) => m('resumo', e.target.value)} aria-label="Linha fina" />
          <div className="ed__capa">
            {f.capa ? <figure><img src={f.capa} alt="" /><div><Campo rotulo="Descrição da imagem (texto alternativo)"><input value={f.capa_alt} onChange={(e) => m('capa_alt', e.target.value)} placeholder="O que a imagem mostra" /></Campo>
              <div className="lin"><Botao onClick={() => arqCapa.current?.click()}>Trocar imagem</Botao><button type="button" className="lk lk--perigo" onClick={() => { m('capa', ''); m('capa_alt', ''); }}>Tirar a capa</button></div></div></figure>
              : <button type="button" className="ed__capa-v" onClick={() => arqCapa.current?.click()} disabled={indo === 'imagem'}><Icone n="imagem" t={26} /><b>{indo === 'imagem' ? 'Enviando…' : 'Escolher a imagem de capa'}</b><small>JPG, PNG ou WebP. O painel reduz o tamanho sozinho.</small></button>}
            <input ref={arqCapa} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { const a = e.target.files?.[0]; if (a) subirImagem(a, true); e.target.value = ''; }} />
          </div>
          {ed && <Barra ed={ed} imagem={() => arqImg.current?.click()} />}
          <input ref={arqImg} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={(e) => { const a = e.target.files?.[0]; if (a) subirImagem(a, false); e.target.value = ''; }} />
          <EditorContent editor={ed} className="ed__texto" />
          <p className="nota">{an.leitura.numeros.palavras} palavras · {an.leitura.numeros.minutos} min de leitura</p>
        </div>

        <aside className="ed__lado">
          <div className="abas abas--ed" role="tablist">
            <button type="button" role="tab" aria-selected={aba === 'publicar'} className={aba === 'publicar' ? 'on' : ''} onClick={() => setAba('publicar')}>Publicar</button>
            <button type="button" role="tab" aria-selected={aba === 'seo'} className={aba === 'seo' ? 'on' : ''} onClick={() => setAba('seo')}><Luz nota={an.seo.nota} />SEO</button>
            <button type="button" role="tab" aria-selected={aba === 'leitura'} className={aba === 'leitura' ? 'on' : ''} onClick={() => setAba('leitura')}><Luz nota={an.leitura.nota} />Leitura</button>
          </div>

          {aba === 'publicar' && <div className="painel-ab">
            <Campo rotulo="Editoria"><select value={f.categoria_id} onChange={(e) => m('categoria_id', +e.target.value || '')}><option value="">Escolha</option>{base.categorias.map((c: any) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></Campo>
            <Campo rotulo="Autor"><select value={f.autor_id || (f.autor_nome ? 'novo' : '')} onChange={(e) => { if (e.target.value === 'novo') { m('autor_id', ''); m('autor_nome', prompt('Nome do novo autor:') || ''); } else { m('autor_id', +e.target.value || ''); m('autor_nome', ''); } }}>
              <option value="">Redação SíndicoLab</option>{base.autores.map((a: any) => <option key={a.id} value={a.id}>{a.nome}</option>)}<option value="novo">{f.autor_nome ? `Novo: ${f.autor_nome}` : '+ Novo autor…'}</option></select></Campo>
            <Campo rotulo="Data e hora de publicação" dica={futuro ? 'Data no futuro: a matéria entra no ar sozinha nesse horário.' : 'Deixe vazio para usar a hora em que publicar.'}><input type="datetime-local" value={f.publicado_em} onChange={(e) => m('publicado_em', e.target.value)} /></Campo>
            <label className="ck-l"><input type="checkbox" checked={f.destaque} onChange={(e) => m('destaque', e.target.checked)} /> Manchete da página inicial (abre o carrossel)</label>
            <Campo rotulo="Endereço" dica={<>sindicolab.com.br/portal/noticia/<b>{f.slug || '…'}</b>{noAr && slugManual && art.slug !== f.slug && <><br />O endereço antigo vai levar para o novo.</>}</>}>
              <input value={f.slug} onChange={(e) => { setSlugManual(true); m('slug', slugDe(e.target.value)); }} /></Campo>
            <div className="acoes">
              {noAr || agendada
                ? <Botao tipo="amb" disabled={!!indo} onClick={() => salvar('publicado', 'pub')}>{indo === 'pub' ? 'Salvando…' : futuro ? 'Salvar agendamento' : 'Atualizar no ar'}</Botao>
                : <Botao tipo="amb" disabled={!!indo} onClick={() => salvar('publicado', 'pub')}>{indo === 'pub' ? 'Publicando…' : futuro ? 'Agendar' : 'Publicar agora'}</Botao>}
              {!(noAr || agendada) && <Botao disabled={!!indo} onClick={() => salvar('rascunho', 'ras')}>{indo === 'ras' ? 'Salvando…' : 'Salvar rascunho'}</Botao>}
            </div>
            {an.seo.nota !== null && an.seo.nota <= 40 && <p className="nota nota--atencao">A análise de SEO está vermelha. Dá para publicar, mas veja a aba SEO antes.</p>}
            {art && <div className="acoes acoes--sec">
              {(noAr || agendada) && <button type="button" className="lk" onClick={() => estado('rascunho')}>Tirar do ar</button>}
              <button type="button" className="lk" onClick={() => setVersoes(true)}>Versões ({base.revisoes.length})</button>
              <button type="button" className="lk lk--perigo" onClick={() => estado('lixeira')}>Lixeira</button>
            </div>}
            {art && <p className="nota">Última mudança: {dataBr(art.atualizado_em, true)}{art.por ? ` por ${art.por}` : ''}</p>}
          </div>}

          {aba === 'seo' && <div className="painel-ab">
            <div className="nota-g"><Luz nota={an.seo.nota} /><b>{an.seo.nota ?? '—'}</b><span>de 100</span></div>
            <Campo rotulo="Frase-chave" dica="O que a pessoa digitaria no Google para achar esta matéria."><input value={f.frase} onChange={(e) => m('frase', e.target.value)} placeholder="ex.: taxa condominial 2027" /></Campo>
            <Campo rotulo="Sinônimos" dica="Separe por vírgula."><input value={f.sinonimos} onChange={(e) => m('sinonimos', e.target.value)} /></Campo>
            <div className="google"><small>sindicolab.com.br › portal › noticia</small><b>{seoTit}</b><p>{(f.seo_desc || f.resumo || 'A descrição aparece aqui.').slice(0, 160)}</p></div>
            <Campo rotulo="Título para o Google" conta={<span className={larg > 600 ? 'ruim' : ''}>{larg} de 600 px</span>} dica="Vazio usa o título da matéria."><input value={f.seo_titulo} onChange={(e) => m('seo_titulo', e.target.value)} placeholder={seoTit} /></Campo>
            <div className="medidor"><i style={{ width: `${Math.min(100, (larg / 600) * 100)}%` }} className={larg > 600 ? 'ruim' : larg > 400 ? 'bom' : 'medio'} /></div>
            <Campo rotulo="Descrição para o Google" conta={<span className={dlen > 156 || (dlen && dlen < 120) ? 'medio' : ''}>{dlen} de 120 a 156</span>} dica="Vazio usa a linha fina."><textarea rows={3} value={f.seo_desc} onChange={(e) => m('seo_desc', e.target.value)} placeholder={f.resumo} /></Campo>
            <Itens r={an.seo} />
          </div>}

          {aba === 'leitura' && <div className="painel-ab">
            <div className="nota-g"><Luz nota={an.leitura.nota} /><b>{an.leitura.nota ?? '—'}</b><span>de 100</span></div>
            <div className="nums"><span><b>{an.leitura.numeros.palavras}</b>palavras</span><span><b>{an.leitura.numeros.frases}</b>frases</span><span><b>{an.leitura.numeros.porFrase}</b>palavras por frase</span></div>
            <Itens r={an.leitura} />
          </div>}
        </aside>
      </div>

      <Modal titulo="Versões desta matéria" aberto={versoes} fechar={() => setVersoes(false)}>
        {base.revisoes.length ? <ul className="versoes">{base.revisoes.map((v: any) => <li key={v.id}><div><b>{v.tipo}</b><small>{dataBr(v.quando, true)} · {v.por}</small></div>{v.tipo === 'salvou' || v.tipo === 'publicou' ? <Botao onClick={() => restaurar(v.id)}>Carregar</Botao> : null}</li>)}</ul> : <p className="nota">Nenhuma versão ainda.</p>}
      </Modal>
    </div>
  );
}
