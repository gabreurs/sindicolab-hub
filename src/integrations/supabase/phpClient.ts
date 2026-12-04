/**
 * Cliente de dados do servidor do SíndicoLab (PHP + SQLite), no MESMO formato do cliente do Supabase.
 *
 * O Supabase do Rafael foi desligado em 11/2026. Em vez de reescrever a Academy, este cliente atende às mesmas chamadas
 * (from/select/eq/in/order/insert/update/upsert/delete, auth, rpc, functions) e as resolve em /portal/academy/api,
 * onde ficam as regras de acesso que no Supabase eram o RLS.
 *
 * Para voltar ao Supabase: definir VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no build (client.ts escolhe sozinho) e
 * exportar os dados do painel para as tabelas de mesmo nome. Nenhum componente muda.
 */
import type { AuthChangeEvent, Session, User } from "@/services/db/types";

type Resp = { data: any; error: { message: string; code?: string | null; context?: any } | null; count: number | null };
const API = "/portal/academy/api";

async function chamar(corpo: Record<string, unknown>): Promise<any> {
  const r = await fetch(API, {
    method: "POST",
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", "X-Academy": "1" },
    body: JSON.stringify(corpo),
  });
  let j: any = null;
  try { j = await r.json(); } catch { /* resposta vazia */ }
  if (!r.ok || j?.error) {
    const e = j?.error;
    const message = typeof e === "string" ? (j?.message ?? e) : (e?.message ?? "Não foi possível falar com o servidor.");
    // mesmo formato do erro de edge function do Supabase: o corpo fica em context.json()
    throw Object.assign(new Error(message), { code: e?.code ?? null, status: r.status, corpo: j });
  }
  return j;
}

class Query implements PromiseLike<Resp> {
  private filtros: [string, string, unknown][] = [];
  private op: "select" | "insert" | "update" | "upsert" | "delete" = "select";
  private dados: unknown = null;
  private colunas = "*";
  private ordem: [string, boolean][] = [];
  private limite: number | null = null;
  private contar = false;
  private head = false;
  private unico: "nao" | "talvez" | "um" = "nao";
  private retorna = false;
  private conflito = "id";

  constructor(private tabela: string) {}

  select(colunas = "*", opts?: { count?: string; head?: boolean }) {
    if (this.op === "select") this.colunas = colunas; else this.retorna = true;
    if (opts?.count) this.contar = true;
    if (opts?.head) this.head = true;
    return this;
  }
  insert(d: unknown) { this.op = "insert"; this.dados = d; return this; }
  update(d: unknown) { this.op = "update"; this.dados = d; return this; }
  delete() { this.op = "delete"; return this; }
  upsert(d: unknown, opts?: { onConflict?: string }) { this.op = "upsert"; this.dados = d; if (opts?.onConflict) this.conflito = opts.onConflict; return this; }
  eq(c: string, v: unknown) { this.filtros.push([c, "eq", v]); return this; }
  neq(c: string, v: unknown) { this.filtros.push([c, "neq", v]); return this; }
  is(c: string, v: unknown) { this.filtros.push([c, "is", v]); return this; }
  in(c: string, v: unknown[]) { this.filtros.push([c, "in", v]); return this; }
  not(c: string, _op: string, v: unknown) { this.filtros.push([c, "not", v]); return this; }
  order(c: string, opts?: { ascending?: boolean }) { this.ordem.push([c, opts?.ascending !== false]); return this; }
  limit(n: number) { this.limite = n; return this; }
  maybeSingle() { this.unico = "talvez"; return this; }
  single() { this.unico = "um"; return this; }

  private async rodar(): Promise<Resp> {
    try {
      const j = await chamar({
        acao: "consulta", tabela: this.tabela, op: this.op, colunas: this.colunas, filtros: this.filtros, ordem: this.ordem,
        limite: this.limite, contar: this.contar, head: this.head, dados: this.dados, conflito: this.conflito,
        retorna: this.retorna || this.unico !== "nao",
      });
      let data = j.data;
      if (this.unico !== "nao" && Array.isArray(data)) {
        if (this.unico === "um" && data.length !== 1) return { data: null, error: { message: "Nenhum registro encontrado." }, count: null };
        data = data[0] ?? null;
      }
      return { data, error: null, count: j.count ?? null };
    } catch (e: any) {
      return { data: null, error: { message: e.message, code: e.code }, count: null };
    }
  }
  then<A = Resp, B = never>(ok?: ((v: Resp) => A | PromiseLike<A>) | null, nao?: ((r: any) => B | PromiseLike<B>) | null): PromiseLike<A | B> {
    return this.rodar().then(ok, nao);
  }
}

/* ------------------------------- auth ------------------------------- */
type Ouvinte = (event: AuthChangeEvent | "PASSWORD_RECOVERY", session: Session | null) => void;
const ouvintes = new Set<Ouvinte>();
let sessao: Session | null = null;
let inicial: Promise<void> | null = null;

const avisar = (ev: AuthChangeEvent | "PASSWORD_RECOVERY") => ouvintes.forEach((o) => o(ev, sessao));

