(() => {
    'use strict';

    // Runs only on pages that contain links to Computer records.
    const endpoint = `${window.location.origin}/plugins/opsdiskdisplay/ajax/disks.php`;
    const tableMarker = 'data-ops-disk-table';
    const cellMarker = 'data-ops-disk-cell';

    function computerIdFromRow(row) {
        for (const link of row.querySelectorAll('a[href]')) {
            const href = link.getAttribute('href') || '';
            if (!href.toLowerCase().includes('computer.form.php')) continue;
            try {
                const id = Number(new URL(href, window.location.href).searchParams.get('id'));
                if (Number.isInteger(id) && id > 0) return id;
            } catch (_) {
                const match = href.match(/[?&]id=(\d+)/i);
                if (match) return Number(match[1]);
            }
        }

        for (const input of row.querySelectorAll('input[type="checkbox"]')) {
            const match = (input.getAttribute('name') || '').match(/\[Computer\]\[(\d+)\]/i);
            if (match) return Number(match[1]);
        }
        return null;
    }

    function getComputerTables() {
        const tables = new Set();
        for (const link of document.querySelectorAll('a[href*="computer.form.php"]')) {
            const table = link.closest('table');
            if (table) tables.add(table);
        }
        return [...tables];
    }

    function addColumnHeader(table) {
        if (table.hasAttribute(tableMarker)) return;
        const headerRows = [...table.querySelectorAll('tr')].filter(
            row => row.querySelectorAll('th').length > 1
        );
        if (!headerRows.length) {
            table.setAttribute(tableMarker, '1');
            return;
        }

        // Add to all real column header rows (some GLPI layouts repeat headers).
        for (const row of headerRows) {
            const th = document.createElement('th');
            th.className = 'ops-disk-heading';
            th.scope = 'col';
            th.textContent = 'Disk Doluluk';
            row.appendChild(th);
        }
        table.setAttribute(tableMarker, '1');
    }

    function makePendingCell() {
        const td = document.createElement('td');
        td.className = 'ops-disk-cell';
        td.setAttribute(cellMarker, '1');
        const label = document.createElement('span');
        label.className = 'ops-disk-muted';
        label.textContent = 'Yükleniyor…';
        td.appendChild(label);
        return td;
    }

    function toneFor(percent) {
        if (percent >= 95) return 'danger';
        if (percent >= 90) return 'orange';
        if (percent >= 80) return 'warning';
        return 'normal';
    }

    function makeDriveLine(disk) {
        const wrap = document.createElement('div');
        wrap.className = 'ops-disk-line';
        const label = document.createElement('span');
        label.className = 'ops-disk-letter';
        label.textContent = `${disk.letter}:`;

        const track = document.createElement('span');
        track.className = 'ops-disk-track';
        track.setAttribute('aria-hidden', 'true');
        const fill = document.createElement('span');
        const tone = toneFor(Number(disk.percent) || 0);
        fill.className = `ops-disk-fill ops-disk-${tone}`;
        fill.style.width = `${Math.max(0, Math.min(100, Number(disk.percent) || 0))}%`;
        track.appendChild(fill);

        const percentage = document.createElement('span');
        percentage.className = `ops-disk-percent ops-disk-text-${tone}`;
        percentage.textContent = `${Number(disk.percent).toLocaleString('tr-TR', {
            minimumFractionDigits: 0,
            maximumFractionDigits: 1
        })}%`;

        wrap.title = `${disk.letter}: Kullanılan ${disk.used_gib} GiB / ${disk.total_gib} GiB; Boş ${disk.free_gib} GiB`;
        wrap.append(label, track, percentage);
        return wrap;
    }

    function renderCell(cell, drives) {
        cell.replaceChildren();
        const letters = ['C', 'D'].filter(letter => drives && drives[letter]);
        if (!letters.length) {
            const empty = document.createElement('span');
            empty.className = 'ops-disk-muted';
            empty.textContent = 'C:/D: verisi yok';
            cell.appendChild(empty);
            return;
        }
        const stack = document.createElement('div');
        stack.className = 'ops-disk-stack';
        for (const letter of letters) stack.appendChild(makeDriveLine(drives[letter]));
        cell.appendChild(stack);
    }

    let refreshQueued = false;
    let lastRequestedSignature = '';

    async function refreshDiskColumn() {
        refreshQueued = false;
        const tables = getComputerTables();
        const rowsById = new Map();

        for (const table of tables) {
            addColumnHeader(table);
            for (const row of table.querySelectorAll('tr')) {
                const id = computerIdFromRow(row);
                if (!id) continue;
                let cell = row.querySelector(`td[${cellMarker}]`);
                if (!cell) {
                    cell = makePendingCell();
                    row.appendChild(cell);
                }
                if (!rowsById.has(id)) rowsById.set(id, []);
                rowsById.get(id).push(cell);
            }
        }

        const ids = [...rowsById.keys()];
        if (!ids.length) return;
        const signature = ids.join(',');
        if (signature === lastRequestedSignature && [...rowsById.values()].every(cells =>
            cells.every(cell => cell.dataset.opsLoaded === '1')
        )) return;
        lastRequestedSignature = signature;

        try {
            const url = new URL(endpoint);
            url.searchParams.set('ids', signature);
            const response = await fetch(url.toString(), {
                method: 'GET',
                credentials: 'same-origin',
                headers: {'Accept': 'application/json'},
                cache: 'no-store'
            });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const payload = await response.json();
            const computers = payload.computers || {};
            for (const [id, cells] of rowsById.entries()) {
                for (const cell of cells) {
                    renderCell(cell, computers[id] || {});
                    cell.dataset.opsLoaded = '1';
                }
            }
        } catch (error) {
            for (const cells of rowsById.values()) {
                for (const cell of cells) {
                    cell.textContent = 'Disk verisi alınamadı';
                    cell.classList.add('ops-disk-error');
                    cell.title = 'Oturum, yetki veya eklenti uç noktası kontrol edilmeli.';
                }
            }
            console.warn('[Ops Disk Doluluk]', error);
        }
    }

    function queueRefresh() {
        if (refreshQueued) return;
        refreshQueued = true;
        window.setTimeout(refreshDiskColumn, 150);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', queueRefresh, {once: true});
    } else {
        queueRefresh();
    }

    // Handle GLPI list redraws after pagination, filtering or sorting.
    const observer = new MutationObserver(() => {
        const tables = getComputerTables();
        const needsWork = tables.some(table =>
            !table.hasAttribute(tableMarker) ||
            [...table.querySelectorAll('tr')].some(row => {
                const id = computerIdFromRow(row);
                return id && !row.querySelector(`td[${cellMarker}]`);
            })
        );
        if (needsWork) queueRefresh();
    });
    observer.observe(document.documentElement, {childList: true, subtree: true});
})();
