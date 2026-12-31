<?php
declare(strict_types=1);

$root = dirname(__DIR__);
define('GLPI_ROOT', $root);
function check(bool $valid, string $message): void
{
    if (!$valid) {
        throw new LogicException($message);
    }
}

require $root . '/inc/drives.php';
foreach ([
    [['mountpoint' => 'c:\\'], 'C'],
    [['name' => 'D:'], 'D'],
    [['mountpoint' => '', 'device' => 'd:/archive'], 'D'],
    [['mountpoint' => '/srv'], null],
    [['name' => 'E:'], null],
    [[], null],
] as [$row, $expected]) {
    check(ops_disk_drive_letter($row) === $expected, 'Only system and data drives are displayed');
}
echo "Checks passed.\n";
