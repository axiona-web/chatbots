<?php
$origin = isset($_SERVER['HTTP_ORIGIN']) ? $_SERVER['HTTP_ORIGIN'] : '';
$allowed = ['https://axiona-group.sk', 'https://www.axiona-group.sk'];
if (in_array($origin, $allowed)) {
    header('Access-Control-Allow-Origin: ' . $origin);
} else {
    header('Access-Control-Allow-Origin: https://axiona-group.sk');
}
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json; charset=UTF-8');

// Adresa Make webhooku (tabuľka axiona-dopyty) je len na serveri v send-config.php, nie v kóde webu.
// Vzor: send-config.example.php. Súbor send-config.php sa do repozitára neukladá.
$config = [];
if (is_file(__DIR__ . '/send-config.php')) {
    $loaded = include __DIR__ . '/send-config.php';
    if (is_array($loaded)) {
        $config = $loaded;
    }
}
$hook = isset($config['make_webhook']) && is_string($config['make_webhook']) ? trim($config['make_webhook']) : '';
if ($hook !== '' && (strpos($hook, 'https://') !== 0 || strpos($hook, 'SEM_VLOZTE') !== false)) {
    $hook = '';
}

// Kontrola nasadenia bez odoslania dopytu: GET send.php?ping=1 → verzia a či je nastavená tabuľka
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['ping'])) {
    echo json_encode(['ok' => true, 'v' => 2, 'sheet' => $hook !== '']);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['ok' => false]);
    exit;
}

date_default_timezone_set('Europe/Bratislava');

// Obmedzenie počtu odoslaní z jednej IP adresy (ochrana tabuľky a schránky pred zaplavením)
function rate_limited($limit, $window) {
    $ip = isset($_SERVER['REMOTE_ADDR']) ? $_SERVER['REMOTE_ADDR'] : 'unknown';
    $file = rtrim(sys_get_temp_dir(), '/') . '/axiona-send-' . hash('sha256', $ip) . '.json';
    $now = time();
    $hits = [];
    if (is_file($file)) {
        $old = json_decode((string) @file_get_contents($file), true);
        if (is_array($old)) {
            foreach ($old as $t) {
                if (is_int($t) && $t > $now - $window) {
                    $hits[] = $t;
                }
            }
        }
    }
    if (count($hits) >= $limit) {
        return true;
    }
    $hits[] = $now;
    @file_put_contents($file, json_encode($hits), LOCK_EX);
    return false;
}

$data = json_decode(file_get_contents('php://input'), true);
if (!is_array($data)) {
    $data = [];
}

// Honeypot: vyplnené skryté pole company_website = robot → rovnaká úspešná odpoveď, e-mail sa neodošle
if (isset($data['company_website']) && is_scalar($data['company_website']) && trim((string) $data['company_website']) !== '') {
    echo json_encode(['ok' => true]);
    exit;
}

if (rate_limited(8, 3600)) {
    http_response_code(429);
    echo json_encode(['ok' => false, 'error' => 'limit']);
    exit;
}

// Text z formulára: bez HTML značiek, orezaný
function field($data, $key) {
    return isset($data[$key]) && is_scalar($data[$key]) ? trim(strip_tags((string) $data[$key])) : '';
}
// Hodnota do hlavičky e-mailu: bez zalomení riadkov (ochrana proti vloženiu ďalších hlavičiek)
function header_safe($value) {
    return trim(str_replace(["\r", "\n"], ' ', $value));
}
// UTF-8 hlavička podľa RFC 2047
function mime_utf8($value) {
    return '=?UTF-8?B?' . base64_encode($value) . '?=';
}

$zdroj          = field($data, 'zdroj');
$meno           = field($data, 'meno');
$firma          = field($data, 'firma');
$email          = field($data, 'email');
$telefon        = field($data, 'telefon');
$web            = field($data, 'web');
$pocet_maklerov = field($data, 'pocet_maklerov');
$sprava         = field($data, 'sprava');
$stranka        = field($data, 'stranka');
$cas            = date('d.m.Y H:i');

