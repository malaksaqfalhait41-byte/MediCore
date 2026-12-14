(async () => {
    const session = await authSession.requireRole('doctor');
    if (!session) return;

    const byId = (id) => document.getElementById(id);
    let overview = { totalPatients: 0, recentVisits: [], appointments: [], referrals: [], prescriptions: [], labs: [], conditionAlerts: [], activity: [] };
    let editorOptions = { facilities: [], doctor: session.doctor, defaultFacilityId: session.doctor.hospital?.id };
    const maxAttachmentBytes = 5 * 1024 * 1024;

    const hospital = session.doctor.hospital;
    if (hospital) {
        // Hospitals outside the demo network bring their Arabic names from the directory.
        if (hospital.nameAr && !arabicCopy.has(hospital.name)) arabicCopy.set(hospital.name, hospital.nameAr);
        if (hospital.cityAr && !arabicCopy.has(hospital.city)) arabicCopy.set(hospital.city, hospital.cityAr);
        byId('doctor-hospital').textContent = hospital.name;
        byId('doctor-hospital-city').textContent = hospital.city + ' · Fictional workspace';
    }

    const closeForm = document.querySelector('#patient-profile .profile-heading form');
    const xmlLink = element('a', 'Download record (XML)', 'button button-outline');
    xmlLink.download = '';
    const xmlSpacer = document.createTextNode(' ');
    function hideXmlLink() {
        xmlLink.remove();
        xmlSpacer.remove();
    }
    // Patients seen in search results or schedules, by Health ID.
    const knownPatients = new Map();
    let activePatient = null;
    let requestedPatient = null;
    let requestedSection;
    let searchSequence = 0;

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
    const authorizationStatus = element('p');
    authorizationStatus.setAttribute('role', 'status');
    authorizeButton.type = 'button';
    authorization.append(element('p', 'Confirm an authorized care relationship to open this sample record. Each access is logged.'), authorizeButton, authorizationStatus);
    profileContent.before(authorization);

    authorizeButton.addEventListener('click', async () => {
        if (!requestedPatient || !profile.open || authorizeButton.disabled) return;
        const requested = requestedPatient;
        authorizeButton.disabled = true;
        authorizationStatus.textContent = '';
        let patient;
        try {
            patient = await medicalStore.patient(requested.id);
        } catch (error) {
            authorizationStatus.textContent = error.message;
            return;
        } finally {
            authorizeButton.disabled = false;
        }
        if (!profile.open || requestedPatient !== requested) return;
        activePatient = patient;
        xmlLink.href = api.url('patients/record-xml.php', { id: patient.id });
        closeForm.prepend(xmlLink, xmlSpacer);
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
        activePatient = requestedPatient = requestedSection = null;
        hideXmlLink();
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
            for (const file of entry.attachments || []) item.append(' · ', ...medicalStore.attachmentLink(file));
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
        familyHistory.render(family, patient, () => profile.open && activePatient === patient);
        byId('history-summary').textContent = patient.history || 'No clinical history recorded.';
        byId('profile-allergies').replaceChildren(...patient.allergies.map((item) => element('li', item)));
        byId('profile-medications').replaceChildren(...profileEntries(patient.medications, ['medication']));
        byId('profile-notes').replaceChildren(...profileEntries(patient.notes.map(note => ({...note, visibilityLabel: note.visibility === 'clinical' ? 'Clinical team only' : 'Shared with citizen'})), ['note', 'doctor', 'facility', 'date', 'visibilityLabel']));
        byId('profile-diagnoses').replaceChildren(...profileEntries(patient.diagnoses, ['diagnosis', 'doctor', 'facility', 'date']));
        byId('profile-prescriptions').replaceChildren(...profileEntries(patient.prescriptions, ['medication', 'dosage', 'frequency', 'doctor', 'facility', 'date', 'status']));
        byId('profile-vaccinations').replaceChildren(...profileEntries(patient.vaccinations, ['name', 'doctor', 'facility', 'date']));
        byId('profile-reports').replaceChildren(...profileEntries(patient.reports, ['test', 'report', 'doctor', 'facility', 'date']));
        byId('profile-labs').replaceChildren(...profileEntries(patient.labs, ['test', 'doctor', 'facility', 'date', 'status', 'report']));
        const patientAppointments = [...patient.appointments, ...patient.previousAppointments];
        byId('profile-appointments').replaceChildren(...profileEntries(patientAppointments, ['date', 'time', 'facility', 'department', 'doctor', 'status']));
        byId('profile-referrals').replaceChildren(...profileEntries(patient.referrals, ['from', 'to', 'doctor', 'date', 'reason', 'status']));
        const timeline = medicalStore.timeline(patient, patientAppointments, patient.referrals, { clinical: true });
        byId('visit-history').replaceChildren(...timeline.reverse().map(({ kind, field, entry }) => {
            if (kind === 'Hospital visit') return historyEntry(entry);
            const item = element('li');
            item.append(element('strong', kind), ' · ', medicalStore.entryText(entry, field), ' · ', dateNode(entry.date));
            return item;
        }));
    }

    // patient: { id, name } where id is the Health ID.
    function openProfile(patient, section) {
        activePatient = null;
        hideXmlLink();
        requestedPatient = patient;
        requestedSection = section;
        profileContent.hidden = true;
        authorization.hidden = false;
        authorizationStatus.textContent = '';
        byId('profile-title').textContent = patient.name;
        byId('profile-id').textContent = patient.id;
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

    function patientRef(item) {
        const ref = { id: item.patientId, name: item.patientName };
        if (!knownPatients.has(ref.id)) knownPatients.set(ref.id, ref);
        return ref;
    }

    function patientIdentity(name) {
        const identity = element('span', undefined, 'patient-identity');
        const initials = name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('');
        const avatar = element('span', initials, 'patient-initials');
        avatar.setAttribute('aria-hidden', 'true');
        identity.append(avatar, element('strong', name));
        return identity;
    }

    async function renderPatients() {
        const sequence = ++searchSequence;
        let matches;
        try {
            ({ patients: matches } = await medicalStore.search(queryField.value.trim(), patientStatus.value));
        } catch (error) {
            if (sequence !== searchSequence) return;
            byId('search-status').textContent = error.message;
            return;
        }
        // A newer search has started; its results replace these.
        if (sequence !== searchSequence) return;
        for (const patient of matches) knownPatients.set(patient.id, patient);
        dashboardUI.renderRows('patient-rows', matches.map((patient) => row(
            patientIdentity(patient.name), dashboardUI.patientId(patient.id), medicalStore.formatAge(patient.birthDate), patient.facility,
            dateNode(patient.lastVisit), badge(patient.status), profileButton(patient),
        )));
        byId('search-status').textContent = matches.length + (matches.length === 1 ? ' fictional record' : ' fictional records');
        byId('no-patients').hidden = matches.length > 0;
    }

    let searchTimer;
    function scheduleSearch() {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(renderPatients, 200);
    }

    function renderAppointments() {
        const matches = overview.appointments.filter((item) => !appointmentStatus.value || item.status === appointmentStatus.value);
        dashboardUI.renderRows('appointment-rows', matches.map((item) => {
            const time = element('time', item.time);
            time.dateTime = item.time;
            return row(dateNode(item.date), time, patientRef(item).name, medicalStore.entryText(item, 'type'), item.facility, medicalStore.entryText(item, 'department'), item.doctor, badge(item.status));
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
            const rows = overview[section].map((entry) => {
                const patient = patientRef(entry);
                return row(patientIdentity(patient.name), medicalStore.entryText(entry, field),
                    entry[related], dateNode(entry.date), badge(entry.status), profileButton(patient, heading));
            });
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
        const updates = overview.activity.map((entry) => {
            const item = element('li');
            item.append(element('strong', activityLabels[entry.type]), element('span', entry.patientName),
                dashboardUI.patientId(entry.patientId));
            if (entry.date) item.append(dateNode(entry.date));
            return item;
        });
        byId('recent-activity').replaceChildren(...updates, ...seededActivity.slice(0, Math.max(0, 5 - updates.length)));
    }

    function renderOverview() {
        byId('recent-visit-list').replaceChildren(...overview.recentVisits.map((visit) => {
            const item = element('li');
            item.append(medicalStore.entryText(visit, 'type'), element('span', visit.patientName + ' · ' + visit.facility), dateNode(visit.date));
            return item;
        }));
        dashboardUI.renderRows('referral-rows', overview.referrals.map((item) => row(
            patientRef(item).name, dashboardUI.patientId(item.patientId), item.from, item.to, item.doctor || 'Not recorded', dateNode(item.date), medicalStore.entryText(item, 'reason'), badge(item.status),
        )));
        byId('total-patients').textContent = overview.totalPatients;
        byId('total-visits').textContent = overview.recentVisits.length;
        byId('total-appointments').textContent = overview.appointments.length;
        const conditionAlerts = overview.conditionAlerts.map((entry) => {
            const patient = patientRef(entry);
            const alert = element('li', undefined, 'alert alert-followup');
            alert.append(element('span', 'Routine', 'badge badge-blue'), element('h3', 'Chronic conditions'),
                element('p', patient.name + ' · ' + patient.id), element('p', entry.conditions.join(' · ')), profileButton(patient));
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
        clearTimeout(searchTimer);
        renderPatients();
    });
    byId('patient-search').addEventListener('reset', () => {
        requestAnimationFrame(() => {
            clearTimeout(searchTimer);
            renderPatients();
            queryField.focus();
        });
    });
    queryField.addEventListener('input', scheduleSearch);
    patientStatus.addEventListener('change', renderPatients);
    appointmentStatus.addEventListener('change', renderAppointments);
    for (const link of document.querySelectorAll('[data-alert-patient]')) {
        link.addEventListener('click', (event) => {
            const patient = knownPatients.get(link.dataset.alertPatient);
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
    const attachmentField = ['attachment', 'Attachment (PDF, JPG or PNG, up to 5 MB)', 'file'];
    const editFields = {
        note: [['note', 'Medical note', 'textarea'], ['visibility', 'Note visibility', 'visibility'], facilityField, doctorField, ['date', 'Date', 'date']],
        diagnosis: [['diagnosis', 'Diagnosis'], facilityField, doctorField, ['date', 'Date', 'date']],
        prescription: [['medication', 'Medication'], ['dosage', 'Dosage'], ['frequency', 'Frequency'], facilityField, ['doctor', 'Prescribing doctor', 'doctor'], ['date', 'Prescription date', 'date']],
        visit: [['type', 'Visit type'], ['facility', 'Facility', 'facility'], doctorField, ['date', 'Visit date', 'date'], ['department', 'Department'], ['diagnosis', 'Diagnosis'], ['treatment', 'Treatment', 'textarea'], ['medications', 'Prescribed medications'], ['followUp', 'Follow-up instructions', 'textarea']],
        referral: [['from', 'Referring facility', 'facility'], ['to', 'Receiving facility', 'facility'], ['date', 'Referral date', 'date'], ['doctor', 'Referring doctor', 'doctor'], ['reason', 'Referral reason', 'textarea']],
        lab: [['test', 'Test name'], facilityField, doctorField, ['date', 'Test date', 'date'], ['report', 'Result summary', 'textarea'], attachmentField],
        allergy: [['allergy', 'Allergy'], facilityField, doctorField, ['date', 'Date', 'date']],
        chronic: [['condition', 'Chronic condition'], facilityField, doctorField, ['date', 'Date', 'date']],
        vaccination: [['name', 'Vaccine name'], facilityField, doctorField, ['date', 'Date', 'date']],
        report: [['test', 'Report title'], facilityField, doctorField, ['date', 'Date', 'date'], ['report', 'Report summary', 'textarea'], attachmentField],
        appointment: [['type', 'Visit type'], facilityField, doctorField, ['date', 'Appointment date', 'date'], ['time', 'Appointment time (Palestine local time)', 'time'], ['department', 'Department']],
    };

    function renderEditor() {
        const type = byId('edit-type').value;
        byId('editor-fields').replaceChildren(...editFields[type].map(([key, name, control = 'text']) => {
            const wrap = element('label', name);
            if (control === 'doctor') {
                // Entries are always recorded under the signed-in doctor.
                const doctor = element('input', undefined, 'field');
                doctor.type = 'text';
                doctor.readOnly = true;
                doctor.value = editorOptions.doctor.name;
                wrap.append(doctor);
                return wrap;
            }
            if (control === 'file') {
                const file = element('input', undefined, 'field');
                file.type = 'file';
                file.name = key;
                file.accept = '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png';
                wrap.append(file);
                return wrap;
            }
            const choices = {
                facility: editorOptions.facilities.map(({ id, label }) => [String(id), label]),
            }[control];
            const input = element(choices || control === 'visibility' ? 'select' : control === 'textarea' ? 'textarea' : 'input', undefined, 'field');
            input.name = key;
            input.required = !['medications', 'followUp'].includes(key);
            if (['text', 'textarea'].includes(control)) input.dir = 'auto';
            if (control === 'visibility') {
                input.append(new Option('Clinical team only', 'clinical'), new Option('Shared with citizen', 'citizen'));
            } else if (choices) {
                const placeholder = element('option', 'Select facility');
                placeholder.value = '';
                input.append(placeholder, ...choices.map(([value, label]) => new Option(label, value)));
                // Default to the doctor's own hospital, except for the receiving side of a referral.
                const own = String(editorOptions.defaultFacilityId);
                if (key !== 'to' && choices.some(([value]) => value === own)) input.value = own;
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
    byId('record-edit').addEventListener('submit', async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const type = byId('edit-type').value;
        const fields = Object.fromEntries(Array.from(new FormData(form))
            .filter(([, value]) => typeof value === 'string')
            .map(([key, value]) => [key, value.trim()]));
        const attachment = form.querySelector('[name=attachment]')?.files[0];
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
        if (attachment && (attachment.size > maxAttachmentBytes || !/\.(pdf|jpe?g|png)$/i.test(attachment.name))) {
            const input = form.querySelector('[name=attachment]');
            input.setAttribute('aria-invalid', 'true');
            input.focus();
            status.textContent = 'Attach a PDF, JPG or PNG file of up to 5 MB.';
            return;
        }
        const submit = form.querySelector('[type="submit"]');
        if (!profile.open || !activePatient || submit?.disabled) return;
        const patient = activePatient;
        if (submit) submit.disabled = true;
        let saved;
        try {
            saved = await medicalStore.add(patient.id, type, fields);
        } catch (error) {
            const field = inputs.find((input) => input.name === error.field);
            if (field) {
                field.setAttribute('aria-invalid', 'true');
                field.focus();
            }
            status.textContent = error.status === 0 ? 'The MediCore server could not be reached. The update was not saved.' : error.message;
            return;
        } finally {
            if (submit) submit.disabled = false;
        }
        let uploadError = null;
        if (attachment) {
            try {
                await medicalStore.attach(patient.id, type, saved.id, attachment);
            } catch (error) {
                uploadError = error;
            }
        }
        renderEditor();
        status.textContent = uploadError
            ? 'Entry saved, but the attachment was not uploaded.' + ' · ' + uploadError.message
            : 'Update saved to the health record.';
        await refreshRecords();
    });

    async function refreshRecords() {
        try {
            overview = await medicalStore.overview();
        } catch (error) {
            byId('search-status').textContent = error.message;
        }
        renderAppointments();
        renderOverview();
        renderClinicalLists();
        renderActivity();
        renderPatients();
        if (profile.open && activePatient) {
            const current = activePatient;
            try {
                const latest = await medicalStore.patient(current.id);
                if (activePatient !== current) return;
                activePatient = latest;
                renderProfile(latest);
            } catch {
                // The open record keeps showing the last loaded version.
            }
        }
    }

    try {
        editorOptions = await medicalStore.options();
    } catch {
        // The editor lists stay empty; saving will report the problem.
    }
    await refreshRecords();
    updateNavigation();
})();
