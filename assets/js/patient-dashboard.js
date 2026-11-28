(() => {
    if (!demoSession.requireRole('patient')) return;
    const byId = (id) => document.getElementById(id);
    const query = byId('history-query');
    const facility = byId('history-facility');
    const report = byId('lab-report');
    const ownerId = demoSession.patientId();
    let activePatientId = ownerId;
    let patient;

    function element(tag, text, className) {
        const node = document.createElement(tag);
        if (text !== undefined) node.textContent = text;
        if (className) node.className = className;
        return node;
    }

    function renderTable(id, entries, columns) {
        if (!entries.length) {
            const row = element('tr');
            const empty = element('td', 'No records to display.', 'muted');
            empty.colSpan = columns;
            row.append(empty);
            dashboardUI.renderRows(id, [row]);
            return;
        }
        dashboardUI.renderRows(id, entries.map((values) => {
            const row = element('tr');
            for (const value of values) {
                const cell = element('td');
                cell.append(value);
                row.append(cell);
            }
            return row;
        }));
    }

    function dateNode(date) {
        const node = element('time', medicalStore.formatDate(date));
        node.dateTime = date;
        return node;
    }

    function statusBadge(status) {
        const style = {
            Pending: 'warning', 'Awaiting review': 'warning',
            Active: 'success', Confirmed: 'success', Received: 'success',
        }[status] || 'blue';
        return element('span', status, 'badge badge-' + style);
    }

    function fillFacts(target, fields) {
        target.replaceChildren(...fields.map(([label, value]) => {
            const group = element('div');
            const description = element('dd');
            description.append(value);
            group.append(element('dt', label), description);
            return group;
        }));
    }

    function renderHistory() {
        const terms = query.value.trim().toLowerCase().split(/\s+/);
        const visits = patient.visits.filter((visit) => {
            const summary = [...Object.values(visit).filter((value) => typeof value === 'string'), medicalStore.formatDate(visit.date)].map(mediLanguage.searchText).join(' ').toLowerCase();
            return (!facility.value || facility.value === visit.facility) && terms.every((term) => summary.includes(term));
        });
        byId('visit-results').textContent = visits.length
            ? visits.length + (visits.length === 1 ? ' visit' : ' visits')
            : 'No visits match your filters.';
        byId('patient-visits').replaceChildren(...visits.map((visit) => {
            const item = element('li');
            const details = element('details');
            const toggle = element('summary');
            const label = element('span');
            const title = element('strong');
            title.append(medicalStore.entryText(visit, 'type'));
            label.append(title, element('small', visit.facility));
            toggle.append(label, dateNode(visit.date));
            const fields = element('dl', undefined, 'visit-details');
            fillFacts(fields, [
                ['Doctor', visit.doctor], ['Department', medicalStore.entryText(visit, 'department')],
                ['Diagnosis', medicalStore.entryText(visit, 'diagnosis')], ['Treatment', medicalStore.entryText(visit, 'treatment')],
                ['Follow-up instructions', medicalStore.entryText(visit, 'followUp')], ['Prescribed medications', medicalStore.entryText(visit, 'medications')],
            ]);
            details.append(toggle, fields);
            item.append(details);
            return item;
        }));
    }

    function reportButton(lab) {
            const button = element('button', 'View report', 'button button-outline profile-button');
            button.type = 'button';
            button.setAttribute('aria-label', 'View report for ' + lab.test);
            button.addEventListener('click', () => {
                byId('report-title').replaceChildren(medicalStore.entryText(lab, 'test'));
                byId('report-meta').textContent = lab.facility + ' · ' + lab.doctor + ' · ' + medicalStore.formatDate(lab.date) + ' · ' + lab.status;
                byId('report-text').replaceChildren(medicalStore.entryText(lab, 'report'));
                report.showModal();
            });
            return button;
    }

    function renderLabs() {
        renderTable('patient-labs', patient.labs.map(lab => [
            medicalStore.entryText(lab, 'test'), lab.facility, lab.doctor, dateNode(lab.date), statusBadge(lab.status), reportButton(lab),
        ]), 6);
        byId('personal-reports').replaceChildren(...(patient.reports.length ? patient.reports.map(lab => {
            const item = element('li');
            item.append(medicalStore.entryText(lab, 'test'), ' · ', dateNode(lab.date), reportButton(lab));
            return item;
        }) : [element('li', 'No reports recorded.')]));
    }

    function appointmentRow(item) {
        const time = element('time', item.time);
        time.dateTime = item.time;
        return [medicalStore.entryText(item, 'type'), item.facility, medicalStore.entryText(item, 'department'), item.doctor, dateNode(item.date), time, statusBadge(item.status)];
    }

    function recordList(entries, fields) {
        if (!entries.length) return 'None recorded';
        const list = element('ul');
        for (const entry of entries) {
            const row = element('li');
            row.append(medicalStore.entrySummary({ ...entry, date: entry.date && medicalStore.formatDate(entry.date) },
                fields.filter((field) => entry[field])));
            list.append(row);
        }
        return list;
    }

    function renderNotifications() {
        const alerts = [];
        function add(label, message, priority = false) {
            const item = element('li', undefined, 'alert ' + (priority ? 'alert-priority' : 'alert-followup'));
            item.append(element('span', label, 'badge badge-' + (priority ? 'error' : 'blue')));
            const description = element('p');
            description.append(message);
            item.append(description);
            alerts.push(item);
        }
        for (const allergy of patient.allergies) {
            if (allergy !== 'No allergies documented in the demo record') add('Allergy on file', allergy, true);
        }
        for (const condition of patient.conditions) add('Chronic conditions', condition);
        for (const lab of patient.labs.filter((item) => item.status === 'Pending')) {
            add('Lab result pending', medicalStore.entryText(lab, 'test'));
        }
        byId('patient-notifications').replaceChildren(...(alerts.length ? alerts : [element('li', 'No alerts for this record.')]));
    }

    function renderRecord() {
        if (report.open) report.close();
        if (activePatientId !== ownerId && (!citizenData.hasGuardianAccess(ownerId) || !citizenData.children(ownerId).includes(activePatientId))) {
            activePatientId = ownerId;
            renderGuardian();
        }
        const { patients, appointments, previousAppointments, referrals } = medicalStore.records();
        patient = patients.find((item) => item.id === activePatientId);
        familyHistory.render(byId('family-medical-history'), patient);
        const upcoming = appointments.filter((item) => item.patientId === activePatientId)
            .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
        byId('patient-welcome').textContent = 'Welcome, ' + patient.name;
        byId('patient-id').textContent = patient.id;
        byId('last-visit').textContent = patient.visits[0] ? medicalStore.formatDate(patient.visits[0].date) : 'No visits recorded.';
        byId('next-appointment').textContent = upcoming.length
            ? medicalStore.formatDate(upcoming[0].date) + ' · ' + upcoming[0].time : 'None scheduled';
        byId('patient-updates').replaceChildren(...patient.visits.slice(0, 3).map((visit) => {
            const item = element('li');
            item.append(medicalStore.entryText(visit, 'type'), element('span', visit.facility), dateNode(visit.date));
            return item;
        }));
        if (!patient.visits.length) byId('patient-updates').append(element('li', 'No visits recorded.'));

        fillFacts(byId('personal-facts'), [
            ['Name', patient.name], ['Unified Health ID', dashboardUI.patientId(patient.healthId)], ['Date of birth', medicalStore.formatDate(patient.birthDate)],
            ['Birth city', patient.birthCity],
            ['Gender', patient.gender], ['Age', medicalStore.formatAge(patient.birthDate)], ['City', patient.address], ['Demo contact', patient.contact], ['Emergency contact', patient.emergencyContact],
            ['Primary facility', patient.facility], ['Blood type', patient.bloodType || 'Not recorded'],
        ]);
        fillFacts(byId('patient-facts'), [
            ['Blood type', patient.bloodType || 'Not recorded'], ['Medical history', patient.history || 'No clinical history recorded.'],
            ['Chronic conditions', patient.conditions.join(' · ') || 'None recorded'], ['Allergies', patient.allergies.join(' · ')],
            ['Current medications', recordList(patient.medications, ['medication'])],
            ['Previous diagnoses', recordList([...patient.diagnoses, ...patient.visits], ['diagnosis', 'doctor', 'facility', 'date'])],
            ['Medical notes', recordList(patient.citizenNotes, ['note', 'doctor', 'facility', 'date'])],
        ]);
        const selectedFacility = facility.value;
        const facilityNames = [...new Set(patient.visits.map((visit) => visit.facility))].sort();
        facility.replaceChildren(new Option('All facilities', ''), ...facilityNames.map((name) => new Option(name, name)));
        if (facilityNames.includes(selectedFacility)) facility.value = selectedFacility;
        renderHistory();
        renderTable('patient-prescriptions', patient.prescriptions.map((item) => [
            ...['medication', 'dosage', 'frequency'].map((field) => medicalStore.entryText(item, field)), item.doctor, item.facility || 'Not recorded', dateNode(item.date), statusBadge(item.status),
        ]), 7);
        renderTable('patient-upcoming', upcoming.map(appointmentRow), 7);
        renderTable('patient-previous', previousAppointments.filter((item) => item.patientId === activePatientId).map(appointmentRow), 7);
        renderTable('patient-referrals', referrals.filter((item) => item.patientId === activePatientId).map((item) => [
            patient.name, dashboardUI.patientId(patient.id), item.from, item.to, item.doctor || 'Not recorded', dateNode(item.date), medicalStore.entryText(item, 'reason'), statusBadge(item.status),
        ]), 8);
        renderLabs();
        renderNotifications();
        renderLifelong(
            [...upcoming, ...previousAppointments.filter(item => item.patientId === activePatientId)],
            referrals.filter(item => item.patientId === activePatientId),
        );
    }

    function renderLifelong(appointments, referrals) {
        const vaccines = patient.vaccinations;
        byId('personal-vaccinations').replaceChildren(...(vaccines.length ? vaccines.map(vaccine => {
            const item = element('li');
            const name = element('strong');
            name.append(medicalStore.entryText(vaccine, 'name'));
            item.append(name, element('span', vaccine.facility), dateNode(vaccine.date));
            return item;
        }) : [element('li', 'No vaccinations recorded.')]));
        const events = medicalStore.timeline(patient, appointments, referrals);
        byId('personal-timeline').replaceChildren(...events.map(({ kind, field, entry }) => {
            const item = element('li');
            item.append(element('strong', kind), medicalStore.entryText(entry, field), dateNode(entry.date));
            return item;
        }));
    }

    function renderGuardian() {
        const linked = citizenData.children(ownerId);
        const panel = byId('guardian-access');
        if (!linked.length) return;
        panel.hidden = false;
        const select = byId('guardian-record');
        const verify = byId('guardian-verify');
        const unlocked = citizenData.hasGuardianAccess(ownerId);
        verify.hidden = unlocked;
        byId('guardian-choices').hidden = !unlocked;
        select.replaceChildren(new Option('My health record', ownerId));
        if (unlocked) {
            for (const id of linked) select.add(new Option(demoPatients.find(item => item.id === id).name, id));
        }
        select.value = activePatientId;
    }

    byId('guardian-verify').addEventListener('click', () => {
        try {
            if (!citizenData.verifyGuardian(ownerId)) return;
            byId('guardian-status').textContent = 'Sample guardian relationship verified.';
            renderGuardian();
            byId('guardian-record').focus();
        } catch {
            byId('guardian-status').textContent = 'Guardian verification could not be saved in this browser.';
        }
    });
    byId('guardian-record').addEventListener('change', event => {
        const id = event.target.value;
        if (id !== ownerId && (!citizenData.hasGuardianAccess(ownerId) || !citizenData.children(ownerId).includes(id))) return;
        if (report.open) report.close();
        activePatientId = id;
        byId('guardian-status').textContent = id === ownerId ? 'Viewing your own record.' : 'Viewing a linked child’s record.';
        byId('history-filter').reset();
        renderRecord();
    });
    for (const id of ['vaccinations', 'lifelong-timeline', 'medical-reports', 'family-medical-history']) {
        byId(id).hidden = false;
        document.querySelector('a[href="#' + id + '"]').hidden = false;
    }
    renderGuardian();

    const links = [...document.querySelectorAll('.sidebar nav a')];
    function updateNavigation() {
        const active = links.find((link) => link.hash === location.hash) || links[0];
        for (const link of links) {
            if (link === active) link.setAttribute('aria-current', 'location');
            else link.removeAttribute('aria-current');
        }
    }

    query.addEventListener('input', renderHistory);
    facility.addEventListener('change', renderHistory);
    byId('history-filter').addEventListener('submit', (event) => {
        event.preventDefault();
        renderHistory();
    });
    byId('history-filter').addEventListener('reset', () => requestAnimationFrame(renderHistory));
    addEventListener('hashchange', updateNavigation);
    medicalStore.subscribe(renderRecord);
    addEventListener('storage', event => {
        if (event.key === 'medicore.guardianVerification.' + ownerId || event.key === null) {
            renderRecord();
            renderGuardian();
        }
    });
    renderRecord();
    updateNavigation();
})();
