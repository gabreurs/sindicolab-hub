<?php
// Academy sem o Supabase: o React fala com /portal/academy/api do mesmo jeito que falava com o Supabase
// (src/integrations/supabase/phpClient.ts). Os dados ficam em registros (SQLite) e as regras de acesso, que no Supabase
// eram o RLS, ficam aqui: cada tabela diz quem lê e quem escreve, linha por linha.
// Para voltar ao Supabase: exportar as coleções para as tabelas de mesmo nome e trocar o cliente no React.
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function ac_sai(array $r, int $cod = 200): never { http_response_code($cod); echo json_encode($r, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
function ac_erro(string $msg, int $cod = 400, string $codigo = ''): never { ac_sai(['error' => ['message' => $msg, 'code' => $codigo ?: null]], $cod); }

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') ac_erro('Método não permitido.', 405);
$origem = $_SERVER['HTTP_ORIGIN'] ?? $_SERVER['HTTP_REFERER'] ?? '';
if (parse_url($origem, PHP_URL_HOST) !== preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? '') || ($_SERVER['HTTP_X_ACADEMY'] ?? '') !== '1') ac_erro('Pedido recusado.', 403);
$in = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($in)) ac_erro('Pedido inválido.');

/* ---------- tabelas: nome do Supabase -> coleção em registros ---------- */
const AC_TAB = [
    'courses' => 'cursos', 'course_categories' => 'categorias_curso', 'course_modules' => 'modulos', 'course_lessons' => 'aulas',
    'course_delivery_sources' => 'fontes', 'course_materials' => 'materiais_curso', 'organizations' => 'orgs', 'organization_domains' => 'dominios',
    'organization_branding' => 'marcas', 'organization_course_catalog' => 'catalogo', 'organization_memberships' => 'membros',
    'organization_invites' => 'convites_org', 'profiles' => 'pessoas', 'enrollments' => 'matriculas', 'course_progress' => 'progresso',
    'lesson_progress' => 'progresso_aula', 'user_course_list' => 'minha_lista', 'course_entitlements' => 'direitos', 'course_comments' => 'comentarios_curso',
    'lesson_comments' => 'comentarios_aula', 'course_reviews' => 'avaliacoes', 'access_requests' => 'pedidos_acesso', 'newsletter_subscribers' => 'newsletter', 'analytics_events' => 'metricas',
];
// relações usadas nos select com parênteses
const AC_REL = ['course_modules.course_lessons' => ['muitos', 'module_id'], 'organization_course_catalog.courses' => ['um', 'course_id']];
// linhas que são "de alguém" (user_id)
const AC_DONO = ['enrollments', 'course_progress', 'lesson_progress', 'user_course_list', 'course_entitlements', 'course_comments', 'lesson_comments', 'course_reviews'];

/* ---------- quem está logado ---------- */
function ac_conta(): ?array {
    static $c = false;
    if ($c !== false) return $c;
    $t = $_COOKIE['sl_academy'] ?? '';
    $c = null;
    if ($t !== '') {
        $s = q1('select usuario from acad_sessoes where hash = ? and expira > ?', [hash('sha256', $t), time()]);
        if ($s) $c = q1('select id, email, criado from acad_contas where id = ?', [$s['usuario']]);
    }
    return $c;
}
function ac_papeis(): array {
    static $p = null;
    if ($p !== null) return $p;
    $eu = ac_conta();
    $p = $eu ? array_values(array_filter(registros('membros'), fn($m) => ($m['user_id'] ?? '') === $eu['id'] && !empty($m['is_active']))) : [];
    return $p;
}
function ac_plat(): bool { foreach (ac_papeis() as $m) if ($m['role'] === 'platform_admin') return true; return false; }
function ac_admin_de(?string $org): bool { if (ac_plat()) return true; foreach (ac_papeis() as $m) if ($m['role'] === 'org_admin' && $m['organization_id'] === $org) return true; return false; }
function ac_orgs_admin(): array { return array_column(array_filter(ac_papeis(), fn($m) => $m['role'] === 'org_admin'), 'organization_id'); }
/** Organizações de um usuário (para o admin da organização ver progresso e perfil dos membros dele). */
function ac_orgs_de(string $uid): array { return array_column(array_filter(registros('membros'), fn($m) => ($m['user_id'] ?? '') === $uid), 'organization_id'); }
function ac_admin_do_usuario(string $uid): bool { if (ac_plat()) return true; return (bool)array_intersect(ac_orgs_admin(), ac_orgs_de($uid)); }

