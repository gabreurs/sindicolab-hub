<?php
// Compatibilidade com o PHP do cPanel da SíndicoLab, que não tem mbstring nem DOM ligados.
// Só define o que faltar; onde a extensão existe, nada muda.
declare(strict_types=1);

if (!function_exists('mb_substr')) {
    function mb_substr(string $s, int $ini, ?int $tam = null, ?string $enc = null): string {
        $c = preg_split('//u', $s, -1, PREG_SPLIT_NO_EMPTY) ?: [];
        return implode('', array_slice($c, $ini, $tam));
    }
}
if (!function_exists('mb_strlen')) {
    function mb_strlen(string $s, ?string $enc = null): int { return (int)preg_match_all('/./us', $s); }
}
const _MAIUSC = ['Á', 'À', 'Â', 'Ã', 'Ä', 'É', 'È', 'Ê', 'Ë', 'Í', 'Ì', 'Î', 'Ï', 'Ó', 'Ò', 'Ô', 'Õ', 'Ö', 'Ú', 'Ù', 'Û', 'Ü', 'Ç', 'Ñ'];
const _MINUSC = ['á', 'à', 'â', 'ã', 'ä', 'é', 'è', 'ê', 'ë', 'í', 'ì', 'î', 'ï', 'ó', 'ò', 'ô', 'õ', 'ö', 'ú', 'ù', 'û', 'ü', 'ç', 'ñ'];
if (!function_exists('mb_strtolower')) {
    function mb_strtolower(string $s, ?string $enc = null): string { return str_replace(_MAIUSC, _MINUSC, strtolower($s)); }
}
if (!function_exists('mb_strtoupper')) {
    function mb_strtoupper(string $s, ?string $enc = null): string { return str_replace(_MINUSC, _MAIUSC, strtoupper($s)); }
}
