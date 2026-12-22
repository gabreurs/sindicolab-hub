<?php
// Mapa do portal: página inicial, editorias, autores e todas as matérias publicadas.
header('Content-Type: application/xml; charset=utf-8');
header('Cache-Control: public, max-age=900');
$u = fn(string $loc, ?string $mod = null) => '<url><loc>' . e(SITE . $loc) . '</loc>' . ($mod ? '<lastmod>' . e(substr((string)dt($mod)?->format('c'), 0, 25)) . '</lastmod>' : '') . '</url>';
echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
echo $u('/portal/', noticias(1)[0]['publicado_em'] ?? null), $u('/portal/ultimas');
$autores = autores_com_materia();
if ($autores) echo $u('/portal/autores');
if ($r = respostas(1000)) echo $u('/portal/respostas', max(array_map(fn($x) => $x['atualizado_em'] ?: $x['publicado_em'], $r)));
foreach (editorias() as $c) if ($c['n'] >= 3) echo $u(url_categoria($c['slug']), $c['ultima']);
foreach ($autores as $a) echo $u(url_autor($a['slug']), $a['ultima']);
foreach (q("select slug, origem, publicado_em, atualizado_em from artigos where estado = 'publicado' and publicado_em <= ? order by publicado_em desc", [date('c')]) as $a)
    echo $u(url_materia($a), $a['atualizado_em'] ?: $a['publicado_em']);
echo '</urlset>';
