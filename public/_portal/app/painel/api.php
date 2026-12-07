<?php
// Painel: API em JSON. Tudo é POST para /portal/painel/api com {"acao": "...", ...}; a imagem vai em multipart (?acao=imagem).
// Proteções: só aceita pedido do próprio site (Origin/Referer) com o cabeçalho X-Painel, e cada ação confere o papel.
declare(strict_types=1);

require_once __DIR__ . '/auth.php';
require_once __DIR__ . '/../anuncios.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function sai(array $r, int $cod = 200): never { http_response_code($cod); echo json_encode($r, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
function erro(string $msg, int $cod = 400): never { sai(['erro' => $msg], $cod); }
function exige(string ...$papeis): array { $u = eu(); if (!$u) erro('Sua sessão acabou. Entre de novo.', 401); if (!pode(...$papeis)) erro('Seu acesso não permite isso.', 403); return $u; }

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') erro('Método não permitido.', 405);
$origem = $_SERVER['HTTP_ORIGIN'] ?? $_SERVER['HTTP_REFERER'] ?? '';
if (parse_url($origem, PHP_URL_HOST) !== preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? '') || ($_SERVER['HTTP_X_PAINEL'] ?? '') !== '1') erro('Pedido recusado.', 403);

$acao = (string)($_GET['acao'] ?? '');
$in = [];
if ($acao !== 'imagem') {
    $in = json_decode((string)file_get_contents('php://input'), true);
    if (!is_array($in)) erro('Pedido inválido.');
    $acao = (string)($in['acao'] ?? '');
}
$s = fn(string $k, string $p = '') => trim((string)($in[$k] ?? $p));
$agora = date('c');

/* ---------- utilitários ---------- */
function slug_de(string $t): string {
    $t = mb_strtolower(trim($t));
    $t = str_replace(['á', 'à', 'â', 'ã', 'ä', 'é', 'è', 'ê', 'ë', 'í', 'ì', 'î', 'ï', 'ó', 'ò', 'ô', 'õ', 'ö', 'ú', 'ù', 'û', 'ü', 'ç', 'ñ', 'º', 'ª'],
        ['a', 'a', 'a', 'a', 'a', 'e', 'e', 'e', 'e', 'i', 'i', 'i', 'i', 'o', 'o', 'o', 'o', 'o', 'u', 'u', 'u', 'u', 'c', 'n', 'o', 'a'], $t);
    $t = preg_replace('/[^a-z0-9]+/', '-', $t);
    return trim(substr(trim($t, '-'), 0, 90), '-');
}
const COL_EDITA = ['eventos', 'materiais', 'cursos', 'categorias_curso', 'modulos', 'aulas', 'orgs', 'dominios', 'marcas', 'catalogo'];
const COL_TODAS = [...COL_EDITA, 'membros', 'convites_org', 'matriculas', 'progresso', 'metricas'];
function dia_iso(?string $v): ?string { return $v && preg_match('/^\d{4}-\d{2}-\d{2}$/', $v) ? $v : null; }
function nota(mixed $v): ?int { return is_numeric($v) ? max(0, min(100, (int)$v)) : null; }
function campos_artigo(array $a): array {
    return array_intersect_key($a, array_flip(['titulo', 'resumo', 'html', 'slug', 'capa', 'capa_alt', 'categoria_id', 'autor_id', 'estado', 'publicado_em', 'seo_titulo', 'seo_desc', 'frase', 'sinonimos', 'destaque']));
}

switch ($acao) {

/* ---------- entrada ---------- */
case 'eu':
    $u = eu();
    $primeiro = !$u && precisa_primeiro_acesso();
    if ($primeiro) codigo_ativacao(); // cria o arquivo com o código (fora do public_html) para o Studio entregar
    sai(['eu' => $u, 'primeiro' => $primeiro, 'papeis' => PAPEIS]);

case 'entrar':
    $email = strtolower($s('email'));
    if (bloqueado($email)) erro('Muitas tentativas. Espere 15 minutos e tente de novo.', 429);
    $u = q1('select id, senha from usuarios where email = ? and ativo = 1', [$email]);
    if (!$u || !$u['senha'] || !password_verify($s('senha'), $u['senha'])) { anotar_tentativa($email); usleep(400000); erro('E-mail ou senha não conferem.', 401); }
    if (password_needs_rehash($u['senha'], PASSWORD_DEFAULT)) run('update usuarios set senha = ? where id = ?', [password_hash($s('senha'), PASSWORD_DEFAULT), $u['id']]);
    abrir_sessao((int)$u['id']);
    sai(['ok' => 1]);

case 'sair':
    fechar_sessao();
    sai(['ok' => 1]);

case 'primeiro':
    if (!precisa_primeiro_acesso()) erro('O primeiro acesso já foi feito.', 403);
    if (bloqueado('primeiro')) erro('Muitas tentativas. Espere 15 minutos.', 429);
    if (strtoupper(str_replace(' ', '', $s('codigo'))) !== codigo_ativacao()) { anotar_tentativa('primeiro'); erro('Código de ativação não confere.', 401); }
    $email = strtolower($s('email'));
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) erro('E-mail inválido.');
    if ($e = senha_ok($s('senha'))) erro($e);
    if ($s('nome') === '') erro('Diga seu nome.');
    run('insert into usuarios (nome, email, papel, senha, criado) values (?, ?, ?, ?, ?)', [$s('nome'), $email, 'admin', password_hash($s('senha'), PASSWORD_DEFAULT), $agora]);
    @unlink(arquivo_ativacao());
    abrir_sessao((int)db()->lastInsertId());
    sai(['ok' => 1]);

case 'convite':
    $c = convite($s('token'));
    sai(['convite' => $c ? ['nome' => $c['nome'], 'email' => $c['email']] : null]);

case 'convite_aceitar':
    $c = convite($s('token'));
    if (!$c) erro('Este link expirou ou já foi usado. Peça um novo a quem te convidou.', 410);
    if ($e = senha_ok($s('senha'))) erro($e);
    run('update usuarios set senha = ? where id = ?', [password_hash($s('senha'), PASSWORD_DEFAULT), $c['id']]);
    run('delete from convites where usuario_id = ?', [$c['id']]);
    run('delete from sessoes where usuario_id = ?', [$c['id']]);
    abrir_sessao((int)$c['id']);
    sai(['ok' => 1]);

