<?php
// Portal SíndicoLab: roteador. O .htaccess da raiz manda todo /portal/... que não é arquivo para cá.
declare(strict_types=1);

require __DIR__ . '/app/boot.php';
require __DIR__ . '/app/dados.php';
require __DIR__ . '/app/anuncios.php';
require __DIR__ . '/app/componentes.php';

$caminho = rawurldecode(parse_url($_SERVER['REQUEST_URI'] ?? '/portal', PHP_URL_PATH) ?: '/portal');
$caminho = rtrim($caminho, '/') ?: '/portal';
$m = [];

try {
    db();
} catch (Throwable $e) {
    error_log('[portal] banco: ' . $e->getMessage());
    // sem banco: se o portal antigo (JS) ainda estiver no servidor, ele segura as visitas
    $antigo = dirname(__DIR__) . '/portal-app/index.html';
    if (is_file($antigo)) { header('Content-Type: text/html; charset=utf-8'); readfile($antigo); exit; }
    http_response_code(503);
    header('Retry-After: 120');
    echo '<!doctype html><meta charset="utf-8"><title>Portal SíndicoLab</title><p style="font:16px system-ui;padding:40px">O portal volta em instantes.</p>';
    error_log('[portal] banco: ' . $e->getMessage());
    exit;
}

// endereços antigos que mudaram no painel
if ($d = q1('select para from desvios where de = ?', [$caminho])) redirecionar($d['para']);

switch (true) {
    case $caminho === '/portal' && isset($_GET['q']):
        redirecionar('/portal/busca?q=' . rawurlencode((string)$_GET['q']), 302);

    case $caminho === '/portal':
        require __DIR__ . '/app/paginas/home.php';
        break;

    case (bool)preg_match('#^/portal/noticia/([^/]+)$#', $caminho, $m):
        $a = artigo($m[1]) ?? nao_encontrado();
        require __DIR__ . '/app/paginas/materia.php';
        break;

    case (bool)preg_match('#^/portal/categoria/([^/]+)(?:/pagina/(\d+))?$#', $caminho, $m):
        $c = categoria($m[1]) ?? nao_encontrado();
        $pag = max(1, (int)($m[2] ?? 1));
        $lista = da_categoria($c['slug'], POR_PAGINA, ($pag - 1) * POR_PAGINA);
        $total = total_publicados('c.slug = ?', [$c['slug']]);
        if (!$lista && $pag > 1) nao_encontrado();
        $L = ['titulo' => $c['nome'], 'cor' => $c['cor'], 'sub' => $total . ' ' . ($total === 1 ? 'matéria' : 'matérias'), 'base' => url_categoria($c['slug']),
            'desc' => 'Notícias e análises de ' . mb_strtolower($c['nome']) . ' para síndicos, administradoras e moradores, no Portal SíndicoLab.', 'nav' => $c['slug'], 'temas' => [$c['slug']]];
        require __DIR__ . '/app/paginas/lista.php';
        break;

    case (bool)preg_match('#^/portal/autor/([^/]+)(?:/pagina/(\d+))?$#', $caminho, $m):
        $u = autor($m[1]) ?? nao_encontrado();
        $pag = max(1, (int)($m[2] ?? 1));
        $lista = do_autor($u['slug'], POR_PAGINA, ($pag - 1) * POR_PAGINA);
        if (!$lista) nao_encontrado();
        $total = total_publicados('u.slug = ?', [$u['slug']]);
        $L = ['titulo' => $u['nome'], 'cor' => '#2f5bea', 'sub' => trim(($u['papel'] ? $u['papel'] . ' · ' : '') . $total . ' ' . ($total === 1 ? 'matéria' : 'matérias')),
            'base' => url_autor($u['slug']), 'desc' => $u['bio'] ?: 'Matérias de ' . $u['nome'] . ' no Portal SíndicoLab.', 'nav' => 'autores', 'bio' => $u['bio']];
        require __DIR__ . '/app/paginas/lista.php';
        break;

    case (bool)preg_match('#^/portal/ultimas(?:/pagina/(\d+))?$#', $caminho, $m):
        $pag = max(1, (int)($m[1] ?? 1));
        $lista = recentes(POR_PAGINA, ($pag - 1) * POR_PAGINA);
        if (!$lista) nao_encontrado();
        $total = total_publicados();
        $L = ['titulo' => 'Últimas notícias', 'cor' => '#0b1020', 'sub' => $total . ' matérias', 'base' => '/portal/ultimas', 'desc' => 'Todas as notícias do Portal SíndicoLab, da mais recente para a mais antiga.', 'nav' => 'ultimas'];
        require __DIR__ . '/app/paginas/lista.php';
        break;

    case $caminho === '/portal/busca':
        $termo = trim((string)($_GET['q'] ?? ''));
        $lista = $termo !== '' ? buscar($termo) : [];
        $pag = 1; $total = count($lista);
        $L = ['titulo' => $termo !== '' ? 'Busca: ' . $termo : 'Buscar no portal', 'cor' => '#0b1020', 'sub' => $termo !== '' ? $total . ' ' . ($total === 1 ? 'resultado' : 'resultados') : '',
            'base' => '/portal/busca', 'desc' => 'Busca no Portal SíndicoLab.', 'nav' => '', 'busca' => $termo, 'noindex' => true];
        require __DIR__ . '/app/paginas/lista.php';
        break;

    case $caminho === '/portal/autores' || $caminho === '/portal/colunistas':
        if ($caminho === '/portal/colunistas') redirecionar('/portal/autores');
        require __DIR__ . '/app/paginas/autores.php';
        break;

    case (bool)preg_match('#^/portal/colunista/([^/]+)$#', $caminho, $m):
        redirecionar(autor($m[1]) ? url_autor($m[1]) : '/portal/autores');

    case $caminho === '/portal/api/pecas':
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: public, max-age=60');
        echo json_encode(inventario(), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        break;

    case $caminho === '/portal/api/registro':
        require __DIR__ . '/app/registro.php';
        break;

    case $caminho === '/portal/sitemap.xml':
        require __DIR__ . '/app/paginas/sitemap.php';
        break;

    case $caminho === '/portal/feed.xml':
        require __DIR__ . '/app/paginas/feed.php';
        break;

    case (bool)preg_match('#^/portal/([^/]+)$#', $caminho, $m) && (bool)artigo($m[1]):
        redirecionar('/portal/noticia/' . rawurlencode($m[1])); // endereço antigo /portal/:slug

    default:
        nao_encontrado();
}