function ac_sessao(?array $c): ?array {
    if (!$c) return null;
    $p = array_values(array_filter(registros('pessoas'), fn($x) => $x['id'] === $c['id']))[0] ?? [];
    return ['access_token' => 'php', 'refresh_token' => '', 'token_type' => 'bearer', 'expires_at' => time() + 86400 * 30,
        'user' => ['id' => $c['id'], 'email' => $c['email'], 'user_metadata' => ['full_name' => $p['full_name'] ?? null], 'created_at' => $c['criado']]];
}
function ac_entrar_como(string $uid): array {
    $t = bin2hex(random_bytes(32));
    run('insert into acad_sessoes (hash, usuario, expira) values (?, ?, ?)', [hash('sha256', $t), $uid, time() + 86400 * 30]);
    setcookie('sl_academy', $t, ['expires' => time() + 86400 * 30, 'path' => '/', 'secure' => !empty($_SERVER['HTTPS']), 'httponly' => true, 'samesite' => 'Lax']);
    return ac_sessao(q1('select id, email, criado from acad_contas where id = ?', [$uid]));
}
function ac_uuid(): string { $b = random_bytes(16); $b[6] = chr(ord($b[6]) & 0x0f | 0x40); $b[8] = chr(ord($b[8]) & 0x3f | 0x80); return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($b), 4)); }

/* ---------- regras de acesso (o RLS) ---------- */
function ac_le(string $t, array $r): bool {
    $eu = ac_conta(); $id = $eu['id'] ?? null;
    switch ($t) {
        case 'courses': return ($r['status'] ?? '') === 'published' || ac_plat() || ac_admin_de($r['owner_org_id'] ?? null);
        case 'course_categories': case 'course_modules': case 'course_lessons': case 'organizations': case 'organization_domains':
        case 'organization_branding': case 'organization_course_catalog': case 'course_comments': case 'lesson_comments': case 'course_reviews': return true;
        case 'course_delivery_sources': case 'course_materials': return (bool)$eu;
        case 'organization_memberships': return $id && (($r['user_id'] ?? '') === $id || ac_admin_de($r['organization_id'] ?? null));
        case 'organization_invites': return $id && (strcasecmp((string)($r['email'] ?? ''), $eu['email']) === 0 || ac_admin_de($r['organization_id'] ?? null));
        case 'profiles': return $id && ($r['id'] === $id || ac_admin_do_usuario($r['id']));
        case 'access_requests': return $id && ac_admin_de($r['organization_id'] ?? null);
        case 'newsletter_subscribers': case 'analytics_events': return ac_plat();
        default: return in_array($t, AC_DONO, true) && $id && (($r['user_id'] ?? '') === $id || ac_admin_do_usuario((string)($r['user_id'] ?? '')));
    }
}
function ac_escreve(string $t, array $r, string $op): bool {
    $eu = ac_conta(); $id = $eu['id'] ?? null;
    switch ($t) {
        case 'access_requests': return $op === 'insert' || ($id && ac_admin_de($r['organization_id'] ?? null));
        case 'newsletter_subscribers': case 'analytics_events': return $op === 'insert' || ac_plat();
        case 'organization_branding': case 'organization_domains': case 'organization_course_catalog': case 'organization_invites':
            return $id && ac_admin_de($r['organization_id'] ?? null);
        case 'organization_memberships': return ac_plat() || ($id && $op !== 'insert' && ac_admin_de($r['organization_id'] ?? null));
        case 'profiles': return $id && ($r['id'] === $id || ac_plat());
        case 'course_entitlements': return ac_plat();
        case 'course_comments': case 'lesson_comments':
            return $id && (($r['user_id'] ?? '') === $id || ac_admin_de($r['organization_id'] ?? null));
        default:
            if (in_array($t, AC_DONO, true)) return $id && ($r['user_id'] ?? '') === $id;
            return ac_plat(); // catálogo da plataforma: só quem administra
    }
}
/** O que quem não entrou não vê: o endereço do vídeo e do curso. */
function ac_limpa(string $t, array $r): array {
    if (ac_conta()) return $r;
    if ($t === 'courses') unset($r['embed_url']);
    if ($t === 'course_lessons' && empty($r['is_preview'])) unset($r['video_url'], $r['video_id']);
    return $r;
}

