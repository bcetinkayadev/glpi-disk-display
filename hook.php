<?php
function plugin_opsdiskdisplay_install()
{
    // Read-only extension: no GLPI inventory table or record is changed.
    return true;
}

function plugin_opsdiskdisplay_uninstall()
{
    return true;
}
