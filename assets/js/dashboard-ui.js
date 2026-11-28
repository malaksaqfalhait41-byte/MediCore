const dashboardUI = (() => {
    const toggle = document.getElementById('dashboard-menu');
    const navigation = document.getElementById('dashboard-navigation');
    const compact = matchMedia('(max-width: 1024px)');

    function setMenu(open) {
        navigation.hidden = compact.matches && !open;
        toggle.setAttribute('aria-expanded', String(!navigation.hidden));
    }

    toggle.hidden = false;
    setMenu(false);
    compact.addEventListener('change', () => setMenu(false));
    toggle.addEventListener('click', () => setMenu(navigation.hidden));
    navigation.addEventListener('click', (event) => {
        const link = event.target.closest('a[href^="#"]');
        if (!link || !compact.matches) return;
        setMenu(false);
        const section = document.getElementById(link.hash.slice(1));
        if (section && !section.hasAttribute('tabindex')) section.tabIndex = -1;
        section?.focus({ preventScroll: true });
    });
    navigation.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape' || !compact.matches) return;
        setMenu(false);
        toggle.focus();
    });

    function renderRows(id, rows) {
        const body = document.getElementById(id);
        const headers = Array.from(body.closest('table').tHead.rows[0].cells);
        for (const row of rows) {
            row.setAttribute('role', 'row');
            for (const [index, cell] of Array.from(row.cells).entries()) {
                cell.setAttribute('role', 'cell');
                if (cell.colSpan > 1) continue;
                const label = document.createElement('span');
                label.className = 'table-cell-label';
                label.setAttribute('aria-hidden', 'true');
                label.textContent = headers[index].dataset.columnLabel;
                const value = document.createElement('span');
                value.className = 'table-cell-value';
                value.append(...cell.childNodes);
                const facilityColumns = ['Facility', 'Hospital', 'Referring facility', 'Receiving facility'];
                if (!value.firstElementChild && facilityColumns.includes(headers[index].dataset.columnLabel)) {
                    const [facility, locality] = value.textContent.split(' · ');
                    if (locality) {
                        const city = document.createElement('small');
                        city.textContent = locality;
                        value.replaceChildren(facility, city);
                    }
                }
                cell.append(label, value);
            }
        }
        body.replaceChildren(...rows);
    }

    for (const region of document.querySelectorAll('.table-scroll')) {
        const table = region.querySelector('table');
        table.setAttribute('role', 'table');
        for (const group of [table.tHead, ...table.tBodies]) group.setAttribute('role', 'rowgroup');
        for (const row of table.tHead.rows) {
            row.setAttribute('role', 'row');
            for (const header of row.cells) {
                header.setAttribute('role', 'columnheader');
                header.dataset.columnLabel = header.textContent;
            }
        }
        // Rows wrap inside the card at every breakpoint.
        region.removeAttribute('tabindex');
    }

    function patientId(id) {
        const value = document.createElement('bdi');
        value.className = 'patient-id';
        value.dir = 'ltr';
        value.textContent = id;
        return value;
    }

    return { renderRows, patientId };
})();
