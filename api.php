<?php
header('Content-Type: application/json; charset=utf-8');

if (isset($_GET['q'])) {                       // pencarian kota
    $url = 'https://geocoding-api.open-meteo.com/v1/search?count=1&language=id&name=' . urlencode($_GET['q']);
} elseif (isset($_GET['aq'])) {                // kualitas udara
    $p = array_intersect_key($_GET, array_flip(['latitude', 'longitude', 'current']));
    $url = 'https://air-quality-api.open-meteo.com/v1/air-quality?' . http_build_query($p);
} else {                                       // cuaca
    $allow = ['latitude', 'longitude', 'current', 'hourly', 'daily', 'timezone', 'forecast_days'];
    $p = array_intersect_key($_GET, array_flip($allow));
    $url = 'https://api.open-meteo.com/v1/forecast?' . http_build_query($p);
}

$out = @file_get_contents($url, false, stream_context_create(['http' => ['timeout' => 10]]));
if ($out === false) {
    http_response_code(502);
    echo json_encode(['error' => 'Gagal mengambil data']);
    exit;
}
echo $out;