/* ---------- consulta no formato do Supabase ---------- */
function ac_bate(array $r, array $filtros): bool {
    foreach ($filtros as [$col, $op, $v]) {
        $x = $r[$col] ?? null;
        $ok = match ($op) {
            'eq' => is_bool($v) ? (bool)$x === $v : (string)$x === (string)$v && $x !== null,
            'neq' => is_bool($v) ? (bool)$x !== $v : (string)$x !== (string)$v,
            'is' => $v === null ? $x === null : (bool)$x === (bool)$v,
            'not' => $v === null ? $x !== null : (string)$x !== (string)$v,
            'in' => in_array((string)$x, array_map('strval', (array)$v), true),
            default => true,
        };
        if (!$ok) return false;
    }
    return true;
}
function ac_linhas(string $t): array { return array_values(array_filter(registros(AC_TAB[$t]), fn($r) => ac_le($t, $r))); }
/** "a, b, rel(c, d)" em partes, respeitando os parênteses. */
function ac_partes(string $cols): array {
    $out = []; $buf = ''; $n = 0;
    foreach (str_split($cols) as $ch) {
        if ($ch === '(') $n++;
        if ($ch === ')') $n--;
        if ($ch === ',' && $n === 0) { $out[] = trim($buf); $buf = ''; continue; }
        $buf .= $ch;
    }
    if (trim($buf) !== '') $out[] = trim($buf);
    return $out;
}
function ac_colunas(string $t, array $r, string $cols): array {
    $r = ac_limpa($t, $r);
    $out = [];
    foreach (ac_partes($cols === '' ? '*' : $cols) as $c) {
        if ($c === '*') { $out += $r; continue; }
        if (preg_match('/^(\w+)\((.*)\)$/s', $c, $m)) {
            [$_, $rel, $sub] = $m;
            $def = AC_REL["$t.$rel"] ?? null;
            if (!$def) continue;
            $filhos = ac_linhas($rel);
            if ($def[0] === 'muitos') {
                $l = array_values(array_filter($filhos, fn($f) => ($f[$def[1]] ?? null) === $r['id']));
                usort($l, fn($a, $b) => (int)($a['sort_order'] ?? 0) <=> (int)($b['sort_order'] ?? 0));
                $out[$rel] = array_map(fn($f) => ac_colunas($rel, $f, $sub), $l);
            } else {
                $f = array_values(array_filter($filhos, fn($f) => $f['id'] === ($r[$def[1]] ?? null)))[0] ?? null;
                $out[$rel] = $f ? ac_colunas($rel, $f, $sub) : null;
            }
            continue;
        }
        $out[$c] = $r[$c] ?? null;
    }
    return $out;
}
function ac_grava(string $t, array $r): void {
    run('insert into registros (colecao, id, dados, ordem, atualizado) values (?, ?, ?, ?, ?) on conflict(colecao, id) do update set dados = excluded.dados, ordem = excluded.ordem, atualizado = excluded.atualizado',
        [AC_TAB[$t], (string)$r['id'], json_encode($r, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), (int)($r['sort_order'] ?? 0), date('c')]);
}

