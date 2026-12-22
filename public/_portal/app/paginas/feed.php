<?php
// RSS das 30 matérias mais recentes.
header('Content-Type: application/rss+xml; charset=utf-8');
header('Cache-Control: public, max-age=900');
$l = q("select a.slug, a.titulo, a.resumo, a.html, a.capa, a.publicado_em, c.nome cat, u.nome autor from artigos a left join categorias c on c.id = a.categoria_id left join autores u on u.id = a.autor_id
    where a.estado = 'publicado' and a.publicado_em <= ? and a.origem <> 'portas' order by a.publicado_em desc limit 30", [date('c')]);
echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
?><rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/"><channel>
<title>Portal SíndicoLab</title><link><?= SITE ?>/portal</link><description>Notícias e análises do mercado condominial.</description><language>pt-BR</language>
<?php foreach ($l as $a): $link = SITE . '/portal/noticia/' . rawurlencode($a['slug']); ?>
<item><title><?= e($a['titulo']) ?></title><link><?= e($link) ?></link><guid isPermaLink="true"><?= e($link) ?></guid><pubDate><?= e(dt($a['publicado_em'])?->format(DATE_RSS)) ?></pubDate>
<?php if ($a['cat']): ?><category><?= e($a['cat']) ?></category><?php endif ?><dc:creator><?= e($a['autor'] ?: 'Redação SíndicoLab') ?></dc:creator><description><?= e($a['resumo']) ?></description><content:encoded><![CDATA[<?= str_replace(']]>', ']]&gt;', sem_links_futuros(limpar_html($a['html']))) ?>]]></content:encoded></item>
<?php endforeach ?>
</channel></rss>
