/**
 * Ponto único de acesso a dados. Escolha pela variável VITE_DADOS no build:
 * - "php" (padrão): servidor do SíndicoLab (/portal/academy/api, PHP + SQLite). É o que está no ar desde 12/2026,
 *   porque o Supabase do Rafael foi desligado.
 * - "supabase": volta ao Supabase (precisa de VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY). Antes, exportar os
 *   dados do painel para as tabelas de mesmo nome.
 * - "exemplo": dados de exemplo em memória (prévia local sem servidor).
 * Os três atendem ao mesmo formato; nenhum componente muda.
 */
import { createClient } from "@supabase/supabase-js";
import { mockClient } from "@/services/db/mockClient";
import { phpClient } from "./phpClient";

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const anonKey = (
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ??
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)
)?.trim();
const modo = ((import.meta.env.VITE_DADOS as string | undefined)?.trim() || "php") as "php" | "supabase" | "exemplo";

export const supabase = (
  modo === "supabase" && url && anonKey
    ? createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
    : modo === "exemplo"
      ? mockClient
      : phpClient
) as typeof mockClient;

/** true quando os dados vêm de exemplos em memória (sem servidor). */
export const IS_MOCK_DATA = modo === "exemplo";