/* ---------- e-mail (convite e nova senha) ---------- */
function ac_link(string $email, string $tipo, array $dados = []): string {
    $t = bin2hex(random_bytes(24));
    run('insert into acad_tokens (hash, email, tipo, dados, expira) values (?, ?, ?, ?, ?)', [hash('sha256', $t), strtolower($email), $tipo, json_encode($dados), time() + 86400 * 7]);
    $host = $_SERVER['HTTP_HOST'] ?? 'sindicolab.com.br';
    return "https://$host/academy/definir-senha?token=$t" . ($tipo === 'recuperar' ? '#type=recovery' : '');
}
function ac_email(string $para, string $assunto, string $texto): bool {
    $host = preg_replace('/^www\./', '', preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? 'sindicolab.com.br'));
    $de = 'nao-responda@' . (str_contains($host, 'sindicolab') ? $host : 'sindicolab.com.br');
    $cab = "From: SíndicoLab Academy <$de>\r\nContent-Type: text/plain; charset=utf-8\r\nMIME-Version: 1.0";
    return @mail($para, '=?UTF-8?B?' . base64_encode($assunto) . '?=', $texto, $cab);
}

/* ---------- ações ---------- */
$acao = (string)($in['acao'] ?? '');
switch ($acao) {
case 'sessao':
    ac_sai(['session' => ac_sessao(ac_conta())]);

case 'entrar':
    $email = strtolower(trim((string)($in['email'] ?? '')));
    $chave = 'acad:' . $email;
    run('delete from tentativas where quando < ?', [time() - 900]);
    if ((int)(q1('select count(*) n from tentativas where chave = ?', [$chave])['n'] ?? 0) >= 8) ac_erro('Muitas tentativas. Espere 15 minutos.', 429);
    $c = q1('select id, senha from acad_contas where email = ?', [$email]);
    if (!$c || !$c['senha'] || !password_verify((string)($in['password'] ?? ''), $c['senha'])) {
        run('insert into tentativas (chave, quando) values (?, ?)', [$chave, time()]);
        ac_erro('E-mail ou senha incorretos.', 400, 'invalid_credentials');
    }
    ac_sai(['session' => ac_entrar_como($c['id'])]);

case 'cadastrar':
    $email = strtolower(trim((string)($in['email'] ?? '')));
    $senha = (string)($in['password'] ?? '');
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) ac_erro('E-mail inválido.');
    if (strlen($senha) < 8) ac_erro('A senha precisa de pelo menos 8 caracteres.');
    if (q1('select 1 from acad_contas where email = ?', [$email])) ac_erro('Este e-mail já tem acesso. Entre com a sua senha.', 400, 'user_already_exists');
    $id = ac_uuid();
    run('insert into acad_contas (id, email, senha, criado) values (?, ?, ?, ?)', [$id, $email, password_hash($senha, PASSWORD_BCRYPT), date('c')]);
    ac_grava('profiles', ['id' => $id, 'email' => $email, 'full_name' => trim((string)($in['full_name'] ?? '')) ?: null, 'avatar_url' => null, 'created_at' => date('c')]);
    // convite pendente vira acesso na organização; sem convite, aluno da SíndicoLab
    $conv = array_values(array_filter(registros('convites_org'), fn($i) => strcasecmp($i['email'] ?? '', $email) === 0 && ($i['status'] ?? '') === 'pending'));
    $plat = array_values(array_filter(registros('orgs'), fn($o) => !empty($o['is_platform'])))[0]['id'] ?? null;
    foreach ($conv ?: [['organization_id' => $plat, 'role' => 'student']] as $i) {
        if (!$i['organization_id']) continue;
        ac_grava('organization_memberships', ['id' => ac_uuid(), 'organization_id' => $i['organization_id'], 'user_id' => $id, 'role' => $i['role'] ?? 'student', 'is_active' => true, 'created_at' => date('c'), 'email' => $email]);
        if (!empty($i['id'])) { $i['status'] = 'accepted'; ac_grava('organization_invites', $i); }
    }
    ac_sai(['session' => ac_entrar_como($id)]);

