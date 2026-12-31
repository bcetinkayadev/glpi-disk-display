<?php
/** Read-only endpoint for C: and D: disk utilization. */
include('../../../inc/includes.php');

header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('X-Content-Type-Options: nosniff');

function ops_disk_json_error(int $status, string $message): void
{
    http_response_code($status);
    echo json_encode(['error' => $message], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

Session::checkLoginUser();
if (!Session::haveRight('computer', READ)) {
    ops_disk_json_error(403, 'Bilgisayar envanterini görüntüleme yetkiniz yok.');
}

global $DB;
$rawIds = (string)($_GET['ids'] ?? '');
if ($rawIds === '') {
    ops_disk_json_error(400, 'Bilgisayar kimlikleri gönderilmedi.');
}

$ids = [];
foreach (explode(',', $rawIds) as $rawId) {
    if (ctype_digit($rawId)) {
        $id = (int)$rawId;
        if ($id > 0) {
            $ids[$id] = $id;
        }
    }
}
$ids = array_values($ids);
if (count($ids) === 0 || count($ids) > 250) {
    ops_disk_json_error(400, 'Geçersiz bilgisayar listesi.');
}

// Enforce the same per-computer visibility rules as the GLPI list itself.
$computer = new Computer();
$visibleIds = [];
foreach ($ids as $computerId) {
    if ($computer->getFromDB($computerId) && $computer->can($computerId, READ)) {
        $visibleIds[] = $computerId;
    }
}
if ($visibleIds === []) {
    echo json_encode(['computers' => []], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function ops_disk_drive_letter(array $row): ?string
{
    foreach (['mountpoint', 'name', 'device'] as $field) {
        $value = strtoupper(trim((string)($row[$field] ?? '')));
        if ($value === '') {
            continue;
        }
        if (preg_match('/(?:^|[^A-Z])([CD]):(?:$|[\\\\\/\\s])/u', $value, $matches)) {
            return $matches[1];
        }
        if (preg_match('/^([CD]):$/', $value, $matches)) {
            return $matches[1];
        }
    }
    return null;
}

$result = [];
try {
    $iterator = $DB->request([
        'SELECT' => ['items_id', 'name', 'device', 'mountpoint', 'totalsize', 'freesize', 'date_mod', 'id'],
        'FROM' => 'glpi_items_disks',
        'WHERE' => [
            'itemtype' => 'Computer',
            'items_id' => $visibleIds,
            'is_deleted' => 0,
        ],
        'ORDER' => ['date_mod' => 'DESC', 'id' => 'DESC'],
    ]);

    foreach ($iterator as $row) {
        $computerId = (int)$row['items_id'];
        $letter = ops_disk_drive_letter($row);
        if ($letter === null) {
            continue;
        }

        $total = (float)($row['totalsize'] ?? 0);
        $free = (float)($row['freesize'] ?? 0);
        if ($total <= 0) {
            continue;
        }
        $free = max(0, min($total, $free));
        $used = $total - $free;
        $percent = round(($used / $total) * 100, 1);

        if (!isset($result[$computerId])) {
            $result[$computerId] = [];
        }
        // The query is newest first; keep the newest record for each letter.
        if (!isset($result[$computerId][$letter])) {
            // GLPI stores totalsize/freesize in MiB.
            $result[$computerId][$letter] = [
                'letter' => $letter,
                'percent' => $percent,
                'total_gib' => round($total / 1024, 1),
                'used_gib' => round($used / 1024, 1),
                'free_gib' => round($free / 1024, 1),
                'date_mod' => $row['date_mod'] ?? null,
            ];
        }
    }
} catch (Throwable $e) {
    Toolbox::logInFile('opsdiskdisplay', 'Disk query failed: ' . $e->getMessage() . PHP_EOL);
    ops_disk_json_error(500, 'Disk bilgileri okunurken veritabanı hatası oluştu.');
}

echo json_encode(['computers' => $result], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