/* ---------- início ---------- */
case 'resumo':
    exige('editor', 'redacao', 'midia');
    $desde = (new DateTimeImmutable('-6 days'))->format('Y-m-d');
    $cont = fn(string $onde, array $p = []) => (int)q1("select count(*) n from artigos where $onde", $p)['n'];
    $dias = [];
    for ($i = 6; $i >= 0; $i--) $dias[(new DateTimeImmutable("-$i days"))->format('Y-m-d')] = ['exib' => 0, 'cliq' => 0, 'leit' => 0];
    foreach (q('select dia, sum(exib) e, sum(cliq) c from dias where dia >= ? and pos <> ? group by dia', [$desde, 'apoiadores']) as $l) if (isset($dias[$l['dia']])) { $dias[$l['dia']]['exib'] = (int)$l['e']; $dias[$l['dia']]['cliq'] = (int)$l['c']; }
    foreach (q('select dia, sum(n) n from leituras where dia >= ? group by dia', [$desde]) as $l) if (isset($dias[$l['dia']])) $dias[$l['dia']]['leit'] = (int)$l['n'];
    $mais = q("select a.id, a.titulo, a.slug, sum(l.n) n from leituras l join artigos a on a.id = l.artigo_id where l.dia >= ? group by a.id order by n desc limit 5", [$desde]);
    sai([
        'publicadas' => $cont("estado = 'publicado' and publicado_em <= ?", [$agora]),
        'agendadas' => $cont("estado = 'publicado' and publicado_em > ?", [$agora]),
        'rascunhos' => $cont("estado = 'rascunho'"),
        'exemplos' => $cont("estado = 'publicado' and origem = 'exemplo'"),
        // peças distintas no ar (as posições são chaves de texto: nada de espalhar com ...)
        'banners' => count(array_unique(array_merge([], ...array_values(array_map(fn($l) => array_column($l, 'i'), inventario()['pos']))))),
        'dias' => $dias, 'mais_lidas' => $mais,
        'recentes' => q("select id, titulo, estado, atualizado_em, publicado_em from artigos where estado <> 'lixeira' order by coalesce(atualizado_em, publicado_em) desc limit 6"),
    ]);