case 'sair':
    if ($t = $_COOKIE['sl_academy'] ?? '') run('delete from acad_sessoes where hash = ?', [hash('sha256', $t)]);
    setcookie('sl_academy', '', ['expires' => 1, 'path' => '/', 'secure' => !empty($_SERVER['HTTPS']), 'httponly' => true, 'samesite' => 'Lax']);
    ac_sai(['ok' => true]);

case 'senha': // updateUser({ password })
    $eu = ac_conta() ?? ac_erro('Sua sessão acabou. Peça um novo link.', 401);
    $senha = (string)($in['password'] ?? '');
    if (strlen($senha) < 8) ac_erro('A senha precisa de pelo menos 8 caracteres.');
    run('update acad_contas set senha = ? where id = ?', [password_hash($senha, PASSWORD_BCRYPT), $eu['id']]);
    ac_sai(['user' => ac_sessao($eu)['user']]);

case 'recuperar': // resetPasswordForEmail
    $email = strtolower(trim((string)($in['email'] ?? '')));
    if (q1('select 1 from acad_contas where email = ?', [$email])) {
        ac_email($email, 'Defina sua senha da SíndicoLab Academy', "Olá!\n\nPara definir uma nova senha, abra o link abaixo (vale por 7 dias):\n\n" . ac_link($email, 'recuperar') . "\n\nSe você não pediu, ignore este e-mail.\n\nSíndicoLab Academy");
    }
    ac_sai(['ok' => true]); // não revela se o e-mail existe

case 'token': // link do e-mail (convite ou nova senha) vira sessão
    $tk = q1('select * from acad_tokens where hash = ? and expira > ?', [hash('sha256', (string)($in['token'] ?? '')), time()]);
    if (!$tk) ac_erro('Este link já foi usado ou venceu.', 400, 'otp_expired');
    run('delete from acad_tokens where hash = ?', [$tk['hash']]);
    $c = q1('select id from acad_contas where email = ?', [$tk['email']]);
    if (!$c) {
        $id = ac_uuid();
        run('insert into acad_contas (id, email, senha, criado) values (?, ?, null, ?)', [$id, $tk['email'], date('c')]);
        ac_grava('profiles', ['id' => $id, 'email' => $tk['email'], 'full_name' => null, 'avatar_url' => null, 'created_at' => date('c')]);
        $c = ['id' => $id];
    }
    $d = json_decode($tk['dados'], true) ?: [];
    if ($tk['tipo'] === 'convite' && !empty($d['organization_id'])) {
        $ja = array_filter(registros('membros'), fn($m) => $m['user_id'] === $c['id'] && $m['organization_id'] === $d['organization_id']);
        if (!$ja) ac_grava('organization_memberships', ['id' => ac_uuid(), 'organization_id' => $d['organization_id'], 'user_id' => $c['id'], 'role' => $d['role'] ?? 'student', 'is_active' => true, 'created_at' => date('c'), 'email' => $tk['email']]);
        foreach (registros('convites_org') as $i) if (strcasecmp($i['email'] ?? '', $tk['email']) === 0 && $i['organization_id'] === $d['organization_id'] && $i['status'] === 'pending') { $i['status'] = 'accepted'; ac_grava('organization_invites', $i); }
    }
    ac_sai(['session' => ac_entrar_como($c['id']), 'evento' => $tk['tipo'] === 'recuperar' ? 'PASSWORD_RECOVERY' : 'SIGNED_IN']);

