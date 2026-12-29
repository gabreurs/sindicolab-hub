<?php
// Portal SíndicoLab: núcleo (configuração, banco, utilitários).
// O banco é um SQLite FORA do public_html (/home/<conta>/portal-dados), para não sumir em nenhum envio de arquivos.
declare(strict_types=1);

require_once __DIR__ . '/compat.php';

const SITE = 'https://sindicolab.com';
const NOME = 'Portal SíndicoLab';
const SUBSTACK = 'https://substack.com/@sindicolab';
const YOUTUBE = 'https://www.youtube.com/@SindicoLab/videos';
const INSTAGRAM = 'https://instagram.com/sindicolab';
const LINKEDIN = 'https://linkedin.com/company/sindicolab';
const WHATSAPP = '5511960841033';
const QUERO1SINDICO = 'https://quero1sindico.com/';
const QUERO1SINDICO_CADASTRO = 'https://quero1sindico.com/cadastro';
const GRUPO_SINDICOS = 'https://chat.whatsapp.com/GTRh8zayKC22XNwjpzPU68';
const POR_PAGINA = 19;

function pasta_dados(): string {
    $env = getenv('PORTAL_DADOS');
    if ($env) return rtrim($env, '/\\');
    $raiz = rtrim($_SERVER['DOCUMENT_ROOT'] ?? dirname(__DIR__, 2), '/\\');
    return dirname($raiz) . DIRECTORY_SEPARATOR . 'portal-dados';
}

