// Peças de interface do painel.
import { useEffect, useRef, useState, type ReactNode } from 'react';

export const Icone = ({ n, t = 18 }: { n: string; t?: number }) => {
  const p: Record<string, ReactNode> = {
    inicio: <path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z" />,
    materias: <><rect x="4" y="3.5" width="16" height="17" rx="2" /><path d="M8 8h8M8 12h8M8 16h5" /></>,
    banners: <><rect x="3" y="5" width="18" height="10" rx="2" /><path d="M7 19h10" /></>,
    editorias: <><path d="M4 6h7v7H4zM13 6h7v4h-7zM13 12h7v7h-7zM4 15h7v4H4z" /></>,
    equipe: <><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0" /><circle cx="17" cy="9" r="2.5" /><path d="M15.5 14.2A4.5 4.5 0 0 1 21 18.5" /></>,
    sair: <><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" /><path d="M10 16l-4-4 4-4M6 12h10" /></>,
    mais: <path d="M12 5v14M5 12h14" />,
    olho: <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>,
    seta: <path d="M5 12h14M13 6l6 6-6 6" />,
    volta: <path d="M19 12H5M11 18l-6-6 6-6" />,
    lixo: <><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></>,
    link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
    imagem: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="m21 16-5-5-9 9" /></>,
    video: <><rect x="2.5" y="5.5" width="19" height="13" rx="3" /><path d="m10 9.5 4.5 2.5-4.5 2.5z" fill="currentColor" /></>,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    x: <path d="M6 6l12 12M18 6 6 18" />,
    ok: <path d="m5 12 5 5L20 7" />,
    copiar: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></>,
    grafico: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
    agenda: <><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
    baixar: <><path d="M12 4v11M7 10l5 5 5-5" /><path d="M5 20h14" /></>,
    curso: <><path d="M2.5 9 12 5l9.5 4-9.5 4z" /><path d="M6.5 11v5c3 2 8 2 11 0v-5" /></>,
    predio: <><rect x="5" y="3.5" width="14" height="17" rx="1.5" /><path d="M9 8h1M14 8h1M9 12h1M14 12h1M10.5 20.5v-4h3v4" /></>,
    chave: <><circle cx="8" cy="15" r="4" /><path d="m11 12 8-8M16 7l2 2" /></>,
  };
  return <svg className="ic" width={t} height={t} viewBox="0 0 24 24" aria-hidden="true">{p[n]}</svg>;
};

export function Botao({ tipo = 'claro', icone, children, ...r }: any) {
  return <button type="button" className={`bt bt--${tipo}`} {...r}>{icone && <Icone n={icone} />}{children}</button>;
}

export function Campo({ rotulo, dica, erro, children, conta }: { rotulo: string; dica?: ReactNode; erro?: string; children: ReactNode; conta?: ReactNode }) {
  return (
    <label className="campo">
      <span className="campo__r">{rotulo}{conta && <small className="campo__conta">{conta}</small>}</span>
      {children}
      {dica && <span className="campo__d">{dica}</span>}
      {erro && <span className="campo__e">{erro}</span>}
    </label>
  );
}

export function Aviso({ tipo = 'info', children }: { tipo?: 'info' | 'erro' | 'ok' | 'atencao'; children: ReactNode }) {
  return <div className={`aviso aviso--${tipo}`} role={tipo === 'erro' ? 'alert' : 'status'}>{children}</div>;
}

export function Modal({ titulo, aberto, fechar, children, largo }: { titulo: string; aberto: boolean; fechar: () => void; children: ReactNode; largo?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);
  return (
    <dialog ref={ref} className={`modal${largo ? ' modal--largo' : ''}`} onClose={fechar} onClick={(e) => { if (e.target === ref.current) fechar(); }}>
      <div className="modal__h"><h2>{titulo}</h2><button type="button" className="ib" onClick={fechar} aria-label="Fechar"><Icone n="x" /></button></div>
      <div className="modal__c">{aberto && children}</div>
    </dialog>
  );
}

let avisar: (t: string, tipo?: string) => void = () => {};
export const toast = (t: string, tipo = 'ok') => avisar(t, tipo);
export function Toasts() {
  const [l, setL] = useState<{ id: number; t: string; tipo: string }[]>([]);
  useEffect(() => {
    avisar = (t, tipo = 'ok') => {
      const id = Date.now() + Math.random();
      setL((x) => [...x, { id, t, tipo }]);
      setTimeout(() => setL((x) => x.filter((i) => i.id !== id)), 3800);
    };
  }, []);
  return <div className="toasts" aria-live="polite">{l.map((i) => <div key={i.id} className={`toast toast--${i.tipo}`}>{i.t}</div>)}</div>;
}

export const Luz = ({ nota, rotulo }: { nota: number | null | undefined; rotulo?: string }) => {
  const cor = nota == null ? 'neutro' : nota <= 40 ? 'ruim' : nota <= 70 ? 'medio' : 'bom';
  return <span className={`luz luz--${cor}`} title={rotulo ? `${rotulo}: ${nota ?? 'sem análise'}` : undefined}><i />{rotulo}</span>;
};

export function Vazio({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return <div className="vazio"><b>{titulo}</b>{children && <p>{children}</p>}</div>;
}

export async function copiar(t: string) {
  try { await navigator.clipboard.writeText(t); toast('Copiado'); } catch { toast('Não foi possível copiar. Selecione e copie.', 'erro'); }
}
