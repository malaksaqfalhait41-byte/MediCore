(() => {
    if (!demoSession.requireRole('doctor')) return;

    let { patients, appointments, previousAppointments, referrals, activity } = medicalStore.records();
    const byId = (id) => document.getElementById(id);
    let activePatientId;
    const queryField = byId('patient-query');
    const patientStatus = byId('patient-status');
    byId('patient-search-help').textContent = 'Search by name, National ID, or Health ID, or filter by status.';
    queryField.placeholder = 'Name, National ID, or Health ID';
    const appointmentStatus = byId('appointment-status');
    const profile = byId('patient-profile');
    byId('visit-history-title').textContent = 'Lifelong Health Timeline';
    const profileContent = profile.querySelector('.profile-content');
    const authorization = element('div', undefined, 'profile-content');
    const authorizeButton = element('button', 'Authorize sample record access', 'button button-primary');
    authorizeButton.type = 'button';
    authorization.append(element('p', 'Confirm an authorized care relationship to open this sample record. This check is simulated.'), authorizeButton);
    profileContent.before(authorization);
    let requestedPatientId;
    let requestedSection;

    authorizeButton.addEventListener('click', () => {
        const patient = patients.find(item => item.id === requestedPatientId);
        if (!patient || !profile.open) return;
        activePatientId = patient.id;
        renderProfile(patient);
        byId('editor-status').textContent = '';
        profile.querySelector('.demo-editor').open = false;
        byId('edit-type').value = 'note';
        renderEditor();
        authorization.hidden = true;
        profileContent.hidden = false;
        const target = requestedSection ? byId(requestedSection) : byId('profile-title');
        target.tabIndex = -1;
        target.focus();
    });
    profile.addEventListener('close', () => {
        if (profile.open) return;
        activePatientId = requestedPatientId = requestedSection = null;
        profileContent.hidden = true;
        byId('doctor-family-history').replaceChildren();
    });
    const badgeStyles = {
        'Follow-up': 'warning',
        'Referral sent': 'blue',
        Reviewed: 'success',
        Confirmed: 'success',
        Pending: 'warning',
        'Awaiting review': 'warning',
        Received: 'success',
        'Referred': 'blue',
    };

    function element(tag, text, className) {
        const node = document.createElement(tag);
        if (text !== undefined) node.textContent = text;
        if (className) node.className = className;
        return node;
    }

    function dateNode(date) {
        if (!date) return element('span', 'Not recorded');
        const node = element('time', medicalStore.formatDate(date));
        node.dateTime = date;
        return node;
    }

    function badge(status) {
        return element('span', status, 'badge badge-' + (badgeStyles[status] || 'blue'));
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

    function factList(target, fields) {
        target.replaceChildren(...fields.map(([label, value]) => {
            const group = element('div');
            const description = element('dd');
            description.append(value);
            group.append(element('dt', label), description);
            return group;
        }));
    }

    function historyEntry(visit) {
        const entry = element('li');
        const details = element('details');
        const summary = element('summary');
        const title = element('span');
        const type = element('strong');
        type.append(medicalStore.entryText(visit, 'type'));
        title.append(type, element('small', visit.facility));
        summary.append(title, dateNode(visit.date));
        const facts = element('dl', undefined, 'visit-details');
        factList(facts, [
            ['Doctor', visit.doctor], ['Department', medicalStore.entryText(visit, 'department')],
            ['Diagnosis', medicalStore.entryText(visit, 'diagnosis')], ['Treatment', medicalStore.entryText(visit, 'treatment')],
            ['Follow-up instructions', medicalStore.entryText(visit, 'followUp')], ['Prescribed medications', medicalStore.entryText(visit, 'medications')],
        ]);
        details.append(summary, facts);
        entry.append(details);
        return entry;
    }

    function profileEntries(entries, fields) {
        if (!entries.length) return [element('li', 'None recorded')];
        return entries.map((entry) => {
            const item = element('li');
            item.append(medicalStore.entrySummary({ ...entry, date: entry.date && medicalStore.formatDate(entry.date) }, fields.filter((field) => entry[field])));
            return item;
        });
    }

    function renderProfile(patient) {
        byId('profile-title').textContent = patient.name;
        byId('profile-id').textContent = patient.id;
        factList(byId('profile-facts'), [
            ['Unified Health ID', dashboardUI.patientId(patient.healthId)], ['Sample National ID', dashboardUI.patientId(patient.nationalId)],
            ['Age', medicalStore.formatAge(patient.birthDate)], ['Date of birth', medicalStore.formatDate(patient.birthDate)],
            ['Gender', patient.gender], ['City', patient.address], ['Birth city', patient.birthCity], ['Blood type', patient.bloodType || 'Not recorded'],
            ['Chronic conditions', patient.conditions.join(' · ') || 'None recorded'],
            ['Demo contact', patient.contact], ['Emergency contact', patient.emergencyContact], ['Facility', patient.facility],
            ['Last visit', dateNode(patient.visits[0]?.date).textContent], ['Status', patient.status],
        ]);
        const family = byId('doctor-family-history');
        family.hidden = false;
        familyHistory.render(family, patient, () => profile.open && activePatientId === patient.id);
        byId('history-summary').textContent = patient.history || 'No clinical history recorded.';
        byId('profile-allergies').replaceChildren(...patient.allergies.map((item) => element('li', item)));
        byId('profile-medications').replaceChildren(...profileEntries(patient.medications, ['medication']));
        byId('profile-notes').replaceChildren(...profileEntries(patient.notes.map(note => ({...note, visibilityLabel: note.visibility === 'clinical' ? 'Clinical team only' : 'Shared with citizen'})), ['note', 'doctor', 'facility', 'date', 'visibilityLabel']));
        byId('profile-diagnoses').replaceChildren(...profileEntries(patient.diagnoses, ['diagnosis', 'doctor', 'facility', 'date']));
        byId('profile-prescriptions').replaceChildren(...profileEntries(patient.prescriptions, ['medication', 'dosage', 'frequency', 'doctor', 'facility', 'date', 'status']));
        byId('profile-vaccinations').replaceChildren(...profileEntries(patient.vaccinations, ['name', 'doctor', 'facility', 'date']));
        byId('profile-reports').replaceChildren(...profileEntries(patient.reports, ['test', 'report', 'doctor', 'facility', 'date']));
        byId('profile-labs').replaceChildren(...profileEntries(patient.labs, ['test', 'doctor', 'facility', 'date', 'status', 'report']));
        const patientAppointments = [...appointments, ...previousAppointments].filter((item) => item.patientId === patient.id);
        byId('profile-appointments').replaceChildren(...profileEntries(patientAppointments, ['date', 'time', 'facility', 'department', 'doctor', 'status']));
        const patientReferrals = referrals.filter((item) => item.patientId === patient.id);
        byId('profile-referrals').replaceChildren(...profileEntries(patientReferrals, ['from', 'to', 'doctor', 'date', 'reason', 'status']));
        const timeline = medicalStore.timeline(patient, patientAppointments, patientReferrals, { clinical: true });
        byId('visit-history').replaceChildren(...timeline.reverse().map(({ kind, field, entry }) => {
            if (kind === 'Hospital visit') return historyEntry(entry);
            const item = element('li');
            item.append(element('strong', kind), ' · ', medicalStore.entryText(entry, field), ' · ', dateNode(entry.date));
            return item;
        }));
    }

    function openProfile(patient, section) {
        activePatientId = null;
        requestedPatientId = patient.id;
        requestedSection = section;
        profileContent.hidden = true;
        authorization.hidden = false;
        byId('profile-title').textContent = patient.name;
        byId('profile-id').textContent = patient.healthId;
        profile.showModal();
        authorizeButton.focus();
    }

    function profileButton(patient, section) {
        const button = element('button', 'View record', 'button button-outline profile-button');
        button.type = 'button';
        button.setAttribute('aria-label', 'View record for ' + patient.name);
        button.addEventListener('click', () => openProfile(patient, section));
        return button;
    }

    function patientIdentity(name) {
        const identity = element('span', undefined, 'patient-identity');
        const initials = name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('');
        const avatar = element('span', initials, 'patient-initials');
        avatar.setAttribute('aria-hidden', 'true');
        identity.append(avatar, element('strong', name));
        return identity;
    }

    function renderPatients() {
        const terms = queryField.value.toLowerCase().trim().split(/\s+/);
        const matches = patients.filter(({ name, nameAr, healthId, nationalId, status }) => {
            const searchable = ([name, nameAr, healthId, nationalId].join(' ')).toLowerCase();
            return terms.every((term) => searchable.includes(term)) &&
                (!patientStatus.value || status === patientStatus.value);
        });
        dashboardUI.renderRows('patient-rows', matches.map((patient) => row(
            patientIdentity(patient.name), dashboardUI.patientId(patient.id), medicalStore.formatAge(patient.birthDate), patient.facility,
            dateNode(patient.visits[0]?.date), badge(patient.status), profileButton(patient),
        )));
        byId('search-status').textContent = matches.length + (matches.length === 1 ? ' fictional record' : ' fictional records');
        byId('no-patients').hidden = matches.length > 0;
    }

    function renderAppointments() {
        const matches = appointments.filter((item) => !appointmentStatus.value || item.status === appointmentStatus.value);
        dashboardUI.renderRows('appointment-rows', matches.map((item) => {
            const time = element('time', item.time);
            time.dateTime = item.time;
            return row(dateNode(item.date), time, patients.find((patient) => patient.id === item.patientId).name, medicalStore.entryText(item, 'type'), item.facility, medicalStore.entryText(item, 'department'), item.doctor, badge(item.status));
        }));
        byId('appointment-results').textContent = matches.length === 0
            ? 'No appointments match this filter.'
            : matches.length + (matches.length === 1 ? ' appointment' : ' appointments');
    }

    function renderClinicalLists() {
        for (const [section, heading, field, related] of [
            ['prescriptions', 'profile-prescriptions-heading', 'medication', 'doctor'],
            ['labs', 'profile-labs-heading', 'test', 'facility'],
        ]) {
            const rows = patients.flatMap((patient) => patient[section].map((entry) => ({ patient, entry })))
                .sort((a, b) => b.entry.date.localeCompare(a.entry.date))
                .map(({ patient, entry }) => row(patientIdentity(patient.name), medicalStore.entryText(entry, field),
                    entry[related], dateNode(entry.date), badge(entry.status), profileButton(patient, heading)));
            dashboardUI.renderRows('doctor-' + section, rows);
        }
    }

    const seededActivity = Array.from(byId('recent-activity').children);
    const activityLabels = {
        visit: 'Visit added', diagnosis: 'Diagnosis added', note: 'Medical note added',
        prescription: 'Prescription added', lab: 'Lab result added',
        referral: 'Referral added', appointment: 'Appointment scheduled',
        allergy: 'Allergy added', chronic: 'Chronic condition added',
        vaccination: 'Vaccination added', report: 'Medical report added',
    };

    function renderActivity() {
        const updates = activity.slice(-5).reverse().map(({ patientId, type, date }) => {
            const patient = patients.find((item) => item.id === patientId);
            const item = element('li');
            item.append(element('strong', activityLabels[type]), element('span', patient.name),
                dashboardUI.patientId(patientId));
            if (date) item.append(dateNode(date));
            return item;
        });
        byId('recent-activity').replaceChildren(...updates, ...seededActivity.slice(0, Math.max(0, 5 - updates.length)));
    }

    function renderOverview() {
        const recentVisits = patients.flatMap((patient) => patient.visits.map((visit) => ({ patient, ...visit })))
            .sort((a, b) => b.date.localeCompare(a.date))
            .slice(0, 4);
        byId('recent-visit-list').replaceChildren(...recentVisits.map((visit) => {
            const item = element('li');
            item.append(medicalStore.entryText(visit, 'type'), element('span', visit.patient.name + ' · ' + visit.facility), dateNode(visit.date));
            return item;
        }));
        dashboardUI.renderRows('referral-rows', referrals.map((item) => row(
            patients.find((patient) => patient.id === item.patientId).name, dashboardUI.patientId(item.patientId), item.from, item.to, item.doctor || 'Not recorded', dateNode(item.date), medicalStore.entryText(item, 'reason'), badge(item.status),
        )));
        byId('total-patients').textContent = patients.length;
        byId('total-visits').textContent = recentVisits.length;
        byId('total-appointments').textContent = appointments.length;
        const conditionAlerts = patients.filter((patient) => patient.conditions.length).map((patient) => {
            const alert = element('li', undefined, 'alert alert-followup');
            alert.append(element('span', 'Routine', 'badge badge-blue'), element('h3', 'Chronic conditions'),
                element('p', patient.name + ' · ' + patient.id), element('p', patient.conditions.join(' · ')), profileButton(patient));
            return alert;
        });
        const alerts = document.querySelector('#alerts .alert-list');
        alerts.querySelectorAll('[data-condition-alert]').forEach((alert) => alert.remove());
        for (const alert of conditionAlerts) alert.dataset.conditionAlert = '';
        alerts.append(...conditionAlerts);
        byId('total-alerts').textContent = document.querySelectorAll('#alerts .alert').length;
    }

    byId('patient-search').addEventListener('submit', (event) => {
        event.preventDefault();
        renderPatients();
    });
    byId('patient-search').addEventListener('reset', () => {
        requestAnimationFrame(() => {
            renderPatients();
            queryField.focus();
        });
    });
    queryField.addEventListener('input', renderPatients);
    patientStatus.addEventListener('change', renderPatients);
    appointmentStatus.addEventListener('change', renderAppointments);
    for (const link of document.querySelectorAll('[data-alert-patient]')) {
        link.addEventListener('click', (event) => {
            const patient = patients.find((item) => item.id === link.dataset.alertPatient);
            if (!patient) return;
            event.preventDefault();
            openProfile(patient);
        });
    }

    const navLinks = document.querySelectorAll('.sidebar nav a');
    function updateNavigation() {
        const fragment = location.hash === '#recent-visits' ? '#workspace' : location.hash;
        const selected = Array.from(navLinks).find((link) => link.hash === fragment) ?? navLinks[0];
        for (const link of navLinks) {
            if (link === selected) link.setAttribute('aria-current', 'location');
            else link.removeAttribute('aria-current');
        }
    }
    addEventListener('hashchange', updateNavigation);

    const facilityField = ['facility', 'Facility', 'facility'];
    const doctorField = ['doctor', 'Doctor', 'doctor'];
    const editFields = {
        note: [['note', 'Medical note', 'textarea'], ['visibility', 'Note visibility', 'visibility'], facilityField, doctorField, ['date', 'Date', 'date']],
        diagnosis: [['diagnosis', 'Diagnosis'], facilityField, doctorField, ['date', 'Date', 'date']],
        prescription: [['medication', 'Medication'], ['dosage', 'Dosage'], ['frequency', 'Frequency'], facilityField, ['doctor', 'Prescribing doctor', 'doctor'], ['date', 'Prescription date', 'date']],
        visit: [['type', 'Visit type'], ['facility', 'Facility', 'facility'], doctorField, ['date', 'Visit date', 'date'], ['department', 'Department'], ['diagnosis', 'Diagnosis'], ['treatment', 'Treatment', 'textarea'], ['medications', 'Prescribed medications'], ['followUp', 'Follow-up instructions', 'textarea']],
        referral: [['from', 'Referring facility', 'facility'], ['to', 'Receiving facility', 'facility'], ['date', 'Referral date', 'date'], ['doctor', 'Referring doctor', 'doctor'], ['reason', 'Referral reason', 'textarea']],
        lab: [['test', 'Test name'], facilityField, doctorField, ['date', 'Test date', 'date'], ['report', 'Result summary', 'textarea']],
        allergy: [['allergy', 'Allergy'], facilityField, doctorField, ['date', 'Date', 'date']],
        chronic: [['condition', 'Chronic condition'], facilityField, doctorField, ['date', 'Date', 'date']],
        vaccination: [['name', 'Vaccine name'], facilityField, doctorField, ['date', 'Date', 'date']],
        report: [['test', 'Report title'], facilityField, doctorField, ['date', 'Date', 'date'], ['report', 'Report summary', 'textarea']],
        appointment: [['type', 'Visit type'], facilityField, doctorField, ['date', 'Appointment date', 'date'], ['time', 'Appointment time (Palestine local time)', 'time'], ['department', 'Department']],
    };

    function renderEditor() {
        const type = byId('edit-type').value;
        byId('editor-fields').replaceChildren(...editFields[type].map(([key, name, control = 'text']) => {
            const wrap = element('label', name);
            const choices = { facility: demoFacilityList, doctor: Object.values(demoDoctors).map(({ name }) => name) }[control];
            const input = element(choices || control === 'visibility' ? 'select' : control === 'textarea' ? 'textarea' : 'input', undefined, 'field');
            input.name = key;
            input.required = !['medications', 'followUp'].includes(key);
            if (['text', 'textarea'].includes(control)) input.dir = 'auto';
            if (control === 'visibility') {
                input.append(new Option('Clinical team only', 'clinical'), new Option('Shared with citizen', 'citizen'));
            } else if (choices) {
                const placeholder = element('option', control === 'doctor' ? 'Select doctor' : 'Select facility');
                placeholder.value = '';
                input.append(placeholder, ...choices.map((value) => new Option(value, value)));
            } else if (control !== 'textarea') {
                input.type = control;
            }
            if (['text', 'textarea'].includes(control)) input.maxLength = 400;
            wrap.append(input);
            return wrap;
        }));
    }

    byId('edit-type').addEventListener('change', () => {
        byId('editor-status').textContent = '';
        renderEditor();
    });
    byId('record-edit').addEventListener('submit', (event) => {
        event.preventDefault();
        const type = byId('edit-type').value;
        const fields = Object.fromEntries(Array.from(new FormData(event.currentTarget), ([key, value]) => [key, value.trim()]));
        const status = byId('editor-status');
        const inputs = Array.from(byId('editor-fields').querySelectorAll('.field'));
        for (const input of inputs) input.removeAttribute('aria-invalid');
        const invalid = inputs.find((input) => (input.required && !fields[input.name]) || !input.validity.valid);
        if (invalid) {
            invalid.setAttribute('aria-invalid', 'true');
            status.textContent = 'Complete the required fields before saving.';
            invalid.focus();
            return;
        }
        if (type === 'referral' && fields.from === fields.to) {
            status.textContent = 'Choose two different facilities.';
            return;
        }
        if (type === 'prescription') fields.status = 'Active';
        if (type === 'referral') fields.status = 'Awaiting review';
        if (type === 'lab' || type === 'report') fields.status = 'Reviewed';
        if (type === 'appointment') fields.status = 'Confirmed';
        fields.enteredFields = editFields[type].filter(([, , control = 'text']) => ['text', 'textarea'].includes(control)).map(([field]) => field);
        try {
            if (!profile.open || !activePatientId) return;
            medicalStore.add(activePatientId, type, fields);
            renderEditor();
            status.textContent = 'Fictional update saved in this browser.';
        } catch {
            status.textContent = 'Browser storage is unavailable. The update was not saved.';
        }
    });

    function refreshRecords() {
        ({ patients, appointments, previousAppointments, referrals, activity } = medicalStore.records());
        renderPatients();
        renderAppointments();
        renderOverview();
        renderClinicalLists();
        renderActivity();
        if (profile.open && activePatientId) renderProfile(patients.find((patient) => patient.id === activePatientId));
    }
    medicalStore.subscribe(refreshRecords);
    refreshRecords();
    updateNavigation();
})();