/* ---------- matérias ---------- */
case 'artigos':
    exige('editor', 'redacao');
    $f = $s('filtro', 'todas');
    $onde = ["a.estado <> 'lixeira'"]; $p = [];
    if ($f === 'publicadas') { $onde[] = "a.estado = 'publicado' and a.publicado_em <= ?"; $p[] = $agora; }
    if ($f === 'agendadas') { $onde[] = "a.estado = 'publicado' and a.publicado_em > ?"; $p[] = $agora; }
    if ($f === 'rascunhos') $onde[] = "a.estado = 'rascunho'";
    if ($f === 'exemplos') $onde[] = "a.origem = 'exemplo'";
    if ($f === 'lixeira') $onde = ["a.estado = 'lixeira'"];
    if ($cat = (int)($in['categoria'] ?? 0)) { $onde[] = 'a.categoria_id = ?'; $p[] = $cat; }
    if (($b = mb_strtolower($s('q'))) !== '') { $onde[] = 'lower(a.titulo) like ?'; $p[] = '%' . $b . '%'; }
    $l = q('select a.id, a.titulo, a.slug, a.estado, a.origem, a.publicado_em, a.atualizado_em, a.destaque, a.seo_nota, a.leitura_nota, a.capa, c.nome cat, c.cor, u.nome autor
        from artigos a left join categorias c on c.id = a.categoria_id left join autores u on u.id = a.autor_id where ' . implode(' and ', $onde) . '
        order by coalesce(a.publicado_em, a.atualizado_em) desc limit 300', $p);
    $n = q("select sum(estado <> 'lixeira') todas, sum(estado = 'publicado' and publicado_em <= ?) publicadas, sum(estado = 'publicado' and publicado_em > ?) agendadas,
        sum(estado = 'rascunho') rascunhos, sum(origem = 'exemplo' and estado <> 'lixeira') exemplos, sum(estado = 'lixeira') lixeira from artigos", [$agora, $agora])[0];
    sai(['artigos' => $l, 'contagem' => array_map('intval', $n), 'agora' => $agora]);

case 'artigo':
    exige('editor', 'redacao');
    $id = (int)($in['id'] ?? 0);
    $a = $id ? q1('select * from artigos where id = ?', [$id]) : null;
    if ($id && !$a) erro('Matéria não encontrada.', 404);
    // frases-chave já usadas em outras matérias (o editor avisa quando repete)
    $frases = [];
    foreach (q("select id, titulo, frase from artigos where frase <> '' and estado <> 'lixeira' and id <> ?", [$id]) as $l) $frases[mb_strtolower($l['frase'])][] = $l['titulo'];
    sai([
        'artigo' => $a,
        'categorias' => q('select id, slug, nome, cor from categorias where ativa = 1 order by ordem'),
        'autores' => q('select id, slug, nome from autores order by nome'),
        'revisoes' => $id ? q('select id, quando, por, tipo from revisoes where artigo_id = ? order by id desc limit 30', [$id]) : [],
        'frases' => $frases, 'agora' => $agora,
    ]);

case 'artigo_salvar':
    $u = exige('editor', 'redacao');
    $id = (int)($in['id'] ?? 0);
    $velho = $id ? q1('select * from artigos where id = ?', [$id]) : null;
    if ($id && !$velho) erro('Matéria não encontrada.', 404);
    $titulo = $s('titulo');
    if ($titulo === '') erro('A matéria precisa de título.');
    $slug = slug_de($s('slug') ?: $titulo);
    if ($slug === '') erro('Endereço inválido.');
    if (q1('select 1 from artigos where slug = ? and id <> ?', [$slug, $id])) erro('Já existe outra matéria com este endereço. Mude o endereço.');
    $para = $s('estado', 'rascunho'); // rascunho | publicado
    if (!in_array($para, ['rascunho', 'publicado'], true)) erro('Estado inválido.');
    $quando = $s('publicado_em');
    $quando = $quando ? date('c', strtotime($quando) ?: time()) : ($velho['publicado_em'] ?? null);
    if ($para === 'publicado' && !$quando) $quando = $agora;
    $autor = (int)($in['autor_id'] ?? 0) ?: null;
    if (!$autor && $s('autor_nome') !== '') {
        $as = slug_de($s('autor_nome'));
        run('insert or ignore into autores (slug, nome) values (?, ?)', [$as, $s('autor_nome')]);
        $autor = (int)q1('select id from autores where slug = ?', [$as])['id'];
    }
    $html = limpar_html((string)($in['html'] ?? ''));
    $sin = array_values(array_filter(array_map('trim', (array)($in['sinonimos'] ?? [])), 'strlen'));
    $dados = [
        'titulo' => $titulo, 'resumo' => $s('resumo'), 'html' => $html, 'slug' => $slug, 'capa' => $s('capa') ?: null, 'capa_alt' => $s('capa_alt'),
        'categoria_id' => (int)($in['categoria_id'] ?? 0) ?: null, 'autor_id' => $autor, 'estado' => $para, 'publicado_em' => $quando,
        'seo_titulo' => $s('seo_titulo') ?: null, 'seo_desc' => $s('seo_desc') ?: null, 'frase' => $s('frase'), 'sinonimos' => json_encode($sin, JSON_UNESCAPED_UNICODE),
        'destaque' => !empty($in['destaque']) ? 1 : 0, 'seo_nota' => nota($in['seo_nota'] ?? null), 'leitura_nota' => nota($in['leitura_nota'] ?? null),
        'atualizado_em' => $agora, 'por' => $u['nome'],
    ];
    $pdo = db(); $pdo->beginTransaction();
    try {
        if ($velho) {
            $sets = implode(', ', array_map(fn($k) => "$k = ?", array_keys($dados)));
            run("update artigos set $sets where id = ?", [...array_values($dados), $id]);
            // endereço mudou numa matéria que já estava no ar: o antigo leva para o novo
            if ($velho['slug'] !== $slug && $velho['estado'] === 'publicado') {
                run('insert or replace into desvios (de, para, quando) values (?, ?, ?)', ['/portal/noticia/' . $velho['slug'], '/portal/noticia/' . $slug, $agora]);
                run('update desvios set para = ? where para = ?', ['/portal/noticia/' . $slug, '/portal/noticia/' . $velho['slug']]);
            }
        } else {
            $dados['origem'] = 'painel';
            run('insert into artigos (' . implode(', ', array_keys($dados)) . ') values (' . implode(', ', array_fill(0, count($dados), '?')) . ')', array_values($dados));
            $id = (int)$pdo->lastInsertId();
        }
        if ($dados['destaque']) run('update artigos set destaque = 0 where id <> ?', [$id]);
        run('insert into revisoes (artigo_id, quando, por, tipo, dados) values (?, ?, ?, ?, ?)', [$id, $agora, $u['nome'], $para === 'publicado' ? 'publicou' : 'salvou', json_encode(campos_artigo($dados), JSON_UNESCAPED_UNICODE)]);
        run('delete from revisoes where artigo_id = ? and id not in (select id from revisoes where artigo_id = ? order by id desc limit 30)', [$id, $id]);
        $pdo->commit();
    } catch (Throwable $e) { $pdo->rollBack(); throw $e; }
    sai(['ok' => 1, 'id' => $id, 'slug' => $slug, 'estado' => $para, 'publicado_em' => $quando, 'url' => '/portal/noticia/' . $slug]);

case 'artigos_estado':
    $u = exige('editor', 'redacao');
    $para = $s('para');
    if (!in_array($para, ['lixeira', 'rascunho', 'publicado'], true)) erro('Estado inválido.');
    $ids = array_values(array_filter(array_map('intval', (array)($in['ids'] ?? []))));
    if (!$ids) erro('Nenhuma matéria escolhida.');
    foreach ($ids as $i) {
        $a = q1('select publicado_em from artigos where id = ?', [$i]);
        if (!$a) continue;
        run('update artigos set estado = ?, atualizado_em = ?, publicado_em = ?, por = ? where id = ?', [$para, $agora, $para === 'publicado' ? ($a['publicado_em'] ?: $agora) : $a['publicado_em'], $u['nome'], $i]);
        run('insert into revisoes (artigo_id, quando, por, tipo, dados) values (?, ?, ?, ?, ?)', [$i, $agora, $u['nome'], $para === 'lixeira' ? 'lixeira' : ($para === 'publicado' ? 'publicou' : 'despublicou'), '{}']);
    }
    sai(['ok' => 1, 'n' => count($ids)]);

case 'revisao':
    exige('editor', 'redacao');
    $r = q1('select * from revisoes where id = ?', [(int)($in['id'] ?? 0)]);
    if (!$r) erro('Versão não encontrada.', 404);
    sai(['revisao' => $r]);

/* ---------- imagens ----------
   O firewall do servidor (cPanel da SíndicoLab) recusa envio binário (multipart ou octet-stream) com erro 406.
   Por isso a imagem vem em base64 dentro do JSON (imagem64). O multipart (imagem) fica para servidores sem esse bloqueio. */
case 'imagem':
case 'imagem64':
    exige('editor', 'redacao', 'midia');
    if ($acao === 'imagem') {
        $f = $_FILES['arquivo'] ?? null;
        if (!$f || $f['error'] !== UPLOAD_ERR_OK) erro('A imagem não chegou. Tente de novo.');
        $bin = (string)file_get_contents($f['tmp_name']);
    } else {
        $bin = base64_decode(preg_replace('#^data:[^,]+,#', '', (string)($in['dados'] ?? '')), true);
        if ($bin === false || $bin === '') erro('A imagem não chegou. Tente de novo.');
    }
    if (strlen($bin) > 8 * 1024 * 1024) erro('A imagem passa de 8 MB.');
    $info = @getimagesizefromstring($bin);
    $ext = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif'][$info['mime'] ?? ''] ?? null;
    if (!$info || !$ext) erro('Envie JPG, PNG, WebP ou GIF.');
    $sub = date('Y') . '/' . date('m');
    $dir = pasta_dados() . '/midia/' . $sub;
    if (!is_dir($dir)) mkdir($dir, 0750, true);
    $nome = bin2hex(random_bytes(10)) . '.' . $ext;
    if (file_put_contents("$dir/$nome", $bin) === false) erro('Não foi possível guardar a imagem.', 500);
    @chmod("$dir/$nome", 0640);
    sai(['url' => "/portal/m/$sub/$nome", 'w' => (int)$info[0], 'h' => (int)$info[1]]);

/* ---------- banners ---------- */
case 'midia':
    exige('editor', 'midia');
    $desde = (new DateTimeImmutable('-29 days'))->format('Y-m-d');
    $num = [];
    foreach (q('select peca_id, sum(exib) e, sum(cliq) c from dias where dia >= ? group by peca_id', [$desde]) as $l) $num[(int)$l['peca_id']] = ['exib' => (int)$l['e'], 'cliq' => (int)$l['c']];
    $camps = q('select c.*, a.nome anunciante from campanhas c join anunciantes a on a.id = c.anunciante_id order by c.situacao, a.nome, c.inicio desc');
    $pecas = q('select * from pecas order by id');
    foreach ($camps as &$c) {
        $c['pecas'] = array_values(array_map(function ($p) use ($num) {
            $p['posicoes'] = json_decode($p['posicoes'], true) ?: []; $p['temas'] = json_decode($p['temas'] ?? '[]', true) ?: [];
            if ($p['tipo'] === 'composta') $p['arte'] = json_decode($p['arte'], true);
            return $p + ['n' => $num[(int)$p['id']] ?? ['exib' => 0, 'cliq' => 0]];
        }, array_filter($pecas, fn($p) => (int)$p['campanha_id'] === (int)$c['id'])));
    }
    unset($c);
    $pos = [];
    foreach (POSICOES as $k => $v) $pos[$k] = $v + ['w' => FORMATOS[$v['formato']]['w'], 'h' => FORMATOS[$v['formato']]['h'], 'formato_nome' => FORMATOS[$v['formato']]['nome']];
    sai(['campanhas' => $camps, 'anunciantes' => q('select * from anunciantes order by nome'), 'posicoes' => $pos,
        'categorias' => q('select slug, nome from categorias where ativa = 1 order by ordem'), 'hoje' => hoje(),
        'adsense' => ['cliente' => config('adsense_client', ''), 'ads_txt' => ads_txt_ok()]]);

/* Google AdSense: o ID do editor (ca-pub-…) vale para o portal todo; cada bloco de anúncio entra como peça do tipo "adsense"
   numa campanha, e disputa o espaço pelo peso como qualquer patrocinador. Salvar o ID também grava o /ads.txt na raiz. */
case 'adsense_salvar':
    exige('admin');
    $c = strtolower(preg_replace('/\s+/', '', $s('cliente')));
    if ($c !== '' && preg_match('/^(ca-)?pub-(\d{10,20})$/', $c, $m)) $c = 'ca-pub-' . $m[2];
    elseif ($c !== '') erro('O ID do editor tem o formato ca-pub-0000000000000000 (está no AdSense, em Conta > Informações da conta).');
    run("insert into config (k, v) values ('adsense_client', ?) on conflict(k) do update set v = excluded.v", [$c]);
    $txt = $c ? 'google.com, ' . substr($c, 3) . ", DIRECT, f08c47fec0942fa0\n" : '';
    $raiz = rtrim($_SERVER['DOCUMENT_ROOT'] ?? '', '/\\');
    $gravou = $raiz && $c ? @file_put_contents($raiz . '/ads.txt', $txt) !== false : false;
    // desligou: tira o ads.txt só se for o que o painel gravou (uma linha do Google e nada mais)
    if (!$c && $raiz && is_file($raiz . '/ads.txt') && preg_match('/^google\.com, pub-\d+, DIRECT, f08c47fec0942fa0\s*$/', (string)file_get_contents($raiz . '/ads.txt'))) @unlink($raiz . '/ads.txt');
    sai(['ok' => 1, 'cliente' => $c, 'ads_txt' => $c ? ($gravou && ads_txt_ok()) : false]);


case 'campanha_salvar':
    $u = exige('editor', 'midia');
    $nome_a = $s('anunciante');
    if ($nome_a === '') erro('Diga o anunciante.');
    run('insert or ignore into anunciantes (nome) values (?)', [$nome_a]);
    $aid = (int)q1('select id from anunciantes where nome = ?', [$nome_a])['id'];
    $ini = dia_iso($s('inicio')) ?? hoje();
    $fim = dia_iso($s('fim'));
    if ($fim && $fim < $ini) erro('O fim é antes do início.');
    $peso = max(1, min(10, (int)($in['peso'] ?? 1)));
    $dados = [$aid, $s('nome') ?: 'Campanha', $ini, $fim, $peso, !empty($in['exclusiva']) ? 1 : 0, in_array($s('situacao'), ['ativa', 'pausada', 'encerrada'], true) ? $s('situacao') : 'ativa'];
    if ($id = (int)($in['id'] ?? 0)) run('update campanhas set anunciante_id = ?, nome = ?, inicio = ?, fim = ?, peso = ?, exclusiva = ?, situacao = ? where id = ?', [...$dados, $id]);
    else { run('insert into campanhas (anunciante_id, nome, inicio, fim, peso, exclusiva, situacao, criado, por) values (?, ?, ?, ?, ?, ?, ?, ?, ?)', [...$dados, $agora, $u['nome']]); $id = (int)db()->lastInsertId(); }
    sai(['ok' => 1, 'id' => $id]);

case 'peca_salvar':
    exige('editor', 'midia');
    $cid = (int)($in['campanha_id'] ?? 0);
    if (!q1('select 1 from campanhas where id = ?', [$cid])) erro('Campanha não encontrada.');
    $pos = array_values(array_filter((array)($in['posicoes'] ?? []), fn($p) => isset(POSICOES[$p])));
    if (!$pos) erro('Escolha pelo menos uma posição.');
    $temas = array_values(array_filter(array_map('strval', (array)($in['temas'] ?? []))));
    $link = $s('link');
    if ($link !== '' && !preg_match('#^(https?://|/)#', $link)) $link = 'https://' . $link;
    $id = (int)($in['id'] ?? 0);
    $velha = $id ? q1('select * from pecas where id = ?', [$id]) : null;
    $tipo = $velha['tipo'] ?? ($s('tipo') === 'adsense' ? 'adsense' : 'imagem');
    $arte = $tipo === 'composta' ? $velha['arte'] : $s('arte');
    if ($tipo === 'adsense') {
        $arte = preg_replace('/\D/', '', $arte);
        if (!preg_match('/^\d{6,14}$/', $arte)) erro('Informe o ID do bloco de anúncio (o número de data-ad-slot, no AdSense em Anúncios > Por bloco de anúncios).');
        if (!config('adsense_client')) erro('Salve antes o ID do editor do AdSense (ca-pub-…), no topo desta tela.');
    } elseif ($arte === '') erro('Envie a arte.');
    $dados = [$cid, $s('nome') ?: 'Peça', $tipo, $arte, $s('arte_movel') ?: null, $link ?: null, (int)($in['w'] ?? 0), (int)($in['h'] ?? 0), json_encode($pos), json_encode($temas), in_array($s('situacao'), ['ativa', 'pausada'], true) ? $s('situacao') : 'ativa'];
    if ($velha) run('update pecas set campanha_id = ?, nome = ?, tipo = ?, arte = ?, arte_movel = ?, link = ?, w = ?, h = ?, posicoes = ?, temas = ?, situacao = ? where id = ?', [...$dados, $id]);
    else { run('insert into pecas (campanha_id, nome, tipo, arte, arte_movel, link, w, h, posicoes, temas, situacao) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', $dados); $id = (int)db()->lastInsertId(); }
    sai(['ok' => 1, 'id' => $id]);

case 'numeros':
    exige('editor', 'midia');
    $de = dia_iso($s('de')) ?? (new DateTimeImmutable('-29 days'))->format('Y-m-d');
    $ate = dia_iso($s('ate')) ?? hoje();
    $cid = (int)($in['campanha_id'] ?? 0);
    $onde = 'd.dia between ? and ?'; $p = [$de, $ate];
    if ($cid) { $onde .= ' and p.campanha_id = ?'; $p[] = $cid; }
    sai([
        'de' => $de, 'ate' => $ate,
        'por_dia' => q("select d.dia, sum(d.exib) exib, sum(d.cliq) cliq from dias d join pecas p on p.id = d.peca_id where $onde group by d.dia order by d.dia", $p),
        'por_peca' => q("select p.id, p.nome, d.pos, sum(d.exib) exib, sum(d.cliq) cliq from dias d join pecas p on p.id = d.peca_id where $onde group by p.id, d.pos order by exib desc", $p),
        'por_aparelho' => q("select d.disp, sum(d.exib) exib, sum(d.cliq) cliq from dias d join pecas p on p.id = d.peca_id where $onde group by d.disp", $p),
    ]);

/* ---------- telas no modelo do painel da UC ---------- */
case 'uc_midia':
    exige('editor', 'midia');
    $tot = [];
    foreach (q("select p.campanha_id c, sum(d.exib) e, sum(d.cliq) k from dias d join pecas p on p.id = d.peca_id where d.pos <> 'apoiadores' group by p.campanha_id") as $l) $tot[(int)$l['c']] = [(int)$l['e'], (int)$l['k']];
    $pecas = q("select * from pecas where situacao <> 'removida' order by id");
    $camps = array_map(function ($c) use ($pecas, $tot) {
        $l = array_values(array_map(function ($p) {
            $p['id'] = (int)$p['id']; $p['campanha_id'] = (int)$p['campanha_id']; $p['w'] = (int)$p['w']; $p['h'] = (int)$p['h'];
            $p['posicoes'] = array_values(array_filter(json_decode($p['posicoes'], true) ?: [], fn($x) => isset(POSICOES[$x])));
            $p['temas'] = json_decode($p['temas'] ?? '[]', true) ?: [];
            if ($p['tipo'] === 'composta') $p['arte'] = json_decode($p['arte'], true);
            return $p;
        }, array_filter($pecas, fn($p) => (int)$p['campanha_id'] === (int)$c['id'])));
        return ['id' => (int)$c['id'], 'anunciante_id' => (int)$c['anunciante_id'], 'anunciante' => $c['anunciante'], 'nome' => $c['nome'], 'inicio' => $c['inicio'], 'fim' => $c['fim'],
            'exclusiva' => (int)$c['exclusiva'], 'preferencial' => (int)$c['peso'] > 1 ? 1 : 0, 'situacao' => $c['situacao'] === 'encerrada' ? 'ativa' : $c['situacao'], 'por' => $c['por'],
            'pecas' => $l, 'exib' => $tot[(int)$c['id']][0] ?? 0, 'cliq' => $tot[(int)$c['id']][1] ?? 0];
    }, q('select c.*, a.nome anunciante from campanhas c join anunciantes a on a.id = c.anunciante_id order by a.nome collate nocase, c.id desc'));
    sai(['hoje' => hoje(), 'inicio' => q1('select min(dia) d from dias')['d'] ?? hoje(), 'campanhas' => $camps,
        'anunciantes' => q('select id, nome from anunciantes order by nome collate nocase'),
        'temas' => q('select slug, nome from categorias where ativa = 1 order by ordem'),
        'adsense' => ['cliente' => config('adsense_client', ''), 'ads_txt' => ads_txt_ok()]]);

case 'campanha_situacao':
    exige('editor', 'midia');
    run('update campanhas set situacao = ? where id = ?', [$s('situacao') === 'pausada' ? 'pausada' : 'ativa', (int)($in['id'] ?? 0)]);
    sai(['ok' => 1]);

case 'peca_mudar': // troca parcial: só o que vier (nome, link, lugares, assuntos, situação, arte)
    exige('editor', 'midia');
    $p = q1('select * from pecas where id = ?', [(int)($in['id'] ?? 0)]) ?? erro('Banner não encontrado.', 404);
    $m = [];
    if (array_key_exists('nome', $in)) $m['nome'] = mb_substr($s('nome'), 0, 80) ?: 'Banner';
    if (array_key_exists('link', $in)) { $l = $s('link'); if ($l !== '' && !preg_match('#^(https?://|/)#', $l)) $l = 'https://' . $l; $m['link'] = $l ?: null; }
    if (array_key_exists('posicoes', $in)) $m['posicoes'] = json_encode(array_values(array_filter((array)$in['posicoes'], fn($x) => isset(POSICOES[$x]))));
    if (array_key_exists('temas', $in)) $m['temas'] = json_encode(array_values(array_map('strval', (array)$in['temas'])));
    if (array_key_exists('situacao', $in)) $m['situacao'] = in_array($s('situacao'), ['ativa', 'pausada', 'removida'], true) ? $s('situacao') : $p['situacao'];
    if ($s('arte') !== '' && $p['tipo'] === 'imagem') { $m['arte'] = $s('arte'); $m['w'] = (int)($in['w'] ?? 0); $m['h'] = (int)($in['h'] ?? 0); }
    if ($m) run('update pecas set ' . implode(', ', array_map(fn($k) => "$k = ?", array_keys($m))) . ' where id = ?', [...array_values($m), $p['id']]);
    sai(['ok' => 1]);

case 'apoiadores':
    exige('editor', 'midia');
    $desde = (new DateTimeImmutable('-29 days'))->format('Y-m-d');
    sai(['lista' => q("select a.*, coalesce(sum(d.exib), 0) exib, coalesce(sum(d.cliq), 0) cliq from apoiadores a left join dias d on d.peca_id = a.id + 1000000 and d.pos = 'apoiadores' and d.dia >= ?
        group by a.id order by a.ordem, a.id", [$desde])]);

case 'apoiador_salvar':
    exige('editor', 'midia');
    if ($s('nome') === '') erro('Diga o nome do parceiro.');
    $l = $s('link'); if ($l !== '' && !preg_match('#^https?://#', $l)) $l = 'https://' . $l;
    if ($id = (int)($in['id'] ?? 0)) {
        run('update apoiadores set nome = ?, link = ?' . ($s('logo') ? ', logo = ?' : '') . ' where id = ?', array_merge([$s('nome'), $l ?: null], $s('logo') ? [$s('logo')] : [], [$id]));
    } else {
        if ($s('logo') === '') erro('Envie o logo.');
        run('insert into apoiadores (nome, logo, link, ordem, ativo) values (?, ?, ?, (select coalesce(max(ordem), 0) + 1 from apoiadores), 1)', [$s('nome'), $s('logo'), $l ?: null]);
    }
    sai(['ok' => 1]);

case 'apoiador_ligar':
    exige('editor', 'midia');
    run('update apoiadores set ativo = ? where id = ?', [!empty($in['ativo']) ? 1 : 0, (int)($in['id'] ?? 0)]);
    sai(['ok' => 1]);

case 'apoiador_mover':
    exige('editor', 'midia');
    $l = array_column(q('select id from apoiadores order by ordem, id'), 'id');
    $k = array_search((int)($in['id'] ?? 0), array_map('intval', $l), true);
    $j = $k === false ? false : $k + ((int)($in['passo'] ?? 1) > 0 ? 1 : -1);
    if ($k !== false && isset($l[$j])) { [$l[$k], $l[$j]] = [$l[$j], $l[$k]]; }
    foreach ($l as $i => $id) run('update apoiadores set ordem = ? where id = ?', [$i + 1, $id]);
    sai(['ok' => 1]);

/* ---------- relatórios e devolutiva (mesmo mecanismo do portal da UC) ---------- */
case 'relatorios':
    exige('editor', 'midia');
    $de = dia_iso($s('de')) ?? (new DateTimeImmutable('-29 days'))->format('Y-m-d');
    $ate = dia_iso($s('ate')) ?? hoje();
    $ult = fn(string $tipo) => array_column(q('select alvo, max(quando) q from envios where tipo = ? group by alvo', [$tipo]), 'q', 'alvo');
    $an = q("select a.id, a.nome, coalesce(sum(d.exib), 0) exib, coalesce(sum(d.cliq), 0) cliq from anunciantes a
        left join campanhas c on c.anunciante_id = a.id left join pecas p on p.campanha_id = c.id
        left join dias d on d.peca_id = p.id and d.pos <> 'apoiadores' and d.dia between ? and ? group by a.id order by exib desc, a.nome", [$de, $ate]);
    $ap = q("select a.id, a.nome, a.ativo, coalesce(sum(d.exib), 0) exib, coalesce(sum(d.cliq), 0) cliq from apoiadores a
        left join dias d on d.peca_id = a.id + 1000000 and d.pos = 'apoiadores' and d.dia between ? and ? group by a.id order by a.ordem", [$de, $ate]);
    $tot = q1("select coalesce(sum(exib), 0) exib, coalesce(sum(cliq), 0) cliq from dias where pos <> 'apoiadores' and dia between ? and ?", [$de, $ate]);
    // campanhas que terminaram nos últimos 60 dias e ainda não tiveram devolutiva depois do fim
    $falta = q("select c.id, c.nome, c.inicio, c.fim, a.id anunciante_id, a.nome anunciante from campanhas c join anunciantes a on a.id = c.anunciante_id
        where c.fim < ? and c.fim >= ? and not exists (select 1 from envios e where e.tipo = 'anunciante' and e.alvo = a.id and e.quando > c.fim) order by c.fim",
        [hoje(), (new DateTimeImmutable('-60 days'))->format('Y-m-d')]);
    sai(['de' => $de, 'ate' => $ate, 'inicio' => q1('select min(dia) d from dias')['d'] ?? null, 'anunciantes' => $an, 'apoiadores' => $ap, 'total' => $tot,
        'enviados_a' => $ult('anunciante'), 'enviados_p' => $ult('apoiador'), 'sem_devolutiva' => $falta]);

case 'relatorio':
    exige('editor', 'midia');
    $de = dia_iso($s('de')) ?? (new DateTimeImmutable('-29 days'))->format('Y-m-d');
    $ate = dia_iso($s('ate')) ?? hoje();
    $dias = max(1, (int)((strtotime($ate) - strtotime($de)) / 86400) + 1);
    $de_ant = date('Y-m-d', strtotime("$de -$dias days")); $ate_ant = date('Y-m-d', strtotime("$de -1 day"));
    $inicio = q1('select min(dia) d from dias')['d'] ?? null;
    if ($apo = (int)($in['apoiador'] ?? 0)) {
        $a = q1('select * from apoiadores where id = ?', [$apo]) ?? erro('Parceiro não encontrado.', 404);
        $sel = fn(string $cols, string $grupo = '', ?array $per = null) => q("select $cols from dias d where d.peca_id = ? and d.pos = 'apoiadores' and d.dia between ? and ? $grupo", [$apo + 1000000, ...($per ?? [$de, $ate])]);
        sai(['tipo' => 'apoiador', 'alvo' => $a, 'de' => $de, 'ate' => $ate, 'inicio' => $inicio,
            'total' => $sel('coalesce(sum(exib), 0) exib, coalesce(sum(cliq), 0) cliq')[0], 'anterior' => $sel('coalesce(sum(exib), 0) exib, coalesce(sum(cliq), 0) cliq', '', [$de_ant, $ate_ant])[0],
            'por_dia' => $sel('d.dia, sum(exib) exib, sum(cliq) cliq', 'group by d.dia order by d.dia'), 'por_aparelho' => $sel('d.disp, sum(exib) exib, sum(cliq) cliq', 'group by d.disp order by exib desc'),
            'envios' => q("select * from envios where tipo = 'apoiador' and alvo = ? order by id desc limit 20", [$apo])]);
    }
    $aid = (int)($in['anunciante'] ?? 0);
    $a = q1('select * from anunciantes where id = ?', [$aid]) ?? erro('Anunciante não encontrado.', 404);
    $cid = (int)($in['campanha'] ?? 0);
    $w = 'c.anunciante_id = ?'; $p = [$aid];
    if ($cid) { $w .= ' and c.id = ?'; $p[] = $cid; }
    $j = 'from dias d join pecas p on p.id = d.peca_id join campanhas c on c.id = p.campanha_id';
    $sel = fn(string $cols, string $grupo = '', ?array $per = null) => q("select $cols $j where $w and d.pos <> 'apoiadores' and d.dia between ? and ? $grupo", [...$p, ...($per ?? [$de, $ate])]);
    $pecas = q('select p.* from pecas p join campanhas c on c.id = p.campanha_id where ' . $w . ' order by p.id', $p);
    foreach ($pecas as &$pc) { $pc['posicoes'] = json_decode($pc['posicoes'], true) ?: []; if ($pc['tipo'] === 'composta') $pc['arte'] = json_decode($pc['arte'], true); }
    unset($pc);
    $pos = [];
    foreach (POSICOES as $k => $v) $pos[$k] = $v + ['w' => FORMATOS[$v['formato']]['w'], 'h' => FORMATOS[$v['formato']]['h']];
    sai(['tipo' => 'anunciante', 'alvo' => $a, 'de' => $de, 'ate' => $ate, 'inicio' => $inicio, 'campanha' => $cid ?: null,
        'campanhas' => q('select * from campanhas where anunciante_id = ? order by inicio desc', [$aid]), 'pecas' => $pecas, 'posicoes' => $pos,
        'total' => $sel('coalesce(sum(d.exib), 0) exib, coalesce(sum(d.cliq), 0) cliq')[0],
        'anterior' => $sel('coalesce(sum(d.exib), 0) exib, coalesce(sum(d.cliq), 0) cliq', '', [$de_ant, $ate_ant])[0],
        'por_dia' => $sel('d.dia, sum(d.exib) exib, sum(d.cliq) cliq', 'group by d.dia order by d.dia'),
        'por_posicao' => $sel('d.pos, sum(d.exib) exib, sum(d.cliq) cliq', 'group by d.pos order by exib desc'),
        'por_peca' => $sel('p.id, p.nome, sum(d.exib) exib, sum(d.cliq) cliq', 'group by p.id order by exib desc'),
        'por_campanha' => $sel('c.id, c.nome, sum(d.exib) exib, sum(d.cliq) cliq', 'group by c.id order by exib desc'),
        'por_aparelho' => $sel('d.disp, sum(d.exib) exib, sum(d.cliq) cliq', 'group by d.disp order by exib desc'),
        'envios' => q("select * from envios where tipo = 'anunciante' and alvo = ? order by id desc limit 20", [$aid]),
        'prints' => q('select * from prints where anunciante = ? order by id desc', [$aid])]);

case 'envio_marcar':
    $u = exige('editor', 'midia');
    $tipo = $s('tipo') === 'apoiador' ? 'apoiador' : 'anunciante';
    $de = dia_iso($s('de')); $ate = dia_iso($s('ate'));
    if (!$de || !$ate) erro('Período inválido.');
    run('insert into envios (tipo, alvo, de, ate, quando, por) values (?, ?, ?, ?, ?, ?)', [$tipo, (int)($in['alvo'] ?? 0), $de, $ate, hoje(), $u['nome']]);
    sai(['ok' => 1]);

case 'print_salvar':
    $u = exige('editor', 'midia');
    $aid = (int)($in['anunciante'] ?? 0);
    if (!q1('select 1 from anunciantes where id = ?', [$aid])) erro('Anunciante não encontrado.', 404);
    if (!preg_match('#^/portal/m/\d{4}/\d{2}/[a-f0-9]{20}\.(jpg|png|webp)$#', $s('arquivo'))) erro('Print inválido.');
    run('insert into prints (anunciante, arquivo, legenda, quando, por) values (?, ?, ?, ?, ?)', [$aid, $s('arquivo'), mb_substr($s('legenda'), 0, 160), hoje(), $u['nome']]);
    sai(['ok' => 1]);

case 'print_tirar':
    exige('editor', 'midia');
    run('delete from prints where id = ?', [(int)($in['id'] ?? 0)]);
    sai(['ok' => 1]);

/* ---------- site, Academy e clientes (o que era do /admin) ---------- */
case 'colecao':
    exige('admin');
    $nome = $s('nome');
    if (!in_array($nome, COL_TODAS, true)) erro('Lista desconhecida.', 404);
    $nomes = fn(string $c, string $campo) => array_map(fn($r) => ['id' => $r['id'], 'nome' => $r[$campo] ?? $r['id']], registros($c));
    sai(['itens' => registros($nome), 'editavel' => in_array($nome, COL_EDITA, true),
        'aux' => ['orgs' => $nomes('orgs', 'name'), 'cursos' => $nomes('cursos', 'title'), 'modulos' => $nomes('modulos', 'title'), 'categorias_curso' => $nomes('categorias_curso', 'name')]]);

case 'registro_salvar':
    exige('admin');
    $col = $s('colecao');
    if (!in_array($col, COL_EDITA, true)) erro('Esta lista não pode ser editada.', 403);
    $dados = is_array($in['dados'] ?? null) ? $in['dados'] : erro('Dados inválidos.');
    $id = $s('id') ?: bin2hex(random_bytes(8));
    $velho = q1('select dados from registros where colecao = ? and id = ?', [$col, $id]);
    $d = array_merge($velho ? json_decode($velho['dados'], true) : ['created_at' => $agora], $dados, ['id' => $id, 'updated_at' => $agora]);
    if (in_array($col, ['eventos', 'materiais', 'cursos', 'categorias_curso', 'aulas', 'orgs'], true) || array_key_exists('slug', $d)) {
        $d['slug'] = $d['slug'] ?? '';
        $d['slug'] = slug_de((string)($d['slug'] ?: ($d['title'] ?? $d['name'] ?? '')));
        if ($d['slug'] === '') erro('Diga o título ou o endereço.');
        foreach (registros($col) as $o) if ($o['id'] !== $id && ($o['slug'] ?? '') === $d['slug']) erro('Já existe outro item com este endereço.');
    }
    $ordem = (int)($d['sort_order'] ?? 0);
    run('insert into registros (colecao, id, dados, ordem, atualizado) values (?, ?, ?, ?, ?) on conflict(colecao, id) do update set dados = excluded.dados, ordem = excluded.ordem, atualizado = excluded.atualizado',
        [$col, $id, json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), $ordem, $agora]);
    sai(['ok' => 1, 'id' => $id]);

case 'registro_excluir':
    exige('admin');
    $col = $s('colecao');
    if (!in_array($col, COL_EDITA, true)) erro('Esta lista não pode ser editada.', 403);
    run('delete from registros where colecao = ? and id = ?', [$col, $s('id')]);
    sai(['ok' => 1]);

case 'arquivo64':
    exige('admin');
    $bin = base64_decode(preg_replace('#^data:[^,]+,#', '', (string)($in['dados'] ?? '')), true);
    if ($bin === false || $bin === '') erro('O arquivo não chegou. Tente de novo.');
    if (strlen($bin) > 20 * 1024 * 1024) erro('O arquivo passa de 20 MB.');
    if (!str_starts_with($bin, '%PDF')) erro('Envie um PDF.');
    $sub = date('Y') . '/' . date('m');
    $dir = pasta_dados() . '/midia/' . $sub;
    if (!is_dir($dir)) mkdir($dir, 0750, true);
    $nome = bin2hex(random_bytes(10)) . '.pdf';
    if (file_put_contents("$dir/$nome", $bin) === false) erro('Não foi possível guardar o arquivo.', 500);
    @chmod("$dir/$nome", 0640);
    sai(['url' => "/portal/m/$sub/$nome"]);

/* ---------- editorias e autores ---------- */
case 'editorias':
    exige('editor');
    sai(['categorias' => q("select c.*, (select count(*) from artigos a where a.categoria_id = c.id and a.estado <> 'lixeira') n from categorias c order by ordem"),
        'autores' => q("select u.*, (select count(*) from artigos a where a.autor_id = u.id and a.estado <> 'lixeira') n from autores u order by nome")]);

case 'categoria_salvar':
    exige('editor');
    $nome = $s('nome');
    if ($nome === '') erro('Diga o nome da editoria.');
    $cor = preg_match('/^#[0-9a-f]{6}$/i', $s('cor')) ? $s('cor') : '#2f5bea';
    if ($id = (int)($in['id'] ?? 0)) run('update categorias set nome = ?, cor = ?, ordem = ?, ativa = ? where id = ?', [$nome, $cor, (int)($in['ordem'] ?? 0), !empty($in['ativa']) ? 1 : 0, $id]);
    else {
        $slug = slug_de($nome);
        if (q1('select 1 from categorias where slug = ?', [$slug])) erro('Já existe uma editoria com este nome.');
        run('insert into categorias (slug, nome, cor, ordem) values (?, ?, ?, ?)', [$slug, $nome, $cor, (int)($in['ordem'] ?? 99)]);
    }
    sai(['ok' => 1]);

case 'autor_salvar':
    exige('editor');
    $nome = $s('nome');
    if ($nome === '') erro('Diga o nome.');
    if ($id = (int)($in['id'] ?? 0)) run('update autores set nome = ?, papel = ?, bio = ?, colunista = ? where id = ?', [$nome, $s('papel') ?: null, $s('bio') ?: null, !empty($in['colunista']) ? 1 : 0, $id]);
    else {
        $slug = slug_de($nome);
        if (q1('select 1 from autores where slug = ?', [$slug])) erro('Já existe um autor com este nome.');
        run('insert into autores (slug, nome, papel, bio, colunista) values (?, ?, ?, ?, ?)', [$slug, $nome, $s('papel') ?: null, $s('bio') ?: null, !empty($in['colunista']) ? 1 : 0]);
    }
    sai(['ok' => 1]);

/* ---------- equipe ---------- */
case 'equipe':
    exige();
    sai(['usuarios' => q('select u.id, u.nome, u.email, u.papel, u.ativo, u.criado, u.ultimo, (u.senha is not null) ativado,
        exists(select 1 from convites c where c.usuario_id = u.id and c.expira > ?) convite from usuarios u order by u.ativo desc, u.nome', [time()]), 'papeis' => PAPEIS]);

case 'usuario_salvar':
    $quem = exige();
    $papel = $s('papel');
    if (!isset(PAPEIS[$papel])) erro('Papel inválido.');
    $email = strtolower($s('email'));
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) erro('E-mail inválido.');
    if ($s('nome') === '') erro('Diga o nome.');
    if ($id = (int)($in['id'] ?? 0)) {
        if ($id === (int)$quem['id'] && $papel !== 'admin') erro('Você não pode tirar o seu próprio acesso de administrador.');
        run('update usuarios set nome = ?, email = ?, papel = ? where id = ?', [$s('nome'), $email, $papel, $id]);
        sai(['ok' => 1]);
    }
    if (q1('select 1 from usuarios where email = ?', [$email])) erro('Este e-mail já está na equipe.');
    run('insert into usuarios (nome, email, papel, criado) values (?, ?, ?, ?)', [$s('nome'), $email, $papel, $agora]);
    sai(['ok' => 1, 'link' => novo_convite((int)db()->lastInsertId())]);

case 'usuario_papel':
    $quem = exige();
    $id = (int)($in['id'] ?? 0);
    if (!isset(PAPEIS[$s('papel')])) erro('Papel inválido.');
    if ($id === (int)$quem['id']) erro('Você não pode mudar o seu próprio acesso.');
    run('update usuarios set papel = ? where id = ?', [$s('papel'), $id]);
    sai(['ok' => 1]);

case 'usuario_link':
    exige();
    $id = (int)($in['id'] ?? 0);
    if (!q1('select 1 from usuarios where id = ? and ativo = 1', [$id])) erro('Pessoa não encontrada.');
    sai(['link' => novo_convite($id)]);

case 'usuario_ativo':
    $quem = exige();
    $id = (int)($in['id'] ?? 0);
    if ($id === (int)$quem['id']) erro('Você não pode desativar a si mesmo.');
    run('update usuarios set ativo = ? where id = ?', [!empty($in['ativo']) ? 1 : 0, $id]);
    if (empty($in['ativo'])) run('delete from sessoes where usuario_id = ?', [$id]);
    sai(['ok' => 1]);

case 'senha_trocar':
    $u = exige('editor', 'redacao', 'midia');
    $atual = q1('select senha from usuarios where id = ?', [$u['id']]);
    if (!password_verify($s('atual'), (string)$atual['senha'])) erro('A senha atual não confere.');
    if ($e = senha_ok($s('nova'))) erro($e);
    run('update usuarios set senha = ? where id = ?', [password_hash($s('nova'), PASSWORD_DEFAULT), $u['id']]);
    sai(['ok' => 1]);

default:
    erro('Ação desconhecida.', 404);
}
