# Disk Display for GLPI

**English** · [Türkçe](README.tr.md)

Show C: and D: disk usage in the GLPI Computers list, using existing inventory data.

[Download ZIP](https://github.com/bcetinkayadev/glpi-disk-display/releases/download/v1.0.2/glpi-disk-display-1.0.2.zip) · [SHA-256](https://github.com/bcetinkayadev/glpi-disk-display/releases/download/v1.0.2/glpi-disk-display-1.0.2.zip.sha256) · [Release history](CHANGELOG.md)

| Release | Plugin directory | Integration environment |
| --- | --- | --- |
| `1.0.2` · Preview | `opsdiskdisplay` | GLPI 12.0.2 · PHP 8.4 · MariaDB 11.8 |

## In GLPI

![Drive usage in the Computers list](docs/images/drives.png)

On DEMO-PC-04, C is 94% full and D is 46% full. Computers with one recorded drive take one line. Agent Control adds the status dots and RDP Shadow adds the connection buttons.

*GLPI 12.0.2 · Turkish interface · Demo data*

## First run

Open the Computers list. Hover over a drive to inspect its used, free and total capacity. Compare it with the Storage tab. At 80%, 90% and 95% the bar changes to yellow, orange and red respectively. Missing drives have no bar.

## Installation

A computer with disk inventory and a profile that can read it.

1. Back up the GLPI database and files. Start with a staging instance.
2. Download `glpi-disk-display-1.0.2.zip` from the release assets and check its SHA-256 digest against the accompanying file.
3. Extract into GLPI’s `plugins/` directory. Check for `plugins/opsdiskdisplay/setup.php` with a single enclosing folder.
4. Install and activate the plugin in GLPI. The current interface is in Turkish.

## Operational notes

The endpoint reads at most 250 computer IDs per request and checks each record. It creates no inventory tables. Disable the plugin and reload the list to remove the column.

## Upgrade and rollback

Disable the plugin and keep a copy of its directory. Extract a clean package under the same key. Run the GLPI update action when prompted and reactivate. To roll back, restore the matching database snapshot and files together.

A previous installation under a different plugin key requires a separate migration. Check table names and configuration on a copy before removing the original plugin. The `archive/` tags are historical comparisons.

## Verification

Installation and activation were checked in an isolated GLPI environment with empty inventory. Check any device, directory, session or mail integration in a controlled deployment. To run the focused checks and build the installable ZIP from this checkout, use the following commands.

```sh
php tests/run.php
python3 scripts/build.py
```

[Change history](CHANGELOG.md) · [Security](SECURITY.md) · [Contributing](https://github.com/bcetinkayadev/glpi-disk-display/blob/main/CONTRIBUTING.md) · [GPL-2.0-or-later](LICENSE)
