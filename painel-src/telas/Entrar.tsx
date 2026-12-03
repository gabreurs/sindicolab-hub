// Entrada, primeiro acesso (com código de ativação) e convite (definir senha).
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { api } from '../api';
import { Aviso, Botao, Campo } from '../ui';

function Cartao({ titulo, sub, children }: { titulo: string; sub?: ReactNode; children: ReactNode }) {
  return (
    <div className="entrada">
      <div className="entrada__c">
        <img src="/_portal/marcas/logo-sindicolab-cor.svg" alt="SíndicoLab" width="150" height="25" />
        <h1>{titulo}</h1>
        {sub && <p className="entrada__sub">{sub}</p>}
        {children}
      </div>
    </div>
  );
}

function useEnvio(f: () => Promise<void>) {
  const [erro, setErro] = useState('');
  const [indo, setIndo] = useState(false);
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setErro(''); setIndo(true);
    try { await f(); } catch (x: any) { setErro(x.message); } finally { setIndo(false); }
  };
  return { erro, indo, enviar };
}

export function Entrar({ pronto }: { pronto: () => void }) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const { erro, indo, enviar } = useEnvio(async () => { await api('entrar', { email, senha }); pronto(); });
  return (
    <Cartao titulo="Entrar no painel" sub="Portal SíndicoLab">
      <form onSubmit={enviar} className="form">
        <Campo rotulo="E-mail"><input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus /></Campo>
        <Campo rotulo="Senha"><input type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required /></Campo>
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
        <Botao tipo="tinta" type="submit" disabled={indo}>{indo ? 'Entrando…' : 'Entrar'}</Botao>
        <p className="entrada__p">Esqueceu a senha? Peça um link novo a quem administra o painel.</p>
      </form>
    </Cartao>
  );
}

export function Primeiro({ pronto }: { pronto: () => void }) {
  const [f, setF] = useState({ codigo: '', nome: '', email: '', senha: '' });
  const m = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  const { erro, indo, enviar } = useEnvio(async () => { await api('primeiro', f); pronto(); });
  return (
    <Cartao titulo="Primeiro acesso" sub="Crie a conta de quem administra o painel. Depois você convida o resto da equipe.">
      <form onSubmit={enviar} className="form">
        <Campo rotulo="Código de ativação" dica="Foi entregue pelo Studio Marqo."><input value={f.codigo} onChange={m('codigo')} required autoFocus placeholder="XXXX-XXXX-XXXX" /></Campo>
        <Campo rotulo="Seu nome"><input value={f.nome} onChange={m('nome')} required /></Campo>
        <Campo rotulo="E-mail"><input type="email" autoComplete="username" value={f.email} onChange={m('email')} required /></Campo>
        <Campo rotulo="Senha" dica="Pelo menos 10 caracteres, com letras e números."><input type="password" autoComplete="new-password" value={f.senha} onChange={m('senha')} required minLength={10} /></Campo>
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
        <Botao tipo="tinta" type="submit" disabled={indo}>{indo ? 'Criando…' : 'Criar conta e entrar'}</Botao>
      </form>
    </Cartao>
  );
}

export function Convite({ token, pronto }: { token: string; pronto: () => void }) {
  const [c, setC] = useState<{ nome: string; email: string } | null | undefined>(undefined);
  const [senha, setSenha] = useState('');
  const [senha2, setSenha2] = useState('');
  useEffect(() => { api('convite', { token }).then((j) => setC(j.convite)).catch(() => setC(null)); }, [token]);
  const { erro, indo, enviar } = useEnvio(async () => {
    if (senha !== senha2) throw new Error('As duas senhas não são iguais.');
    await api('convite_aceitar', { token, senha });
    pronto();
  });
  if (c === undefined) return <div className="carregando">Carregando…</div>;
  if (!c) return <Cartao titulo="Link expirado" sub="Este link já foi usado ou passou de 7 dias. Peça um novo a quem administra o painel." ><a className="bt bt--claro" href="/portal/painel">Ir para a entrada</a></Cartao>;
  return (
    <Cartao titulo={`Olá, ${c.nome.split(' ')[0]}`} sub={<>Crie sua senha para entrar no painel com <b>{c.email}</b>.</>}>
      <form onSubmit={enviar} className="form">
        <Campo rotulo="Senha" dica="Pelo menos 10 caracteres, com letras e números."><input type="password" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} required minLength={10} autoFocus /></Campo>
        <Campo rotulo="Repita a senha"><input type="password" autoComplete="new-password" value={senha2} onChange={(e) => setSenha2(e.target.value)} required /></Campo>
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
        <Botao tipo="tinta" type="submit" disabled={indo}>{indo ? 'Salvando…' : 'Criar senha e entrar'}</Botao>
      </form>
    </Cartao>
  );
}