$clen_ru = null;
if (array_key_exists('clen_ru', $data)) {
    $v = $data['clen_ru'];
    $clen_ru = ($v === true || $v === 1 || $v === '1' || $v === 'true' || $v === 'áno') ? 'áno' : 'nie';
}

// Povinné údaje každého dopytu (rovnaké pravidlá ako validateLead v site.js): meno a priezvisko, firma, e-mail, telefón
$name_parts = array_filter(preg_split('/\s+/u', $meno), function ($p) {
    return mb_strlen(preg_replace('/[^\p{L}]/u', '', $p)) >= 2;
});
$phone_digits = preg_replace('/\D/', '', $telefon);
if (count($name_parts) < 2 || mb_strlen($firma) < 2 || !filter_var($email, FILTER_VALIDATE_EMAIL)
        || !preg_match('/^[+0-9 ()\/-]+$/', $telefon) || strlen($phone_digits) < 9) {
    echo json_encode(['ok' => false, 'error' => 'missing']);
    exit;
}

$to      = 'office@axiona-group.sk';
$subject = mime_utf8(header_safe('Nový dopyt – ' . ($zdroj !== '' ? $zdroj : 'web') . ' – ' . $meno));

// Povinné polia (meno, firma, e-mail, telefón), zdroj a čas sú vždy; ostatné len ak sú vyplnené
$lines = [
    ['Zdroj',          $zdroj !== '' ? $zdroj : 'web', true],
    ['Meno',           $meno,           true],
    ['Firma',          $firma,          true],
    ['E-mail',         $email,          true],
    ['Telefón',        $telefon,        true],
    ['Web',            $web,            false],
    ['Počet maklérov', $pocet_maklerov, false],
    ['Člen RÚ',        $clen_ru === null ? '' : $clen_ru, false],
    ['Správa',         $sprava,         false],
    ['Stránka',        $stranka,        false],
    ['Čas',            $cas,            true],
];

$body = "Nový dopyt z axiona-group.sk\n\n";
foreach ($lines as $l) {
    if ($l[2] || $l[1] !== '') {
        $body .= $l[0] . ': ' . wordwrap($l[1], 900, "\n", true) . "\n";
    }
}

$headers  = "MIME-Version: 1.0\r\n";
$headers .= "Content-Type: text/plain; charset=UTF-8\r\n";
$headers .= "Content-Transfer-Encoding: 8bit\r\n";
$headers .= "From: office@axiona-group.sk\r\n";
$reply = header_safe($email);
if (filter_var($reply, FILTER_VALIDATE_EMAIL)) {
    $headers .= "Reply-To: $reply\r\n";
}
$headers .= "X-Mailer: PHP\r\n";

// Lokálny test: AXIONA_MAIL_DUMP=/cesta/subor.txt zapíše e-mail do súboru namiesto odoslania
$dump = getenv('AXIONA_MAIL_DUMP');
if ($dump) {
    $ok = file_put_contents($dump, "To: $to\r\nSubject: $subject\r\n$headers\r\n$body") !== false;
} else {
    $ok = mail($to, $subject, $body, $headers);
}

// Zápis do tabuľky: celý pôvodný dopyt ide do Make webhooku zo servera
$sheet = false;
if ($hook !== '') {
    unset($data['company_website']);
    $json = json_encode($data, JSON_UNESCAPED_UNICODE);
    if (function_exists('curl_init')) {
        $ch = curl_init($hook);
        curl_setopt_array($ch, [
            CURLOPT_POST => true,
            CURLOPT_POSTFIELDS => $json,
            CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CONNECTTIMEOUT => 4,
            CURLOPT_TIMEOUT => 8,
        ]);
        curl_exec($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        $sheet = $code >= 200 && $code < 300;
    } else {
        $ctx = stream_context_create(['http' => ['method' => 'POST', 'header' => "Content-Type: application/json\r\n", 'content' => $json, 'timeout' => 8, 'ignore_errors' => true]]);
        $res = @file_get_contents($hook, false, $ctx);
        $sheet = $res !== false && isset($http_response_header[0]) && preg_match('/\s2\d\d\s/', $http_response_header[0]);
    }
}

echo json_encode(['ok' => $ok || $sheet, 'mail' => $ok, 'sheet' => $sheet]);
