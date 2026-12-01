// Editorias (nome, cor, ordem, ativa) e autores (nome, papel, bio, colunista).
import { useEffect, useState } from 'react';
import { api } from '../api';
import { Aviso, Botao, Campo, Modal, toast } from '../ui';

export function Editorias() {
  const [d, setD] = useState<any>(null);
  const [erro, setErro] = useState('');
  const [cat, setCat] = useState<any>(null);
  const [aut, setAut] = useState<any>(null);
  const carregar = () => api('editorias').then(setD).catch((e) => setErro(e.message));
  useEffect(() => { carregar(); }, []);
  const salvarCat = async () => { try { await api('categoria_salvar', cat); toast('Editoria salva'); setCat(null); carregar(); } catch (e: any) { toast(e.message, 'erro'); } };
  const salvarAut = async () => { try { await api('autor_salvar', aut); toast('Autor salvo'); setAut(null); carregar(); } catch (e: any) { toast(e.message, 'erro'); } };
  return (
    <div className="pg">
      <header className="pg__h"><div><h1>Editorias e autores</h1><p>O menu do portal mostra só as editorias com matéria publicada.</p></div></header>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      {d && <div className="duas">
        <section className="caixa">
          <div className="caixa__h"><h2>Editorias</h2><Botao icone="mais" onClick={() => setCat({ nome: '', cor: '#2f5bea', ordem: d.categorias.length + 1, ativa: 1 })}>Nova</Botao></div>
          <ul className="lista-s">{d.categorias.map((c: any) => <li key={c.id}><span className="cor" style={{ background: c.cor }} /><button type="button" className="lk" onClick={() => setCat({ ...c, ativa: +c.ativa })}>{c.nome}</button><small>{c.n} matéria(s){+c.ativa ? '' : ' · desativada'}</small></li>)}</ul>
        </section>
        <section className="caixa">
          <div className="caixa__h"><h2>Autores</h2><Botao icone="mais" onClick={() => setAut({ nome: '', papel: '', bio: '', colunista: 0 })}>Novo</Botao></div>
          <ul className="lista-s">{d.autores.map((a: any) => <li key={a.id}><span className="av av--p">{a.nome.slice(0, 1)}</span><button type="button" className="lk" onClick={() => setAut({ ...a, colunista: +a.colunista })}>{a.nome}</button><small>{a.n} matéria(s){a.papel ? ` · ${a.papel}` : ''}</small></li>)}</ul>
        </section>
      </div>}
      <Modal titulo={cat?.id ? 'Editar editoria' : 'Nova editoria'} aberto={!!cat} fechar={() => setCat(null)}>
        {cat && <div className="form">
          <Campo rotulo="Nome"><input value={cat.nome} onChange={(e) => setCat({ ...cat, nome: e.target.value })} /></Campo>
          <div className="lin2"><Campo rotulo="Cor"><input type="color" value={cat.cor} onChange={(e) => setCat({ ...cat, cor: e.target.value })} /></Campo>
            <Campo rotulo="Ordem no menu"><input type="number" value={cat.ordem} onChange={(e) => setCat({ ...cat, ordem: +e.target.value })} /></Campo></div>
          {cat.id && <label className="ck-l"><input type="checkbox" checked={!!cat.ativa} onChange={(e) => setCat({ ...cat, ativa: e.target.checked ? 1 : 0 })} /> Ativa</label>}
          {cat.id && <p className="nota">O endereço da editoria não muda quando o nome muda.</p>}
          <Botao tipo="tinta" onClick={salvarCat}>Salvar</Botao>
        </div>}
      </Modal>
      <Modal titulo={aut?.id ? 'Editar autor' : 'Novo autor'} aberto={!!aut} fechar={() => setAut(null)}>
        {aut && <div className="form">
          <Campo rotulo="Nome"><input value={aut.nome} onChange={(e) => setAut({ ...aut, nome: e.target.value })} /></Campo>
          <Campo rotulo="Função" dica="ex.: Advogado condominial, Síndico profissional"><input value={aut.papel || ''} onChange={(e) => setAut({ ...aut, papel: e.target.value })} /></Campo>
          <Campo rotulo="Sobre"><textarea rows={3} value={aut.bio || ''} onChange={(e) => setAut({ ...aut, bio: e.target.value })} /></Campo>
          <label className="ck-l"><input type="checkbox" checked={!!aut.colunista} onChange={(e) => setAut({ ...aut, colunista: e.target.checked ? 1 : 0 })} /> Colunista (aparece primeiro na página de autores)</label>
          <Botao tipo="tinta" onClick={salvarAut}>Salvar</Botao>
        </div>}
      </Modal>
    </div>
  );
}
