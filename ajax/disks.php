<?php
/**
 * Ops Disk Doluluk - read-only endpoint.
 * Uses GLPI's own Item_Disk::getFromItem() method so the records match
 * the storage-unit tab shown by GLPI itself.
 */

require_once dirname(__DIR__, 3) . '/inc/includes.php';

header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('X-Content-Type-Options: nosniff');

function ops_disk_json_error(int $status, string $message): void
{
    http_response_code($status);
    echo json_encode(
        ['error' => $message],
        JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
    );
    exit;
}

Session::checkLoginUser();

if (!Session::haveRight(Computer::$rightname, READ)) {
    ops_disk_json_error(403, 'Bilgisayar envanterini görüntüleme yetkiniz yok.');
}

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

if ($ids === [] || count($ids) > 250) {
    ops_disk_json_error(400, 'Geçersiz bilgisayar listesi.');
}

/**
 * Recognize Windows C: and D: labels in mountpoint, name or device.
 * Accepts C:, C:\, C:/ and strings beginning with a drive prefix.
 */
function ops_disk_drive_letter(array $disk): ?string
{
    foreach (['mountpoint', 'name', 'device'] as $field) {
        $value = strtoupper(trim((string)($disk[$field] ?? '')));
        if ($value === '') {
            continue;
        }

        if (preg_match('/^([CD]):(?:[\\\\\/].*)?$/', $value, $matches)) {
            return $matches[1];
        }

        if (preg_match('/^([CD]):$/', $value, $matches)) {
            return $matches[1];
        }
    }

    return null;
}

$computers = [];

try {
    foreach ($ids as $computerId) {
        $computer = new Computer();

        // Match GLPI's own item-level visibility check.
        if (!$computer->getFromDB($computerId) || !$computer->can($computerId, READ)) {
            continue;
        }

        $drives = [];
        $iterator = Item_Disk::getFromItem($computer);

        foreach ($iterator as $disk) {
            if ((int)($disk['is_deleted'] ?? 0) !== 0) {
                continue;
            }

            $letter = ops_disk_drive_letter($disk);
            if ($letter === null) {
                continue;
            }

            $total = (float)($disk['totalsize'] ?? 0);
            $free  = (float)($disk['freesize'] ?? 0);

            if ($total <= 0) {
                continue;
            }

            $free = max(0, min($total, $free));
            $used = $total - $free;
            $percent = round(($used / $total) * 100, 1);

            // If duplicate inventory rows exist for a drive, keep the row
            // returned last by the core item-disk iterator (normally one row).
            $drives[$letter] = [
                'letter'    => $letter,
                'percent'   => $percent,
                'total_gib' => round($total / 1024, 1),
                'used_gib'  => round($used / 1024, 1),
                'free_gib'  => round($free / 1024, 1),
            ];
        }

        if ($drives !== []) {
            $computers[(string)$computerId] = $drives;
        }
    }
} catch (Throwable $e) {
    Toolbox::logInFile(
        'opsdiskdisplay',
        'Disk endpoint error: ' . $e->getMessage() . PHP_EOL
    );
    ops_disk_json_error(500, 'Disk bilgileri GLPI üzerinden okunamadı. GLPI hata günlüğünü kontrol edin.');
}

echo json_encode(
    ['computers' => $computers],
    JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
);
