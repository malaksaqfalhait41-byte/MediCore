(async () => {
    const session = await authSession.requireRole('admin');
    if (!session) return;

    const byId = (id) => document.getElementById(id);
    const status = byId('review-status');
    const badgeStyles = { pending: 'warning', approved: 'success', rejected: 'error' };
    const statusLabels = { pending: 'Pending', approved: 'Approved', rejected: 'Rejected' };

    function element(tag, text, className) {
        const node = document.createElement(tag);
        if (text !== undefined) node.textContent = text;
        if (className) node.className = className;
        return node;
    }

    function dateNode(timestamp) {
        if (!timestamp) return element('span', 'Not recorded');
        const date = timestamp.slice(0, 10);
        const node = element('time', new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
            .format(new Date(date + 'T12:00:00Z')));
        node.dateTime = date;
        return node;
    }

    // Names and emails were typed by the applicant, so they are shown as written.
    function entered(text) {
        const node = element('span', text);
        node.dataset.recordEntry = '';
        node.dir = 'auto';
        return node;
    }

    function row(...values) {
        const tr = element('tr');
        for (const value of values) {
            const td = element('td');
            td.append(value);
            tr.append(td);
        }
        return tr;
    }

    function emptyRow(columns, text) {
        const tr = element('tr');
        const td = element('td', text, 'muted');
        td.colSpan = columns;
        tr.append(td);
        return tr;
    }

    function badge(value) {
        return element('span', statusLabels[value] || value, 'badge badge-' + (badgeStyles[value] || 'blue'));
    }

    function decisionButtons(doctor) {
        const group = element('span', undefined, 'admin-actions');
        for (const [decision, label, style] of [['approve', 'Approve', 'button-primary'], ['reject', 'Reject', 'button-outline']]) {
            const button = element('button', label, 'button ' + style);
            button.type = 'button';
            button.setAttribute('aria-label', label + ' ' + doctor.name);
            button.addEventListener('click', () => review(doctor, decision, group));
            group.append(button, ' ');
        }
        return group;
    }

    async function review(doctor, decision, group) {
        const buttons = group.querySelectorAll('button');
        if (buttons[0].disabled) return;
        buttons.forEach((button) => { button.disabled = true; });
        try {
            await api.post('admin/review-doctor.php', { doctorId: doctor.id, decision });
        } catch (error) {
            status.textContent = error.message;
            buttons.forEach((button) => { button.disabled = false; });
            return;
        }
        status.textContent = decision === 'approve' ? 'Doctor approved. The account can now sign in.' : 'Registration rejected.';
        await load();
    }

    async function load() {
        let data;
        try {
            data = await api.get('admin/doctors.php');
        } catch (error) {
            status.textContent = error.message;
            return;
        }
        dashboardUI.renderRows('pending-rows', data.pending.length ? data.pending.map((doctor) => row(
            entered(doctor.name), entered(doctor.email), doctor.specialty || 'Not recorded', doctor.hospital,
            dateNode(doctor.registeredAt), badge(doctor.status), decisionButtons(doctor),
        )) : [emptyRow(7, 'No registrations are waiting for review.')]);
        dashboardUI.renderRows('reviewed-rows', data.reviewed.length ? data.reviewed.map((doctor) => row(
            entered(doctor.name), entered(doctor.email), doctor.specialty || 'Not recorded', doctor.hospital,
            dateNode(doctor.reviewedAt), badge(doctor.status),
        )) : [emptyRow(6, 'No registrations have been reviewed yet.')]);
        byId('total-pending').textContent = data.pending.length;
        byId('total-reviewed').textContent = data.reviewed.length;
    }

    const navLinks = document.querySelectorAll('.sidebar nav a');
    function updateNavigation() {
        const selected = Array.from(navLinks).find((link) => link.hash === location.hash) ?? navLinks[0];
        for (const link of navLinks) {
            if (link === selected) link.setAttribute('aria-current', 'location');
            else link.removeAttribute('aria-current');
        }
    }
    addEventListener('hashchange', updateNavigation);
    updateNavigation();
    await load();
})();
