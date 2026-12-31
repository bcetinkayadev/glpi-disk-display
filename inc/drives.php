<?php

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
