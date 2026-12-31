<?php
if (!defined('GLPI_ROOT')) { http_response_code(404); exit; }
require_once __DIR__ . '/hook.php';
use Glpi\Plugin\Hooks;

define('PLUGIN_OPSDISKDISPLAY_VERSION', '1.0.2');
define('PLUGIN_OPSDISKDISPLAY_MIN_GLPI', '12.0.0');
define('PLUGIN_OPSDISKDISPLAY_MAX_GLPI', '12.0.99');

function plugin_init_opsdiskdisplay()
{
    global $PLUGIN_HOOKS;

    // Asset paths are relative to the plugin's public/ directory in GLPI 12.
    $PLUGIN_HOOKS[Hooks::ADD_JAVASCRIPT]['opsdiskdisplay'][] = 'js/disks.js';
    $PLUGIN_HOOKS[Hooks::ADD_CSS]['opsdiskdisplay'][] = 'css/disks.css';
    $PLUGIN_HOOKS['csrf_compliant']['opsdiskdisplay'] = true;
}

function plugin_version_opsdiskdisplay()
{
    return [
        'name'         => 'Ops Disk Doluluk Görünümü',
        'version'      => PLUGIN_OPSDISKDISPLAY_VERSION,
        'author'       => 'bcetinkayadev',
        'license'      => 'GPL-2.0-or-later',
        'homepage'     => 'https://github.com/bcetinkayadev/glpi-disk-display',
        'requirements' => [
            'glpi' => [
                'min' => PLUGIN_OPSDISKDISPLAY_MIN_GLPI,
                'max' => PLUGIN_OPSDISKDISPLAY_MAX_GLPI,
            ],
        ],
    ];
}

function plugin_opsdiskdisplay_check_prerequisites()
{
    if (version_compare(PHP_VERSION, '8.2.0', '<')) {
        echo 'PHP 8.2 veya üzeri gereklidir.';
        return false;
    }
    return true;
}

function plugin_opsdiskdisplay_check_config($verbose = false)
{
    return true;
}
