<?php
// Leitura das matérias para as páginas públicas.
declare(strict_types=1);

const SEL = "select a.id, a.slug, a.titulo, a.resumo, a.capa, a.capa_alt, a.publicado_em, a.atualizado_em, a.destaque, a.origem,
  c.slug cat_slug, c.nome cat_nome, c.cor cat_cor, u.slug aut_slug, u.nome aut_nome
  from artigos a left join categorias c on c.id = a.categoria_id left join autores u on u.id = a.autor_id";
const PUB = "a.estado = 'publicado' and a.publicado_em <= ?";

function agora_iso(): string { return date('c'); }

/**
 * Ordem das listas. As respostas permanentes (Portas de Entrada, origem 'portas') entram atrás das notícias enquanto a
 * config 'portas_atras' for 1: as matérias que estão no topo continuam no topo e as notícias novas entram acima delas.
 * Com 'portas_atras' = 0 tudo volta a ser só por data.
 */
function ordem(): string {
    static $o = null;
    return $o ??= (config('portas_atras', '1') === '1' ? "(a.origem = 'portas'), " : '') . 'a.publicado_em desc';
}
function recentes(int $n = 30, int $offset = 0): array {
    return q(SEL . ' where ' . PUB . ' order by ' . ordem() . ' limit ? offset ?', [agora_iso(), $n, $offset]);
}
/** Só notícias (sem as respostas permanentes): abertura, feed e "atualizado em". */
function noticias(int $n = 30, int $offset = 0): array {
    return q(SEL . ' where ' . PUB . " and a.origem <> 'portas' order by a.publicado_em desc limit ? offset ?", [agora_iso(), $n, $offset]);
}
/** Respostas permanentes, por editoria quando $cat vier. */
function respostas(int $n = 200, ?string $cat = null): array {
    return q(SEL . ' where ' . PUB . " and a.origem = 'portas'" . ($cat ? ' and c.slug = ?' : '') . ' order by c.ordem, a.titulo limit ?',
        array_merge([agora_iso()], $cat ? [$cat] : [], [$n]));
}
function total_publicados(string $onde = '1', array $p = []): int {
    return (int)(q1("select count(*) n from artigos a left join categorias c on c.id = a.categoria_id left join autores u on u.id = a.autor_id where " . PUB . " and $onde", [agora_iso(), ...$p])['n'] ?? 0);
}
function da_categoria(string $slug, int $n, int $offset = 0): array {
    return q(SEL . ' where ' . PUB . ' and c.slug = ? order by ' . ordem() . ' limit ? offset ?', [agora_iso(), $slug, $n, $offset]);
}
function do_autor(string $slug, int $n, int $offset = 0): array {
    return q(SEL . ' where ' . PUB . ' and u.slug = ? order by ' . ordem() . ' limit ? offset ?', [agora_iso(), $slug, $n, $offset]);
}
function artigo(string $slug): ?array {
    return q1("select a.*, c.slug cat_slug, c.nome cat_nome, c.cor cat_cor, u.slug aut_slug, u.nome aut_nome, u.bio aut_bio, u.papel aut_papel
        from artigos a left join categorias c on c.id = a.categoria_id left join autores u on u.id = a.autor_id
        where a.slug = ? and " . PUB, [$slug, agora_iso()]);
}
/** Qualquer estado (prévia do painel). */
function artigo_id(int $id): ?array {
    return q1("select a.*, c.slug cat_slug, c.nome cat_nome, c.cor cat_cor, u.slug aut_slug, u.nome aut_nome, u.bio aut_bio, u.papel aut_papel
        from artigos a left join categorias c on c.id = a.categoria_id left join autores u on u.id = a.autor_id where a.id = ?", [$id]);
}
function categoria(string $slug): ?array { return q1('select * from categorias where slug = ? and ativa = 1', [$slug]); }
function autor(string $slug): ?array { return q1('select * from autores where slug = ?', [$slug]); }

/** Editorias que têm matéria publicada, na ordem do menu. */
function editorias(): array {
    static $r = null;
    return $r ??= q("select c.*, count(a.id) n, max(a.publicado_em) ultima from categorias c join artigos a on a.categoria_id = c.id and " . PUB . "
        where c.ativa = 1 group by c.id order by c.ordem", [agora_iso()]);
}
function autores_com_materia(): array {
    return q("select u.*, count(a.id) n, max(a.publicado_em) ultima from autores u join artigos a on a.autor_id = u.id and " . PUB . " group by u.id order by u.colunista desc, ultima desc", [agora_iso()]);
}

/** Mais lidas de verdade (leituras contadas no portal novo, 30 dias). Vazio até haver leitura suficiente. */
function mais_lidas(int $n = 5): array {
    $desde = (new DateTimeImmutable('-30 days'))->format('Y-m-d');
    $l = q(SEL . " join (select artigo_id, sum(n) t from leituras where dia >= ? group by artigo_id) l on l.artigo_id = a.id
        where " . PUB . " order by l.t desc, a.publicado_em desc limit ?", [$desde, agora_iso(), $n]);
    return count($l) >= 3 ? $l : [];
}

function buscar(string $termo, int $n = 40): array {
    $t = '%' . str_replace(['%', '_'], ['\%', '\_'], mb_strtolower(trim($termo))) . '%';
    return q(SEL . " where " . PUB . " and (lower(a.titulo) like ? escape '\\' or lower(a.resumo) like ? escape '\\' or lower(c.nome) like ? escape '\\' or lower(u.nome) like ? escape '\\')
        order by a.publicado_em desc limit ?", [agora_iso(), $t, $t, $t, $t, $n]);
}

function relacionadas(array $a, int $n = 4): array {
    $mesma = q(SEL . ' where ' . PUB . ' and a.id <> ? and c.slug = ? order by ' . ordem() . ' limit ?', [agora_iso(), $a['id'], $a['cat_slug'], $n]);
    if (count($mesma) >= $n) return $mesma;
    $ids = array_merge([$a['id']], array_column($mesma, 'id'));
    $mais = q(SEL . ' where ' . PUB . ' and a.id not in (' . implode(',', array_map('intval', $ids)) . ') order by ' . ordem() . ' limit ?', [agora_iso(), $n - count($mesma)]);
    return array_merge($mesma, $mais);
}

/**
 * Link no corpo do texto para matéria ou resposta que ainda não está no ar (agendada, rascunho) vira só o texto.
 * Endereço antigo com desvio continua valendo. Uma consulta só por página.
 */
function sem_links_futuros(string $html): string {
    $re = '~<a\b[^>]*?\shref=(["\'])(?:https?://(?:www\.)?sindicolab\.com(?:\.br)?)?/portal/(?:respostas|noticia)/([^"\'/?#]+)/?(?:[?#][^"\']*)?\1[^>]*>(.*?)</a>~is';
    if (!preg_match_all($re, $html, $m)) return $html;
    $slugs = array_values(array_unique(array_map('rawurldecode', $m[2])));
    $marcas = implode(',', array_fill(0, count($slugs), '?'));
    $ok = array_flip(array_column(q("select a.slug s from artigos a where " . PUB . " and a.slug in ($marcas) union select de from desvios where de in ($marcas)",
        [agora_iso(), ...$slugs, ...array_map(fn($s) => '/portal/noticia/' . $s, $slugs)]), 's'));
    return preg_replace_callback($re, function ($x) use ($ok) {
        $s = rawurldecode($x[2]);
        return isset($ok[$s]) || isset($ok['/portal/noticia/' . $s]) ? $x[0] : $x[3];
    }, $html) ?? $html;
}

function contar_leitura(int $id): void {
    run('insert into leituras (dia, artigo_id, n) values (?, ?, 1) on conflict(dia, artigo_id) do update set n = n + 1', [hoje(), $id]);
}

function apoiadores(): array { return q('select * from apoiadores where ativo = 1 order by ordem'); }

/* ---------- endereços ---------- */
function url_materia(array $a): string { return (($a['origem'] ?? '') === 'portas' ? '/portal/respostas/' : '/portal/noticia/') . rawurlencode($a['slug']); }
function url_categoria(string $slug): string { return '/portal/categoria/' . rawurlencode($slug); }
function url_autor(string $slug): string { return '/portal/autor/' . rawurlencode($slug); }
