<?php
// Mídia do portal: posições, formatos e o inventário que o navegador recebe para sortear, mostrar e contar.
declare(strict_types=1);

const FORMATOS = [
    'super' => ['nome' => 'Banner de topo', 'w' => 1200, 'h' => 150],
    'billboard' => ['nome' => 'Banner grande', 'w' => 1200, 'h' => 300],
    'faixa' => ['nome' => 'Faixa', 'w' => 1200, 'h' => 200],
    'retangulo' => ['nome' => 'Banner lateral', 'w' => 300, 'h' => 250],
];

/** nome: como aparece em relatório; pagina: exemplo para abrir no site. */
const POSICOES = [
    'topo' => ['nome' => 'Topo de todas as páginas', 'formato' => 'super', 'grupo' => 'Todas as páginas', 'pagina' => '/portal/'],
    'home-lateral' => ['nome' => 'Página inicial, ao lado das manchetes', 'formato' => 'retangulo', 'grupo' => 'Página inicial', 'pagina' => '/portal/'],
    'home-meio' => ['nome' => 'Página inicial, depois das últimas', 'formato' => 'billboard', 'grupo' => 'Página inicial', 'pagina' => '/portal/'],
    'home-fim' => ['nome' => 'Página inicial, antes do rodapé', 'formato' => 'faixa', 'grupo' => 'Página inicial', 'pagina' => '/portal/'],
    'materia-meio' => ['nome' => 'Matérias, no meio do texto', 'formato' => 'faixa', 'grupo' => 'Matérias', 'pagina' => '/portal/'],
    'materia-lateral' => ['nome' => 'Matérias, ao lado do texto', 'formato' => 'retangulo', 'grupo' => 'Matérias', 'pagina' => '/portal/'],
    'lista-lateral' => ['nome' => 'Editorias, autores e busca, lateral', 'formato' => 'retangulo', 'grupo' => 'Listas', 'pagina' => '/portal/categoria/noticias'],
];

/** Espaço reservado com a proporção do formato: a página não pula quando o banner entra. */
function slot(string $pos, string $cls = '', array $temas = []): string {
    $f = FORMATOS[POSICOES[$pos]['formato']];
    $t = $temas ? ' data-temas="' . e(implode(' ', $temas)) . '"' : '';
    return '<aside class="ad ad--' . POSICOES[$pos]['formato'] . ' ' . e($cls) . '" data-pos="' . e($pos) . '"' . $t . ' aria-label="Publicidade">'
        . '<span class="ad__label">Publicidade</span><span class="ad__box" style="aspect-ratio:' . $f['w'] . '/' . $f['h'] . '"></span></aside>';
}

