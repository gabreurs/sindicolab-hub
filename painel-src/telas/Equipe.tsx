// Equipe: convidar (gera um link para mandar pelo WhatsApp; o painel não envia e-mail), papel, novo link de senha, desativar.
import { useEffect, useState } from 'react';
import { api, dataBr } from '../api';
import { Aviso, Botao, Campo, copiar, Modal, toast } from '../ui';
import type { Eu } from '../nav';

export function Equipe({ eu }: { eu: Eu }) {
  const [d, setD] = useState<any>(null);
  const [erro, setErro] = useState('');
  const [u, setU] = useState<any>(null);
  const [link, setLink] = useState('');
  const carregar = () => api('equipe').then(setD).catch((e) => setErro(e.message));
  useEffect(() => { carregar(); }, []);
  const salvar = async () => {
    try { const r = await api('usuario_salvar', u); setU(null); carregar(); if (r.link) setLink(r.link); else toast('Salvo'); } catch (e: any) { toast(e.message, 'erro'); }
  };
  const novoLink = async (id: number) => { try { const r = await api('usuario_link', { id }); setLink(r.link); carregar(); } catch (e: any) { toast(e.message, 'erro'); } };
  const ativo = async (p: any) => {
    if (+p.ativo && !confirm(`Desativar ${p.nome}? A pessoa sai do painel na hora.`)) return;
    try { await api('usuario_ativo', { id: p.id, ativo: +p.ativo ? 0 : 1 }); carregar(); } catch (e: any) { toast(e.message, 'erro'); }
  };
  return (
    <div className="pg">
      <header className="pg__h"><div><h1>Equipe</h1><p>Quem entra no painel. O convite é um link: copie e mande pelo WhatsApp. O painel não envia e-mail.</p></div>
        <Botao tipo="amb" icone="mais" onClick={() => setU({ nome: '', email: '', papel: 'redacao' })}>Convidar</Botao></header>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      {d && <div className="tabela tabela--eq">
        {d.usuarios.map((p: any) => (
          <div key={p.id} className={`tabela__l${+p.ativo ? '' : ' off'}`}>
            <span className="av">{p.nome.slice(0, 1).toUpperCase()}</span>
            <span className="tabela__t"><span><b>{p.nome}{p.id === eu.id ? ' (você)' : ''}</b><small>{p.email}</small></span></span>
            <span>{d.papeis[p.papel] ? <b className="papel">{p.papel}</b> : p.papel}<small className="bloco">{d.papeis[p.papel]}</small></span>
            <span><small>{!+p.ativo ? 'Desativado' : +p.ativado ? `Último acesso ${dataBr(p.ultimo, true) || '—'}` : +p.convite ? 'Convite enviado, ainda sem senha' : 'Sem senha'}</small></span>
            <span className="lin">
              <button type="button" className="lk" onClick={() => setU({ id: p.id, nome: p.nome, email: p.email, papel: p.papel })}>Editar</button>
              {+p.ativo ? <button type="button" className="lk" onClick={() => novoLink(p.id)}>{+p.ativado ? 'Link de nova senha' : 'Novo convite'}</button> : null}
              {p.id !== eu.id && <button type="button" className={`lk${+p.ativo ? ' lk--perigo' : ''}`} onClick={() => ativo(p)}>{+p.ativo ? 'Desativar' : 'Reativar'}</button>}
            </span>
          </div>
        ))}
      </div>}
      <Modal titulo={u?.id ? 'Editar pessoa' : 'Convidar para o painel'} aberto={!!u} fechar={() => setU(null)}>
        {u && d && <div className="form">
          <Campo rotulo="Nome"><input value={u.nome} onChange={(e) => setU({ ...u, nome: e.target.value })} /></Campo>
          <Campo rotulo="E-mail" dica="É com ele que a pessoa entra."><input type="email" value={u.email} onChange={(e) => setU({ ...u, email: e.target.value })} /></Campo>
          <Campo rotulo="O que pode fazer"><select value={u.papel} onChange={(e) => setU({ ...u, papel: e.target.value })}>{Object.entries(d.papeis).map(([k, v]: any) => <option key={k} value={k}>{v}</option>)}</select></Campo>
          <Botao tipo="tinta" onClick={salvar}>{u.id ? 'Salvar' : 'Criar convite'}</Botao>
        </div>}
      </Modal>
      <Modal titulo="Link de acesso" aberto={!!link} fechar={() => setLink('')}>
        <div className="form">
          <p>Mande este link para a pessoa. Ele vale por 7 dias e serve uma vez só, para ela criar a senha.</p>
          <div className="copia"><input readOnly value={link} onFocus={(e) => e.target.select()} /><Botao tipo="tinta" icone="copiar" onClick={() => copiar(link)}>Copiar</Botao></div>
        </div>
      </Modal>
    </div>
  );
}
