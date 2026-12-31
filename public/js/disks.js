(() => {
    'use strict';

    const cellMarker = 'data-ops-disk-cell';
    const tableMarker = 'data-ops-disk-table';

    // Respect GLPI installations hosted below a URL subdirectory.
    const rootDoc = (window.CFG_GLPI && typeof window.CFG_GLPI.root_doc === 'string')
        ? window.CFG_GLPI.root_doc.replace(/\/$/, '')
        : '';
    const endpoint = `${window.location.origin}${rootDoc}/plugins/opsdiskdisplay/ajax/disks.php`;

    function getComputerId(row) {
        const rowId = (row.id || '').match(/(?:item_)?Computer_(\d+)/i);
        if (rowId) return Number(rowId[1]);

        for (const link of row.querySelectorAll('a[href]')) {
            const href = link.getAttribute('href') || '';
            if (!/computer\.form\.php/i.test(href)) continue;

            try {
                const url = new URL(href, window.location.href);
                const id = Number(url.searchParams.get('id'));
                if (Number.isInteger(id) && id > 0) return id;
            } catch (_) {
                const match = href.match(/[?&]id=(\d+)/i);
                if (match) return Number(match[1]);
            }
        }

        for (const input of row.querySelectorAll('input[type="checkbox"]')) {
            const name = input.getAttribute('name') || '';
            const match = name.match(/\[Computer\]\[(\d+)\]/i);
            if (match) return Number(match[1]);
        }

        const dataId = Number(row.getAttribute('data-id'));
        return Number.isInteger(dataId) && dataId > 0 ? dataId : null;
    }

    function getComputerTables() {
        const tables = new Set();
        for (const link of document.querySelectorAll('a[href*="computer.form.php"]')) {
            const table = link.closest('table');
            if (table) tables.add(table);
        }
        return [...tables];
    }

    function addHeader(table) {
        if (table.hasAttribute(tableMarker)) return;

        const headerRows = [...table.querySelectorAll('tr')].filter(
            row => row.querySelectorAll('th').length > 1
        );

        for (const row of headerRows) {
            const header = document.createElement('th');
            header.className = 'ops-disk-heading';
            header.scope = 'col';
            header.textContent = 'Disk Doluluk';
            row.appendChild(header);
        }

        if (headerRows.length > 0) {
            table.setAttribute(tableMarker, '1');
        }
    }

    function createCell() {
        const cell = document.createElement('td');
        cell.className = 'ops-disk-cell';
        cell.setAttribute(cellMarker, '1');
        const pending = document.createElement('span');
        pending.className = 'ops-disk-muted';
        pending.textContent = 'Yükleniyor…';
        cell.appendChild(pending);
        return cell;
    }

    function tone(percent) {
        if (percent >= 95) return 'danger';
        if (percent >= 90) return 'orange';
        if (percent >= 80) return 'warning';
        return 'normal';
    }

    function driveElement(disk) {
        const line = document.createElement('div');
        line.className = 'ops-disk-line';

        const label = document.createElement('span');
        label.className = 'ops-disk-letter';
        label.textContent = `${disk.letter}:`;

        const track = document.createElement('span');
        track.className = 'ops-disk-track';
        track.setAttribute('aria-hidden', 'true');

        const fill = document.createElement('span');
        const color = tone(Number(disk.percent) || 0);
        fill.className = `ops-disk-fill ops-disk-${color}`;
        fill.style.width = `${Math.max(0, Math.min(100, Number(disk.percent) || 0))}%`;
        track.appendChild(fill);

        const percent = document.createElement('span');
        percent.className = `ops-disk-percent ops-disk-text-${color}`;
        percent.textContent = `${Number(disk.percent).toLocaleString('tr-TR', {
            minimumFractionDigits: 0,
            maximumFractionDigits: 1
        })}%`;

        line.title = `${disk.letter}: Kullanılan ${disk.used_gib} GiB / ${disk.total_gib} GiB; Boş ${disk.free_gib} GiB`;
        line.append(label, track, percent);
        return line;
    }

    function renderCell(cell, drives) {
        cell.replaceChildren();

        const letters = ['C', 'D'].filter(letter => drives && drives[letter]);
        if (letters.length === 0) {
            const empty = document.createElement('span');
            empty.className = 'ops-disk-muted';
            empty.textContent = 'C:/D: verisi yok';
            cell.appendChild(empty);
            return;
        }

        const stack = document.createElement('div');
        stack.className = 'ops-disk-stack';
        for (const letter of letters) {
            stack.appendChild(driveElement(drives[letter]));
        }
        cell.appendChild(stack);
    }

    let queued = false;
    let requestedIds = '';

    async function refresh() {
        queued = false;

        const rowsById = new Map();
        for (const table of getComputerTables()) {
            addHeader(table);

            for (const row of table.querySelectorAll('tbody tr, tr')) {
                const id = getComputerId(row);
                if (!id) continue;

                let cell = row.querySelector(`td[${cellMarker}]`);
                if (!cell) {
                    cell = createCell();
                    row.appendChild(cell);
                }

                if (!rowsById.has(id)) rowsById.set(id, []);
                rowsById.get(id).push(cell);
            }
        }

        const ids = [...rowsById.keys()];
        if (ids.length === 0) return;

        const signature = ids.join(',');
        if (signature === requestedIds &&
            [...rowsById.values()].every(cells => cells.every(cell => cell.dataset.opsLoaded === '1'))) {
            return;
        }
        requestedIds = signature;

        try {
            const url = new URL(endpoint);
            url.searchParams.set('ids', signature);

            const response = await fetch(url.toString(), {
                method: 'GET',
                credentials: 'same-origin',
                headers: {'Accept': 'application/json'},
                cache: 'no-store'
            });

            const responseText = await response.text();
            let payload;
            try {
                payload = JSON.parse(responseText);
            } catch (_) {
                throw new Error(`Sunucu JSON yerine yanıt döndürdü (HTTP ${response.status}). URL: ${url.pathname}`);
            }

            if (!response.ok) {
                throw new Error(payload.error || `HTTP ${response.status}`);
            }
            if (payload.error) {
                throw new Error(payload.error);
            }

            const computers = payload.computers || {};
            for (const [id, cells] of rowsById.entries()) {
                for (const cell of cells) {
                    renderCell(cell, computers[id] || {});
                    cell.dataset.opsLoaded = '1';
                    cell.classList.remove('ops-disk-error');
                    cell.removeAttribute('title');
                }
            }
        } catch (error) {
            console.error('[Ops Disk Doluluk]', error);
            for (const cells of rowsById.values()) {
                for (const cell of cells) {
                    cell.textContent = 'Disk verisi alınamadı';
                    cell.classList.add('ops-disk-error');
                    cell.title = String(error && error.message ? error.message : error);
                }
            }
        }
    }

    function queueRefresh() {
        if (queued) return;
        queued = true;
        window.setTimeout(refresh, 150);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', queueRefresh, {once: true});
    } else {
        queueRefresh();
    }

    const observer = new MutationObserver(() => {
        const needsUpdate = getComputerTables().some(table =>
            !table.hasAttribute(tableMarker) ||
            [...table.querySelectorAll('tr')].some(row => {
                const id = getComputerId(row);
                return id && !row.querySelector(`td[${cellMarker}]`);
            })
        );
        if (needsUpdate) queueRefresh();
    });

    observer.observe(document.documentElement, {childList: true, subtree: true});
})();