/** Na primeira chamada: troca o link do e-mail (?token=) por sessão, ou lê a sessão do cookie. */
function iniciar() {
  if (inicial) return inicial;
  inicial = (async () => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    const token = url.searchParams.get("token");
    if (token && url.pathname.startsWith("/academy/definir-senha")) {
      url.searchParams.delete("token");
      history.replaceState(null, "", url.pathname + url.search + url.hash);
      try {
        const j = await chamar({ acao: "token", token });
        sessao = j.session;
        setTimeout(() => avisar(j.evento ?? "SIGNED_IN"), 0);
        return;
      } catch {
        history.replaceState(null, "", url.pathname + "#error=expired");
      }
    }
    try { sessao = (await chamar({ acao: "sessao" })).session ?? null; } catch { sessao = null; }
  })();
  return inicial;
}

const erroDe = (e: any) => ({ message: e?.message ?? "Erro", code: e?.code ?? null });

const auth = {
  async getSession() { await iniciar(); return { data: { session: sessao }, error: null }; },
  async getUser() { await iniciar(); return { data: { user: (sessao?.user ?? null) as User | null }, error: null }; },
  onAuthStateChange(cb: Ouvinte) {
    ouvintes.add(cb);
    void iniciar().then(() => cb("INITIAL_SESSION", sessao));
    return { data: { subscription: { unsubscribe: () => ouvintes.delete(cb) } } };
  },
  async signInWithPassword({ email, password }: { email: string; password: string }) {
    try {
      sessao = (await chamar({ acao: "entrar", email, password })).session;
      avisar("SIGNED_IN");
      return { data: { session: sessao, user: sessao!.user }, error: null };
    } catch (e) { return { data: { session: null, user: null }, error: erroDe(e) }; }
  },
  async signUp({ email, password, options }: { email: string; password: string; options?: any }) {
    try {
      sessao = (await chamar({ acao: "cadastrar", email, password, full_name: options?.data?.full_name })).session;
      avisar("SIGNED_IN");
      return { data: { session: sessao, user: sessao!.user }, error: null };
    } catch (e) { return { data: { session: null, user: null }, error: erroDe(e) }; }
  },
  async signOut() {
    await chamar({ acao: "sair" }).catch(() => {});
    sessao = null;
    avisar("SIGNED_OUT");
    return { error: null };
  },
  async updateUser({ password }: { password?: string }) {
    try {
      const j = await chamar({ acao: "senha", password });
      avisar("USER_UPDATED");
      return { data: { user: j.user as User }, error: null };
    } catch (e) { return { data: { user: null }, error: erroDe(e) }; }
  },
  async resetPasswordForEmail(email: string, _opts?: { redirectTo?: string }) {
    try { await chamar({ acao: "recuperar", email }); return { data: {}, error: null }; } catch (e) { return { data: null, error: erroDe(e) }; }
  },
};

function rpc(nome: string, args: Record<string, unknown> = {}) {
  const p = chamar({ acao: "rpc", nome, args }).then((j) => ({ data: j.data, error: null, count: null }), (e) => ({ data: null, error: erroDe(e), count: null }));
  return {
    maybeSingle: async () => { const r = await p; return { ...r, data: Array.isArray(r.data) ? (r.data[0] ?? null) : r.data }; },
    single: async () => { const r = await p; return { ...r, data: Array.isArray(r.data) ? (r.data[0] ?? null) : r.data }; },
    then: (ok: any, nao?: any) => p.then(ok, nao),
  };
}

/* storage: o arquivo vai em base64 (o firewall do servidor recusa envio binário) e volta com o endereço público */
const enviados = new Map<string, string>();
const storage = {
  from: (_bucket: string) => ({
    async upload(caminho: string, arquivo: Blob) {
      try {
        const dados = await new Promise<string>((ok, nao) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result)); fr.onerror = nao; fr.readAsDataURL(arquivo); });
        const j = await chamar({ acao: "arquivo", dados });
        enviados.set(caminho, j.url);
        return { data: { path: caminho }, error: null };
      } catch (e) { return { data: null, error: erroDe(e) }; }
    },
    getPublicUrl: (caminho: string) => ({ data: { publicUrl: enviados.get(caminho) ?? caminho } }),
  }),
};

export const phpClient = {
  from: (tabela: string) => new Query(tabela),
  storage,
  auth,
  rpc,
  functions: {
    async invoke(nome: string, opts?: { body?: Record<string, unknown> }) {
      if (nome !== "invite-user") return { data: null, error: { message: `Função ${nome} não existe.` } };
      try { return { data: await chamar({ acao: "convidar", body: opts?.body ?? {} }), error: null }; }
      catch (e: any) {
        const corpo = e.corpo ?? {};
        return { data: null, error: { message: e.message, context: { json: async () => corpo } } };
      }
    },
  },
  channel: () => ({ on: () => ({ subscribe: () => ({ unsubscribe: () => {} }) }), subscribe: () => ({ unsubscribe: () => {} }) }),
  removeChannel: () => {},
};