/** O que está no ar agora, por posição. */
function inventario(): array {
    $hoje = hoje();
    // i peça, c campanha, a anunciante, k tipo (imagem|composta|adsense: s é o data-ad-slot), s arte, m arte do celular, l link, p peso, x exclusiva, t assuntos
    $linhas = q("select p.id, p.campanha_id, p.tipo, p.arte, p.arte_movel, p.link, p.w, p.h, p.posicoes, p.temas, c.peso, c.exclusiva, a.nome anunciante
        from pecas p join campanhas c on c.id = p.campanha_id join anunciantes a on a.id = c.anunciante_id
        where p.situacao = 'ativa' and c.situacao = 'ativa' and c.inicio <= ? and (c.fim is null or c.fim >= ?)", [$hoje, $hoje]);
    $pos = [];
    foreach ($linhas as $l) {
        foreach (json_decode($l['posicoes'], true) ?: [] as $p) {
            if (!isset(POSICOES[$p])) continue;
            $item = ['i' => (int)$l['id'], 'c' => (int)$l['campanha_id'], 'a' => $l['anunciante'], 'k' => $l['tipo'],
                's' => $l['tipo'] === 'composta' ? json_decode($l['arte'], true) : $l['arte'], 'l' => $l['link'] ?: null, 'w' => (int)$l['w'], 'h' => (int)$l['h']];
            if ($l['arte_movel']) $item['m'] = $l['arte_movel'];
            if ($t = json_decode($l['temas'] ?? '[]', true)) $item['t'] = $t;
            if ((int)$l['peso'] !== 1) $item['p'] = (int)$l['peso'];
            if ((int)$l['exclusiva']) $item['x'] = 1;
            $pos[$p][] = $item;
        }
    }
    $r = ['v' => substr(md5(json_encode($pos)), 0, 8), 'pos' => $pos];
    if ($g = config('adsense_client')) $r['g'] = $g; // ID do editor do AdSense (peças tipo adsense)
    return $r;
}

/** O /ads.txt da raiz tem a linha do editor do AdSense salvo no painel? */
function ads_txt_ok(): bool {
    $c = config('adsense_client');
    $f = rtrim($_SERVER['DOCUMENT_ROOT'] ?? '', '/\\') . '/ads.txt';
    return $c && is_file($f) && str_contains((string)file_get_contents($f), substr($c, 3));
}

/** Primeira carga: os patrocinadores que já estavam no portal, com as mesmas artes (montadas em HTML) e sem link, como estavam. */
function semear_anuncios($pdo): void {
    $L = '/_portal/marcas/';
    $hoje = hoje();
    $agora = date('c');
    $todos = [
        ['Condohuby', 'composta', ['tema' => 'condohuby', 'foto' => '/_portal/marcas/ad-condohuby.webp', 'logo' => $L . 'condohuby.webp', 'titulo' => 'Patrocinador oficial do Portal SíndicoLab', 'texto' => 'Comunidade e conexões para quem vive o mercado condominial.', 'cta' => 'Conheça'], ['topo', 'home-meio'], null],
        ['SíndicoLab Academy', 'composta', ['tema' => 'academy', 'logo' => '/brand/logo-sindicolab-white.svg', 'titulo' => 'Cursos para síndicos e equipes do condomínio', 'texto' => 'Trilhas de formação da SíndicoLab Academy, no seu ritmo.', 'cta' => 'Ver cursos'], ['topo', 'home-meio', 'home-fim', 'materia-meio'], '/academy'],
        ['Damas e Reis da Limpeza', 'composta', ['tema' => 'damas', 'logo' => $L . 'damas-reis.webp', 'titulo' => 'Limpeza profissional para as áreas comuns', 'texto' => 'Damas e Reis da Limpeza, patrocinadora do Portal SíndicoLab.', 'cta' => 'Conheça'], ['topo', 'home-meio'], null],
        ['MLG', 'composta', ['tema' => 'mlg', 'logo' => $L . 'mlg-white.webp', 'titulo' => 'MLG apoia o jornalismo do mercado condominial', 'texto' => 'Patrocinadora do Portal SíndicoLab.', 'cta' => 'Conheça'], ['topo', 'home-meio', 'home-fim'], null],
        ['Atlas Schindler', 'composta', ['tema' => 'atlas', 'logo' => $L . 'atlas-schindler-white.webp', 'titulo' => 'Elevadores e escadas rolantes para o seu condomínio', 'cta' => 'Conheça a Atlas Schindler'], ['home-lateral', 'materia-lateral', 'lista-lateral'], null],
        ['BBZ', 'composta', ['tema' => 'bbz', 'logo' => $L . 'bbz.webp', 'titulo' => 'BBZ, patrocinadora do Portal SíndicoLab', 'cta' => 'Conheça a BBZ'], ['home-lateral', 'materia-lateral', 'lista-lateral'], null],
        ['Focus Media', 'composta', ['tema' => 'focus', 'logo' => $L . 'focus-media-dark.webp', 'titulo' => 'Sua mensagem nas telas dos elevadores', 'cta' => 'Conheça a Focus Media'], ['home-lateral', 'materia-lateral', 'lista-lateral'], null],
    ];
    foreach ($todos as [$nome, $tipo, $arte, $posicoes, $link]) {
        $pdo->prepare('insert or ignore into anunciantes (nome) values (?)')->execute([$nome]);
        $a = $pdo->query('select id from anunciantes where nome = ' . $pdo->quote($nome))->fetchColumn();
        $pdo->prepare("insert into campanhas (anunciante_id, nome, inicio, criado, por) values (?, ?, ?, ?, 'carga inicial')")->execute([$a, 'Portal SíndicoLab', $hoje, $agora]);
        $c = $pdo->lastInsertId();
        $pdo->prepare('insert into pecas (campanha_id, nome, tipo, arte, link, posicoes) values (?, ?, ?, ?, ?, ?)')
            ->execute([$c, $nome, $tipo, json_encode($arte, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), $link, json_encode($posicoes)]);
    }
    foreach ([['Atlas Schindler', 'atlas-schindler-c.webp'], ['Condohuby', 'condohuby-dark.webp'], ['Damas e Reis da Limpeza', 'damas-reis.webp'], ['Focus Media', 'focus-media.webp'], ['BBZ', 'bbz.webp'], ['MLG', 'mlg.webp']] as $k => [$n, $f]) {
        $pdo->prepare('insert into apoiadores (nome, logo, ordem) values (?, ?, ?)')->execute([$n, $L . $f, $k]);
    }
}
