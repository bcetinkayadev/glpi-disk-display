<?php

function plugin_opsdiskdisplay_install()
{
    // Mevcut GLPI disk envanteri salt okunur kullanılır; tablo oluşturulmaz.
    return true;
}

function plugin_opsdiskdisplay_uninstall()
{
    return true;
}