case 'convidar': // functions.invoke('invite-user')
    $b = (array)($in['body'] ?? []);
    $org = (string)($b['organization_id'] ?? '');
    $email = strtolower(trim((string)($b['email'] ?? '')));
    $papel = in_array($b['role'] ?? 'student', ['student', 'org_admin'], true) ? $b['role'] : 'student';
    if (!ac_conta()) ac_erro('Entre de novo.', 401);
    if (!ac_admin_de($org)) ac_erro('Seu acesso não permite convidar nesta organização.', 403);
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) ac_erro('E-mail inválido.');
    $o = array_values(array_filter(registros('orgs'), fn($x) => $x['id'] === $org))[0] ?? ac_erro('Organização não encontrada.', 404);
    $ativos = count(array_filter(registros('membros'), fn($m) => $m['organization_id'] === $org && !empty($m['is_active'])));
    if (!empty($o['user_limit']) && $ativos >= (int)$o['user_limit']) ac_sai(['error' => 'user_limit_reached', 'message' => 'A organização chegou ao limite de usuários.'], 409);
    $contaId = q1('select id from acad_contas where email = ?', [$email])['id'] ?? null;
    if ($contaId && array_filter(registros('membros'), fn($m) => $m['user_id'] === $contaId && $m['organization_id'] === $org && !empty($m['is_active']))) ac_sai(['error' => 'already_member', 'message' => 'Esta pessoa já tem acesso.'], 409);
    foreach (registros('convites_org') as $i) if (strcasecmp($i['email'] ?? '', $email) === 0 && $i['organization_id'] === $org && $i['status'] === 'pending') ac_sai(['error' => 'duplicate', 'message' => 'Já existe um convite pendente para este e-mail.'], 409);
    ac_grava('organization_invites', ['id' => ac_uuid(), 'organization_id' => $org, 'email' => $email, 'role' => $papel, 'status' => 'pending', 'created_at' => date('c'), 'expires_at' => date('c', time() + 86400 * 7)]);
    $link = ac_link($email, 'convite', ['organization_id' => $org, 'role' => $papel]);
    $enviado = ac_email($email, 'Seu acesso à ' . ($o['name'] ?? 'SíndicoLab') . ' Academy', "Olá!\n\nVocê recebeu acesso à Academy de " . ($o['name'] ?? 'SíndicoLab') . ". Para criar sua senha e entrar, abra o link abaixo (vale por 7 dias):\n\n$link\n\nSíndicoLab Academy");
    ac_sai(['ok' => true, 'email_enviado' => $enviado, 'link' => $link]);

case 'arquivo': // storage.upload (logo e banner da marca, capas)
    if (!ac_conta() || (!ac_plat() && !ac_orgs_admin())) ac_erro('Seu acesso não permite enviar arquivos.', 403);
    $bin = base64_decode(preg_replace('#^data:[^,]+,#', '', (string)($in['dados'] ?? '')), true);
    if ($bin === false || $bin === '') ac_erro('O arquivo não chegou.');
    if (strlen($bin) > 8 * 1024 * 1024) ac_erro('O arquivo passa de 8 MB.');
    $info = @getimagesizefromstring($bin);
    $ext = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif'][$info['mime'] ?? ''] ?? (str_starts_with($bin, '%PDF') ? 'pdf' : null);
    if (!$ext) ac_erro('Envie JPG, PNG, WebP, GIF ou PDF.');
    $sub = date('Y') . '/' . date('m');
    $dir = pasta_dados() . '/midia/' . $sub;
    if (!is_dir($dir)) mkdir($dir, 0750, true);
    $nome = bin2hex(random_bytes(10)) . '.' . $ext;
    if (file_put_contents("$dir/$nome", $bin) === false) ac_erro('Não foi possível guardar o arquivo.', 500);
    @chmod("$dir/$nome", 0640);
    ac_sai(['url' => "/portal/m/$sub/$nome"]);

case 'rpc':
    if (($in['nome'] ?? '') !== 'resolve_tenant_by_hostname') ac_erro('Função desconhecida.', 404);
    $h = strtolower((string)($in['args']['p_hostname'] ?? ''));
    $d = array_values(array_filter(registros('dominios'), fn($x) => strtolower($x['hostname'] ?? '') === $h))[0] ?? null;
    $o = $d ? (array_values(array_filter(registros('orgs'), fn($x) => $x['id'] === $d['organization_id']))[0] ?? null) : null;
    ac_sai(['data' => $o ? [$o] : []]);