/** PDO quando o servidor tem pdo_sqlite; senão o adaptador da extensão sqlite3 (mesma interface). */
function db(): PDO|BancoSqlite3 {
    static $pdo = null;
    if ($pdo) return $pdo;
    $dir = pasta_dados();
    if (!is_dir($dir)) @mkdir($dir, 0750, true);
    $arq = $dir . DIRECTORY_SEPARATOR . 'portal.db';
    if (extension_loaded('pdo_sqlite') && !getenv('PORTAL_SEM_PDO')) {
        $pdo = new PDO('sqlite:' . $arq, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
    } else {
        require_once __DIR__ . '/sqlite3.php';
        $pdo = new BancoSqlite3($arq);
    }
    $pdo->exec('pragma busy_timeout = 4000; pragma journal_mode = wal; pragma foreign_keys = on; pragma synchronous = normal;');
    $pdo->exec(file_get_contents(__DIR__ . '/esquema.sql'));
    migrar($pdo);
    semear($pdo);
    ajustes($pdo);
    return $pdo;
}

function config(string $k, ?string $padrao = null): ?string {
    $v = q1('select v from config where k = ?', [$k]);
    return $v['v'] ?? $padrao;
}

/** Colunas novas em bancos que já existem (o create table if not exists não mexe em tabela pronta). */
function migrar($pdo): void {
    $colunas = fn(string $t) => array_column($pdo->query("pragma table_info($t)")->fetchAll(PDO::FETCH_ASSOC), 'name');
    if (!in_array('temas', $colunas('pecas'), true)) $pdo->exec("alter table pecas add column temas text not null default '[]'");
    $art = $colunas('artigos');
    foreach (['frase' => "text not null default ''", 'sinonimos' => "text not null default '[]'", 'seo_nota' => 'integer', 'leitura_nota' => 'integer', 'por' => 'text'] as $c => $tipo) {
        if (!in_array($c, $art, true)) $pdo->exec("alter table artigos add column $c $tipo");
    }
}

/** Ajustes de conteúdo que rodam uma vez só (marcados em config). */
function ajustes($pdo): void {
    // 03/12: o título da Focus Media tinha 153 caracteres e quebrava a abertura em 5 linhas. Só troca se ainda for o original;
    // a versão longa vira o título de SEO.
    if (!$pdo->query("select 1 from config where k = 'ajuste_titulos_1'")->fetch()) {
        $longo = 'Focus Media acelera no Brasil e coloca o mercado condominial no centro de uma nova disputa por atenção E o crescimento está acima de qualquer expectativa';
        $pdo->prepare("update artigos set titulo = ?, resumo = ?, seo_titulo = case when coalesce(seo_titulo, '') in ('', ?) then ? else seo_titulo end
            where slug = 'telas-elevadores-eletromidia' and titulo = ?")
            ->execute(['Focus Media acelera no Brasil e põe o condomínio no centro da disputa por atenção',
                'A maior empresa de mídia em elevadores do mundo chegou ao Brasil, e o crescimento está acima de qualquer expectativa.',
                $longo, 'Focus Media acelera no Brasil e põe o mercado condominial no centro da disputa por atenção', $longo]);
        $pdo->prepare("insert into config (k, v) values ('ajuste_titulos_1', ?)")->execute([date('c')]);
    }
    importar_portas($pdo);
    ajustar_seo($pdo);
    importar_reescritas($pdo);
    recolher_exemplos($pdo);
    importar_supabase($pdo);
    importar_contas($pdo);
    semear_materiais($pdo);
    somar_patrocinadores($pdo);
    tirar_mlg_e_damas($pdo);
}

/**
 * 29/12/2026: MLG e Damas e Reis deixam de patrocinar. Saem da faixa de logos e os banners deles ficam pausados.
 * Nada é apagado (relatórios continuam) e dá para religar pelo painel. Roda uma vez.
 */
function tirar_mlg_e_damas($pdo): void {
    if ($pdo->query("select 1 from config where k = 'mlg_damas_fora'")->fetch()) return;
    $pdo->beginTransaction();
    try {
        $pdo->prepare("insert into config (k, v) values ('mlg_damas_fora', ?)")->execute([date('c')]);
        $logo = $pdo->prepare('update apoiadores set ativo = 0 where nome = ?');
        $banner = $pdo->prepare("update campanhas set situacao = 'pausada' where anunciante_id in (select id from anunciantes where nome = ?)");
        foreach (['MLG', 'Damas e Reis da Limpeza'] as $nome) { $logo->execute([$nome]); $banner->execute([$nome]); }
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        error_log('[portal] mlg e damas: ' . $e->getMessage());
    }
}

/** Patrocinadores que entraram em 29/12/2026: somam aos que já estavam, uma vez só. Depois são do painel (Parceiros). */
function somar_patrocinadores($pdo): void {
    if ($pdo->query("select 1 from config where k = 'patrocinadores_29_12'")->fetch()) return;
    $novos = ['Condosoluções' => 'condosolucoes', 'Smart Predial' => 'smart-predial', 'NewSun Energy Group' => 'newsun', 'One' => 'one', 'RKB Engenharia' => 'rkb', 'LLZ Garantidora' => 'llz'];
    $pdo->beginTransaction();
    try {
        $pdo->prepare("insert into config (k, v) values ('patrocinadores_29_12', ?)")->execute([date('c')]);
        $ins = $pdo->prepare('insert into apoiadores (nome, logo, ordem) select ?, ?, (select coalesce(max(ordem), 0) + 1 from apoiadores) where not exists (select 1 from apoiadores where nome = ?)');
        foreach ($novos as $nome => $arq) $ins->execute([$nome, "/_portal/marcas/$arq.webp", $nome]);
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        error_log('[portal] patrocinadores: ' . $e->getMessage());
    }
}

/**
 * O que o /admin guardava no Supabase do Rafael (desligado; o endereço nem existe mais) vem do backup de 27/11:
 * portal-dados/supabase-27-11.json, que fica só no servidor porque tem nome e e-mail de clientes. Roda uma vez.
 */
function importar_supabase($pdo): void {
    $arq = pasta_dados() . DIRECTORY_SEPARATOR . 'supabase-27-11.json';
    if (!is_file($arq) || $pdo->query("select 1 from config where k = 'supabase_importado'")->fetch()) return;
    $d = json_decode(file_get_contents($arq), true);
    if (!is_array($d)) return;
    $ins = $pdo->prepare('insert or ignore into registros (colecao, id, dados, ordem, atualizado) values (?, ?, ?, ?, ?)');
    $pdo->beginTransaction();
    try {
        foreach ($d as $col => $linhas) foreach ($linhas as $i => $r) {
            if (empty($r['id']) || str_starts_with((string)$col, '_')) continue;
            $ins->execute([$col, (string)$r['id'], json_encode($r, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), (int)($r['sort_order'] ?? $i), date('c')]);
        }
        $pdo->prepare("insert into config (k, v) values ('supabase_importado', ?)")->execute([date('c')]);
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        error_log('[portal] supabase: ' . $e->getMessage());
    }
}

/** Contas da Academy (e-mail e senha em bcrypt) vindas do mesmo backup; roda uma vez, à parte, porque o resto já entrou. */
function importar_contas($pdo): void {
    $arq = pasta_dados() . DIRECTORY_SEPARATOR . 'supabase-27-11.json';
    if (!is_file($arq) || $pdo->query("select 1 from config where k = 'contas_importadas'")->fetch()) return;
    $d = json_decode(file_get_contents($arq), true);
    if (!isset($d['_contas'])) return;
    $ins = $pdo->prepare('insert or ignore into acad_contas (id, email, senha, criado) values (?, ?, ?, ?)');
    foreach ($d['_contas'] as $c) $ins->execute([$c['id'], strtolower($c['email']), $c['senha'], $c['criado'] ?: date('c')]);
    $pdo->prepare("insert into config (k, v) values ('contas_importadas', ?)")->execute([date('c')]);
}

/** Materiais gratuitos do SíndicoLab (12/2026): entram uma vez no painel (Site > Materiais); depois são do painel. */
function semear_materiais($pdo): void {
    $arq = __DIR__ . '/materiais-semente.json';
    if (!is_file($arq)) return;
    $assin = md5_file($arq);
    $v = $pdo->query("select v from config where k = 'materiais_semente'")->fetch();
    if ($v && $v['v'] === $assin) return;
    $ja = [];
    foreach ($pdo->query("select id, dados from registros where colecao = 'materiais'")->fetchAll() as $r) { $ja[$r['id']] = 1; $ja[json_decode($r['dados'], true)['slug'] ?? ''] = 1; }
    $ins = $pdo->prepare("insert into registros (colecao, id, dados, ordem, atualizado) values ('materiais', ?, ?, ?, ?)");
    foreach (json_decode(file_get_contents($arq), true) ?: [] as $m) {
        if (isset($ja[$m['id']]) || isset($ja[$m['slug']])) continue;
        $ins->execute([$m['id'], json_encode($m + ['created_at' => date('c'), 'updated_at' => date('c')], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), (int)$m['sort_order'], date('c')]);
    }
    $pdo->prepare("insert into config (k, v) values ('materiais_semente', ?) on conflict(k) do update set v = excluded.v")->execute([$assin]);
}

/** Registros de uma coleção (o que era do /admin), já decodificados, na ordem. */
function registros(string $col): array {
    return array_map(fn($r) => json_decode($r['dados'], true) + ['id' => $r['id']], q('select id, dados from registros where colecao = ? order by ordem, id', [$col]));
}

/**
 * 04/12: as matérias importadas nunca passaram pelo editor, então não tinham frase-chave, título SEO, descrição nem nota.
 * seo-ajuste.json traz isso por slug (notas calculadas com a mesma análise do editor). Só preenche matéria sem frase-chave,
 * e a nota só entra se o texto ainda for o mesmo que foi analisado; o que já foi mexido no painel fica como está.
 */
function ajustar_seo($pdo): void {
    $arq = __DIR__ . '/seo-ajuste.json';
    if (!is_file($arq)) return;
    $assin = md5_file($arq);
    $v = $pdo->query("select v from config where k = 'seo_ajuste'")->fetch();
    if ($v && $v['v'] === $assin) return;
    $dados = json_decode(file_get_contents($arq), true) ?: [];
    $sel = $pdo->prepare("select id, html from artigos where slug = ? and coalesce(frase, '') = ''");
    $upd = $pdo->prepare('update artigos set frase = ?, seo_titulo = ?, seo_desc = ? where id = ?');
    $nota = $pdo->prepare('update artigos set seo_nota = ?, leitura_nota = ? where id = ?');
    $pdo->beginTransaction();
    try {
        foreach ($dados as $slug => $d) {
            $sel->execute([$slug]);
            if (!($a = $sel->fetch())) continue;
            $upd->execute([$d['frase'], $d['seo_titulo'], $d['seo_desc'], $a['id']]);
            if (md5((string)$a['html']) === $d['html_md5']) $nota->execute([$d['seo_nota'], $d['leitura_nota'], $a['id']]);
        }
        $pdo->prepare("insert into config (k, v) values ('seo_ajuste', ?) on conflict(k) do update set v = excluded.v")->execute([$assin]);
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        error_log('[portal] seo: ' . $e->getMessage());
    }
}

/**
 * Respostas permanentes do método Portas de Entrada: cada arquivo de app/portas vira uma matéria (origem 'portas'),
 * publicada pela Redação. Só entra o que ainda não existe (pelo slug); depois disso a matéria é do painel, e editar lá
 * não é desfeito por aqui. O cabeçalho de cada arquivo é um comentário com "chave: valor".
 * app/portas/_calendario.json ({"slug": "ISO 8601"}) diz quando cada resposta entra no ar; sem data no calendário, entra na hora.
 */
function importar_portas($pdo): void {
    $arqs = glob(__DIR__ . '/portas/*.html') ?: [];
    if (!$arqs) return;
    sort($arqs);
    $assin = md5(implode('|', array_map('basename', $arqs)));
    $v = $pdo->query("select v from config where k = 'portas_arquivos'")->fetch();
    if ($v && $v['v'] === $assin) return;
    $cat = $pdo->query('select slug, id from categorias')->fetchAll(PDO::FETCH_KEY_PAIR);
    $aut = $pdo->query("select id from autores where slug = 'redacao-sindicolab'")->fetch()['id'] ?? null;
    $tem = $pdo->prepare('select 1 from artigos where slug = ?');
    $ins = $pdo->prepare("insert into artigos (slug, titulo, resumo, html, categoria_id, autor_id, estado, publicado_em, atualizado_em, seo_titulo, seo_desc, frase, origem)
        values (?, ?, ?, ?, ?, ?, 'publicado', ?, ?, ?, ?, ?, 'portas')");
    $cal = [];
    if (is_file($c = __DIR__ . '/portas/_calendario.json')) {
        $cal = json_decode((string)file_get_contents($c), true);
        // calendário quebrado não pode pôr tudo no ar de uma vez: não importa nada até ele voltar a ser lido
        if (!is_array($cal)) { error_log('[portal] portas: _calendario.json ilegível'); return; }
    }
    $pdo->beginTransaction();
    try {
        $base = time();
        foreach ($arqs as $i => $f) {
            if (!($peca = ler_peca($f))) continue;
            [$h, $corpo] = $peca;
            $slug = basename($f, '.html');
            $tem->execute([$slug]);
            if ($tem->fetch() || empty($h['titulo'])) continue;
            // date('c') no fuso do servidor: as listas comparam publicado_em como texto
            $t = isset($cal[$slug]) ? strtotime((string)$cal[$slug]) : false;
            if (isset($cal[$slug]) && $t === false) continue;
            $quando = date('c', $t ?: $base - $i * 60);
            $ins->execute([$slug, $h['titulo'], $h['resumo'] ?? '', $corpo, $cat[$h['categoria'] ?? ''] ?? null, $aut, $quando, $quando,
                $h['seo_titulo'] ?? null, $h['seo_desc'] ?? null, $h['frase'] ?? '']);
        }
        $pdo->prepare("insert into config (k, v) values ('portas_arquivos', ?) on conflict(k) do update set v = excluded.v")->execute([$assin]);
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        error_log('[portal] portas: ' . $e->getMessage());
    }
}

/** Arquivo de matéria: comentário com "chave: valor" e, depois dele, o corpo em HTML. Devolve [cabeçalho, corpo] ou null. */
function ler_peca(string $arq): ?array {
    if (!preg_match('#^\s*<!--(.*?)-->(.*)$#s', preg_replace('/^\xEF\xBB\xBF/', '', (string)file_get_contents($arq)), $m)) return null;
    $h = [];
    foreach (preg_split('/\R/', trim($m[1])) as $l) if (preg_match('/^(\w+):\s*(.+)$/u', trim($l), $k)) $h[$k[1]] = trim($k[2]);
    return [$h, trim($m[2])];
}

/** md5 do texto de cada matéria como veio na carga inicial: igual a ele = ninguém mexeu no painel. */
function md5_da_semente(): array {
    static $r = null;
    if ($r === null) {
        $r = [];
        foreach (json_decode((string)file_get_contents(__DIR__ . '/semente.json'), true)['artigos'] ?? [] as $a) $r[$a['slug']] = md5((string)$a['html']);
    }
    return $r;
}

/**
 * Matérias de exemplo reescritas (app/reescritas/SLUG.html). Cada slug é tratado uma vez só (config 'reescrita:SLUG'):
 * troca o texto apenas se a matéria ainda for o exemplo intacto; o que foi editado no painel fica como está, e uma edição
 * futura nunca é desfeita. A versão antiga vai para o histórico da matéria.
 */
function importar_reescritas($pdo): void {
    $arqs = glob(__DIR__ . '/reescritas/*.html') ?: [];
    if (!$arqs) return;
    $feitos = array_flip(array_column($pdo->query("select k from config where k like 'reescrita:%'")->fetchAll(), 'k'));
    $arqs = array_filter($arqs, fn($f) => !isset($feitos['reescrita:' . basename($f, '.html')]));
    if (!$arqs) return;
    $sel = $pdo->prepare('select * from artigos where slug = ?');
    $feito = $pdo->prepare('select 1 from config where k = ?');
    $marca = $pdo->prepare('insert into config (k, v) values (?, ?)');
    $guarda = $pdo->prepare('insert into revisoes (artigo_id, quando, por, tipo, dados) values (?, ?, ?, ?, ?)');
    $pdo->beginTransaction();
    try {
        $aut = $pdo->query("select id from autores where slug = 'redacao-sindicolab'")->fetch()['id'] ?? null;
        $agora = date('c');
        foreach ($arqs as $f) {
            $slug = basename($f, '.html');
            $feito->execute(['reescrita:' . $slug]);
            if ($feito->fetch()) continue; // outra visita fez enquanto esta esperava o banco
            $sel->execute([$slug]);
            $a = $sel->fetch();
            $peca = ler_peca($f);
            // sem a matéria, ou arquivo incompleto: tenta de novo numa próxima visita
            if (!$a || !$peca || empty($peca[0]['titulo']) || $peca[1] === '') continue;
            [$h, $corpo] = $peca;
            $intacta = $a['origem'] === 'exemplo' && md5((string)$a['html']) === (md5_da_semente()[$slug] ?? '');
            if ($intacta) {
                $antes = array_intersect_key($a, array_flip(['titulo', 'resumo', 'html', 'slug', 'capa', 'capa_alt', 'categoria_id', 'autor_id', 'estado', 'publicado_em', 'seo_titulo', 'seo_desc', 'frase', 'sinonimos', 'destaque']));
                $guarda->execute([$a['id'], $agora, 'Site (reescrita)', 'salvou', json_encode($antes, JSON_UNESCAPED_UNICODE)]);
                $pdo->prepare("update artigos set titulo = ?, resumo = ?, html = ?, frase = ?, seo_titulo = ?, seo_desc = ?, capa_alt = ?, autor_id = ?, origem = 'site',
                    atualizado_em = ?, seo_nota = null, leitura_nota = null, views_importadas = 0 where id = ?")
                    ->execute([$h['titulo'], $h['resumo'] ?? $a['resumo'], $corpo, $h['frase'] ?? '', $h['seo_titulo'] ?? null, $h['seo_desc'] ?? null,
                        $h['capa_alt'] ?? $a['capa_alt'], $aut ?? $a['autor_id'], $agora, $a['id']]);
            }
            $marca->execute(['reescrita:' . $slug, ($intacta ? 'aplicada ' : 'mantida a do painel ') . $agora]);
        }
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        error_log('[portal] reescritas: ' . $e->getMessage());
    }
}

/** Dois exemplos citam dados inventados: saem do ar (viram rascunho) se ainda forem o texto original. Roda uma vez. */
function recolher_exemplos($pdo): void {
    if ($pdo->query("select 1 from config where k = 'recolher_exemplos_1'")->fetch()) return;
    $pdo->beginTransaction();
    try {
        $sel = $pdo->prepare("select id, html from artigos where slug = ? and origem = 'exemplo'");
        $upd = $pdo->prepare("update artigos set estado = 'rascunho', destaque = 0, atualizado_em = ? where id = ?");
        foreach (['novo-perfil-sindico-2026', 'inadimplencia-recua-terceiro-mes'] as $slug) {
            $sel->execute([$slug]);
            if (($a = $sel->fetch()) && md5((string)$a['html']) === (md5_da_semente()[$slug] ?? '')) $upd->execute([date('c'), $a['id']]);
        }
        $pdo->prepare("insert or ignore into config (k, v) values ('recolher_exemplos_1', ?)")->execute([date('c')]);
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        error_log('[portal] recolher: ' . $e->getMessage());
    }
}

/** Primeira vez: carrega as matérias que estavam no Supabase (semente.json) e os anúncios que já estavam no ar. */
function semear($pdo): void {
    if ($pdo->query("select 1 from config where k = 'semeado'")->fetch()) return;
    $s = json_decode(file_get_contents(__DIR__ . '/semente.json'), true);
    $pdo->beginTransaction();
    try {
        $agora = date('c');
        foreach ($s['categorias'] as $i => $c) {
            $pdo->prepare('insert into categorias (slug, nome, cor, ordem) values (?, ?, ?, ?)')->execute([$c['slug'], $c['nome'], $c['cor'], $i]);
        }
        foreach ($s['autores'] as $a) {
            $pdo->prepare('insert into autores (slug, nome) values (?, ?)')->execute([$a['slug'], $a['nome']]);
        }
        $cat = $pdo->query('select slug, id from categorias')->fetchAll(PDO::FETCH_KEY_PAIR);
        $aut = $pdo->query('select slug, id from autores')->fetchAll(PDO::FETCH_KEY_PAIR);
        $ins = $pdo->prepare('insert into artigos (slug, titulo, resumo, html, capa, capa_alt, categoria_id, autor_id, estado, publicado_em, atualizado_em, seo_titulo, seo_desc, origem, views_importadas, destaque)
            values (?, ?, ?, ?, ?, ?, ?, ?, \'publicado\', ?, ?, ?, ?, ?, ?, ?)');
        foreach ($s['artigos'] as $a) {
            $quando = $a['publicado_em'] ? date('c', strtotime($a['publicado_em'])) : $agora;
            $ins->execute([$a['slug'], $a['titulo'], $a['resumo'], $a['html'], $a['capa'], $a['capa_alt'], $cat[$a['categoria']] ?? null, $aut[$a['autor']] ?? null,
                $quando, $quando, $a['seo_titulo'], $a['seo_desc'], $a['origem'], $a['views_importadas'], $a['destaque'] ?? 0]);
        }
        require_once __DIR__ . '/anuncios.php';
        semear_anuncios($pdo);
        $pdo->prepare("insert into config (k, v) values ('semeado', ?)")->execute([$agora]);
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }
}

function q(string $sql, array $p = []): array { $st = db()->prepare($sql); $st->execute($p); return $st->fetchAll(); }
function q1(string $sql, array $p = []): ?array { $st = db()->prepare($sql); $st->execute($p); $r = $st->fetch(); return $r ?: null; }
function run(string $sql, array $p = []): int { $st = db()->prepare($sql); $st->execute($p); return $st->rowCount(); }

function e(?string $v): string { return htmlspecialchars((string)$v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function hoje(): string { return (new DateTimeImmutable('now', new DateTimeZone('America/Sao_Paulo')))->format('Y-m-d'); }

const MESES = ['', 'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const MESES_C = ['', 'jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

function dt(?string $iso): ?DateTimeImmutable {
    if (!$iso) return null;
    try { return (new DateTimeImmutable($iso))->setTimezone(new DateTimeZone('America/Sao_Paulo')); } catch (Throwable) { return null; }
}
function data_longa(?string $iso): string { $d = dt($iso); return $d ? $d->format('j') . ' de ' . MESES[(int)$d->format('n')] . ' de ' . $d->format('Y') : ''; }
function data_curta(?string $iso): string { $d = dt($iso); return $d ? $d->format('d') . ' ' . MESES_C[(int)$d->format('n')] . ' ' . $d->format('Y') : ''; }
function hoje_extenso(): string {
    $d = new DateTimeImmutable('now', new DateTimeZone('America/Sao_Paulo'));
    return ucfirst(DIAS[(int)$d->format('w')]) . ', ' . $d->format('j') . ' de ' . MESES[(int)$d->format('n')] . ' de ' . $d->format('Y');
}
/** "há 3 h", "ontem", "24 nov 2026". */
function quando(?string $iso): string {
    $d = dt($iso); if (!$d) return '';
    $s = time() - $d->getTimestamp();
    if ($s < 0) return data_curta($iso);
    if ($s < 3600) return 'há ' . max(1, intdiv($s, 60)) . ' min';
    if ($s < 86400) return 'há ' . intdiv($s, 3600) . ' h';
    if ($s < 172800) return 'ontem';
    if ($s < 7 * 86400) return 'há ' . intdiv($s, 86400) . ' dias';
    return data_curta($iso);
}
function minutos_leitura(string $html): int {
    $palavras = preg_split('/\s+/u', trim(html_entity_decode(strip_tags($html), ENT_QUOTES, 'UTF-8')), -1, PREG_SPLIT_NO_EMPTY);
    return max(1, (int)round(count($palavras) / 200));
}

function wa(string $msg): string { return 'https://wa.me/' . WHATSAPP . '?text=' . rawurlencode($msg); }

function ic(string $id, string $cls = 'ic'): string { return '<svg class="' . $cls . '" aria-hidden="true"><use href="#i-' . $id . '"/></svg>'; }

/** Endereço de versão dos arquivos estáticos (o servidor guarda CSS/JS por 1 ano). */
function v(string $arq): string {
    $f = dirname(__DIR__) . '/assets/' . $arq;
    return '/_portal/assets/' . $arq . '?v=' . (is_file($f) ? substr(md5_file($f), 0, 8) : '0');
}

/** Limpeza do HTML das matérias: só tags de texto; iframes só do YouTube/Vimeo. */
function limpar_html(string $html): string {
    if (trim($html) === '') return '';
    if (!class_exists('DOMDocument')) return limpar_html_simples($html);
    $doc = new DOMDocument();
    libxml_use_internal_errors(true);
    $doc->loadHTML('<?xml encoding="utf-8"?><div id="r">' . $html . '</div>', LIBXML_HTML_NOIMPLIED | LIBXML_HTML_NODEFDTD);
    libxml_clear_errors();
    $ok = ['p', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'strong', 'b', 'em', 'i', 'a', 'blockquote', 'figure', 'figcaption', 'img', 'br', 'hr', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'iframe', 'div', 'span', 'sup', 'sub'];
    $xp = new DOMXPath($doc);
    foreach (iterator_to_array($xp->query('//*[@id="r"]//*')) as $n) {
        /** @var DOMElement $n */
        $tag = strtolower($n->nodeName);
        if (!in_array($tag, $ok, true)) { $n->parentNode?->removeChild($n); continue; }
        foreach (iterator_to_array($n->attributes) as $at) {
            $an = strtolower($at->name);
            $keep = ['a' => ['href', 'title'], 'img' => ['src', 'alt', 'width', 'height'], 'iframe' => ['src', 'title', 'allow'], 'td' => ['colspan', 'rowspan'], 'th' => ['colspan', 'rowspan']][$tag] ?? [];
            if (!in_array($an, $keep, true) || preg_match('/^\s*javascript:/i', $at->value)) $n->removeAttribute($at->name);
        }
        if ($tag === 'iframe') {
            if (!preg_match('#^https://(www\.)?(youtube\.com|youtube-nocookie\.com|player\.vimeo\.com)/#', $n->getAttribute('src'))) { $n->parentNode?->removeChild($n); continue; }
            $n->setAttribute('loading', 'lazy'); $n->setAttribute('allowfullscreen', '');
        }
        if ($tag === 'img') { $n->setAttribute('loading', 'lazy'); $n->setAttribute('decoding', 'async'); }
        if ($tag === 'a' && preg_match('#^https?://#', $n->getAttribute('href')) && !str_starts_with($n->getAttribute('href'), SITE)) {
            $n->setAttribute('target', '_blank'); $n->setAttribute('rel', 'noopener');
        }
    }
    $r = $doc->getElementById('r');
    $out = '';
    foreach ($r->childNodes as $c) $out .= $doc->saveHTML($c);
    return $out;
}

/** Mesma limpeza sem a extensão DOM: só tags de texto, sem atributos perigosos, iframe só do YouTube/Vimeo. */
function limpar_html_simples(string $html): string {
    $html = preg_replace('#<(script|style|object|embed|form|noscript|svg|math)\b.*?</\1>#is', '', $html);
    $html = preg_replace_callback('#<iframe\b[^>]*>.*?</iframe>#is', fn($m) => preg_match('#src=["\']https://(www\.)?(youtube\.com|youtube-nocookie\.com|player\.vimeo\.com)/[^"\']+["\']#i', $m[0], $s)
        ? '<iframe ' . $s[0] . ' loading="lazy" allowfullscreen></iframe>' : '', $html);
    $html = strip_tags($html, ['p', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'strong', 'b', 'em', 'i', 'a', 'blockquote', 'figure', 'figcaption', 'img', 'br', 'hr', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'iframe', 'div', 'span', 'sup', 'sub']);
    $html = preg_replace('#\s(on\w+|style|class|id)\s*=\s*("[^"]*"|\'[^\']*\'|[^\s>]+)#i', '', $html);
    $html = preg_replace('#(href|src)\s*=\s*(["\'])\s*javascript:[^"\']*\2#i', '$1="#"', $html);
    $html = preg_replace('#<img\b#i', '<img loading="lazy" decoding="async"', $html);
    return preg_replace('#<a\s+href="(https?://(?!(?:www\.)?sindicolab\.com)[^"]+)"#i', '<a target="_blank" rel="noopener" href="$1"', $html);
}

function nao_encontrado(): never {
    http_response_code(404);
    require __DIR__ . '/paginas/404.php';
    exit;
}
function redirecionar(string $para, int $cod = 301): never {
    header('Location: ' . $para, true, $cod);
    exit;
}