case 'consulta':
    $t = (string)($in['tabela'] ?? '');
    if (!isset(AC_TAB[$t])) ac_erro("Tabela $t não existe.", 404);
    $op = (string)($in['op'] ?? 'select');
    $filtros = array_map(fn($f) => [(string)$f[0], (string)$f[1], $f[2] ?? null], (array)($in['filtros'] ?? []));
    $agora = date('c');
    $eu = ac_conta();
    $todas = registros(AC_TAB[$t]);
    if ($op === 'select') {
        $l = array_values(array_filter($todas, fn($r) => ac_le($t, $r) && ac_bate($r, $filtros)));
        foreach (array_reverse((array)($in['ordem'] ?? [])) as [$col, $asc]) {
            usort($l, function ($a, $b) use ($col, $asc) {
                $x = $a[$col] ?? null; $y = $b[$col] ?? null;
                $c = is_numeric($x) && is_numeric($y) ? $x <=> $y : strcmp((string)$x, (string)$y);
                return $asc ? $c : -$c;
            });
        }
        $total = count($l);
        if (isset($in['limite'])) $l = array_slice($l, 0, (int)$in['limite']);
        if (!empty($in['head'])) ac_sai(['data' => null, 'count' => $total]);
        $l = array_map(fn($r) => ac_colunas($t, $r, (string)($in['colunas'] ?? '*')), $l);
        ac_sai(['data' => $l, 'count' => !empty($in['contar']) ? $total : null]);
    }
    $carga = $in['dados'] ?? [];
    $lista = array_is_list((array)$carga) && $carga !== [] ? $carga : [$carga];
    $salvos = [];
    if ($op === 'insert' || $op === 'upsert') {
        $conf = array_map('trim', explode(',', (string)($in['conflito'] ?? 'id')));
        foreach ($lista as $novo) {
            $novo = (array)$novo;
            if (in_array($t, AC_DONO, true) && $eu && empty($novo['user_id'])) $novo['user_id'] = $eu['id'];
            $velho = null;
            if ($op === 'upsert') foreach ($todas as $r) { if (array_reduce($conf, fn($ok, $c) => $ok && isset($novo[$c]) && (string)($r[$c] ?? '') === (string)$novo[$c], true)) { $velho = $r; break; } }
            if ($velho) {
                if (!ac_escreve($t, $velho, 'update')) ac_erro('Sem permissão para alterar este registro.', 403, '42501');
                $r = array_merge($velho, $novo, ['id' => $velho['id'], 'updated_at' => $agora]);
            } else {
                $r = array_merge(['id' => ac_uuid(), 'created_at' => $agora], $novo, ['updated_at' => $agora]);
            }
            if (!ac_escreve($t, $r, $velho ? 'update' : 'insert')) ac_erro('Sem permissão para gravar aqui.', 403, '42501');
            ac_grava($t, $r);
            $salvos[] = $r;
        }
    } elseif ($op === 'update' || $op === 'delete') {
        if (!$filtros) ac_erro('Faltou o filtro.', 400);
        foreach ($todas as $r) {
            if (!ac_le($t, $r) || !ac_bate($r, $filtros)) continue;
            if (!ac_escreve($t, $r, $op)) ac_erro('Sem permissão para alterar este registro.', 403, '42501');
            if ($op === 'delete') { run('delete from registros where colecao = ? and id = ?', [AC_TAB[$t], $r['id']]); $salvos[] = $r; continue; }
            $n = array_merge($r, (array)$carga, ['id' => $r['id'], 'updated_at' => $agora]);
            if (!ac_escreve($t, $n, 'update')) ac_erro('Sem permissão para esta alteração.', 403, '42501');
            ac_grava($t, $n);
            $salvos[] = $n;
        }
    } else ac_erro('Operação desconhecida.');
    $salvos = array_map(fn($r) => ac_limpa($t, $r), $salvos);
    ac_sai(['data' => !empty($in['retorna']) ? $salvos : null]);

default:
    ac_erro('Ação desconhecida.', 404);
}
