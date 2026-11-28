// Local demo persistence. These records and browser checks provide no authorization.
const medicalStore = (() => {
    const key = 'medicore.mockRecordUpdates.v1';
    const updatePrefix = 'medicore.healthRecord.v1.';
    const legacyFamilyPrefix = 'medicore.familyHistory.v1.';
    const legacyFacilities = new Map([
        ['Meadowglass Family Clinic', hospitalLabel('RAF')],
        ['Meadowglass General Hospital', hospitalLabel('RAF')],
        ['Northmere Community Hospital', hospitalLabel('PMC')],
        ['Alderstone Specialist Hospital', hospitalLabel('MEZ')],
        ['Al Amal General Hospital · Nablus', hospitalLabel('RAF')],
        ['Al Noor Community Hospital · Ramallah', hospitalLabel('PMC')],
        ['Al Hayat Specialized Hospital · Hebron', hospitalLabel('MEZ')],
    ]);
    const legacyClinicians = new Map([
        ['Dr. Avery Ellis', 'Dr. Rania Khalil'],
        ['Dr. Rowan Mercer', 'Dr. Mohammad Hamdan'],
        ['Dr. Morgan Bell', 'Dr. Hala Nasser'],
    ]);

    // Remove only the exact fictional entries created by the frontend verification runs.
    const verificationEntries = {
        visit: { type: ['Demo continuity visit', 'Final frontend demo visit'] },
        prescription: { medication: ['Demo sample medication', 'Final demo prescription'] },
        diagnosis: { diagnosis: ['Demo diagnosis entry', 'Final demo diagnosis'] },
        lab: { test: ['Demo sample lab', 'Final demo lab'] },
        referral: { reason: ['Demo continuity referral', 'Final demo referral'] },
        appointment: { type: ['Demo continuity appointment', 'Final demo appointment'] },
        note: { note: ['Internal Medicine', 'ملاحظة متابعة تجريبية'] },
    };

    function isVerificationEntry(entry) {
        if (entry?.patientId !== patientDemoId || entry.fields?.doctor !== demoDoctors.D01.name) return false;
        const entryFields = verificationEntries[entry.type];
        if (!entryFields || !Object.hasOwn(verificationEntries, entry.type)) return false;
        const [field, labels] = Object.entries(entryFields)[0];
        const { date, facility, from } = entry.fields;
        const expectedDate = entry.type === 'appointment' ? ['2026-12-15', '2026-12-16'] : ['2026-11-27'];
        return expectedDate.includes(date) && (facility || from) === hospitalLabel('NNU') && labels.includes(entry.fields[field]);
    }

    function localizeSavedFields(fields) {
        const localized = { ...fields };
        for (const field of ['facility', 'from', 'to']) {
            if (legacyFacilities.has(fields[field])) localized[field] = legacyFacilities.get(fields[field]);
        }
        if (legacyClinicians.has(fields.doctor)) localized.doctor = legacyClinicians.get(fields.doctor);
        return localized;
    }

    function readUpdates() {
        try {
            const entries = JSON.parse(localStorage.getItem(key) || '[]');
            if (!Array.isArray(entries)) return [];
            return entries.filter((entry) => !isVerificationEntry(entry));
        } catch {
            return [];
        }
    }

    function entryText(entry, field) {
        const span = document.createElement('span');
        span.textContent = entry[field] || 'Not recorded';
        if (entry.enteredFields?.includes(field) && entry[field]) {
            span.dataset.recordEntry = '';
            span.dir = 'auto';
        }
        return span;
    }

    function entrySummary(entry, fields) {
        const fragment = document.createDocumentFragment();
        fields.forEach((field, index) => {
            if (index) fragment.append(' · ');
            fragment.append(entryText(entry, field));
        });
        return fragment;
    }

    function storedUpdates(healthId) {
        const prefix = updatePrefix + (healthId ? healthId + '.' : '');
        const entries = [];
        for (let index = 0; index < localStorage.length; index++) {
            const storageKey = localStorage.key(index);
            if (!storageKey?.startsWith(prefix)) continue;
            try {
                const entry = JSON.parse(localStorage.getItem(storageKey));
                if (entry?.fields) entries.push(entry);
            } catch {
                // An unreadable entry must not prevent other records from loading.
            }
        }
        return entries.sort((a, b) => a.savedAt - b.savedAt || a.id.localeCompare(b.id));
    }

    function add(healthId, type, fields) {
        if (!demoPatients.some(patient => patient.id === healthId)) throw new Error('Unknown Health ID');
        const id = crypto.randomUUID();
        const entry = { id, healthId, type, fields, savedAt: Date.now() };
        // Each write owns its key, so separate tabs can append without replacing each other's data.
        localStorage.setItem(updatePrefix + healthId + '.' + id, JSON.stringify(entry));
        window.dispatchEvent(new Event('medical-record-change'));
    }

    function familyEntries(healthId, fixture) {
        const legacy = JSON.parse(localStorage.getItem(legacyFamilyPrefix + healthId));
        const entries = new Map((legacy || fixture || []).map(entry => [entry.id, entry]));
        const updates = storedUpdates(healthId).filter(entry => entry.type === 'family');
        for (const { fields } of updates) entries.set(fields.id, fields);
        return legacy || fixture || updates.length ? [...entries.values()] : undefined;
    }

    const ageDateFormat = new Intl.DateTimeFormat('en-GB', {
        timeZone: demoTimeZone, year: 'numeric', month: 'numeric', day: 'numeric',
    });

    function formatAge(birthDate, now = new Date()) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return 'Not recorded';
        const birth = new Date(birthDate + 'T00:00:00Z');
        if (!Number.isFinite(+birth) || birth.toISOString().slice(0, 10) !== birthDate) return 'Not recorded';

        const today = Object.fromEntries(ageDateFormat.formatToParts(now).map(({ type, value }) => [type, Number(value)]));
        const month = today.month - 1;
        const elapsedDays = (Date.UTC(today.year, month, today.day) - birth.getTime()) / 86400000;
        if (elapsedDays < 0) return 'Not recorded';

        // In shorter months, count the anniversary on the last day of the month.
        const monthEnd = new Date(Date.UTC(today.year, month + 1, 0)).getUTCDate();
        const completedMonths = (today.year - birth.getUTCFullYear()) * 12 + month - birth.getUTCMonth()
            - Number(today.day < Math.min(birth.getUTCDate(), monthEnd));
        const [value, unit] = completedMonths >= 12 ? [Math.floor(completedMonths / 12), 'year']
            : completedMonths >= 1 ? [completedMonths, 'month'] : [elapsedDays, 'day'];
        return value + ' ' + unit + (value === 1 ? '' : 's');
    }

    function records() {
        const patients = demoPatients.map((patient) => {
            const prescriptions = demoPrescriptions.filter((item) => item.patientId === patient.id)
                .map((item) => ({ ...item, doctor: demoDoctors[item.doctorId].name, facility: hospitalLabel(demoDoctors[item.doctorId].hospitalId) }));
            return {
                ...patient, ...citizenData.metadata(patient.id), nameAr: arabicCopy.get(patient.name), facility: hospitalLabel(patient.hospitalId),
                address: patient.city + ' · Palestine (demo locality)',
                contact: patient.id.toLowerCase() + '@patient.example',
                emergencyContact: 'Demo family contact · emergency-' + patient.id.toLowerCase() + '@patient.example',
                conditions: [...(patient.conditions || [])],
                allergyEntries: [], conditionEntries: [], reports: [],
                allergies: patient.allergies || ['No allergies documented in the demo record'],
                visits: demoVisits.filter((visit) => visit.patientId === patient.id).map((visit) => ({
                    ...visit, doctor: demoDoctors[visit.doctorId].name, department: demoDoctors[visit.doctorId].specialty,
                    facility: hospitalLabel(visit.hospitalId),
                })),
                notes: patient.notes ? [{ note: patient.notes }] : [], diagnoses: [], prescriptions,
                labs: demoLabs.filter((item) => item.patientId === patient.id)
                    .map((item) => ({ ...item, facility: hospitalLabel(item.hospitalId), doctor: demoDoctors[item.doctorId].name })),
            };
        });
        const referrals = demoReferrals.map((item) => ({
            ...item, from: hospitalLabel(item.fromId), to: hospitalLabel(item.toId),
            doctor: demoDoctors[item.doctorId].name,
        }));
        const appointments = demoAppointments.map((item) => {
            const doctor = demoDoctors[item.doctorId];
            return { ...item, doctor: doctor.name, department: doctor.specialty,
                facility: hospitalLabel(doctor.hospitalId), timeZone: demoTimeZone };
        });
        const activity = [];
        for (const { id, healthId, patientId = healthId, type, fields: savedFields } of [
            ...readUpdates(), ...storedUpdates().filter(entry => entry.type !== 'family'),
        ]) {
            const patient = patients.find((item) => item.id === patientId);
            if (!patient || !savedFields) continue;
            activity.push({ patientId, type, date: savedFields.date });
            const fields = { ...localizeSavedFields(savedFields), id, patientId };
            if (!fields.enteredFields) {
                fields.enteredFields = ['note', 'diagnosis', 'medication', 'dosage', 'frequency', 'type', 'department', 'treatment', 'medications', 'reason'];
            }
            if (type === 'visit') patient.visits.push(fields);
            if (type === 'note') patient.notes.push(fields);
            if (type === 'diagnosis') patient.diagnoses.push(fields);
            if (type === 'prescription') patient.prescriptions.push(fields);
            if (type === 'referral') referrals.push(fields);
            if (type === 'lab') patient.labs.push(fields);
            if (type === 'report') patient.reports.push(fields);
            if (type === 'allergy') patient.allergyEntries.push(fields);
            if (type === 'chronic') patient.conditionEntries.push(fields);
            if (type === 'vaccination') patient.vaccinations.push(fields);
            if (type === 'appointment') appointments.push({ ...fields, timeZone: demoTimeZone });
        }
        for (const patient of patients) {
            patient.visits.sort((a, b) => b.date.localeCompare(a.date));
            patient.medications = patient.prescriptions.filter(item => item.status === 'Active');
            // Notes created before the visibility selector were already shared in this demo.
            patient.citizenNotes = patient.notes.filter(item => item.visibility === undefined || item.visibility === 'citizen');
            if (patient.allergyEntries.length) {
                patient.allergies = [...new Set([
                    ...patient.allergies.filter(item => item !== 'No allergies documented in the demo record'),
                    ...patient.allergyEntries.map(item => item.allergy),
                ])];
            }
            patient.conditions = [...new Set([...patient.conditions, ...patient.conditionEntries.map(item => item.condition)])];
            patient.reports = [...patient.reports, ...patient.labs.filter(item => item.report)];
        }
        appointments.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
        referrals.sort((a, b) => b.date.localeCompare(a.date));
        return { patients, activity, appointments: appointments.filter((item) => item.status !== 'Completed'),
            previousAppointments: appointments.filter((item) => item.status === 'Completed'), referrals };
    }

    function timeline(patient, appointments, referrals, { clinical = false } = {}) {
        const groups = [
            [patient.visits, 'Hospital visit', 'type'],
            [patient.diagnoses, 'Diagnosis', 'diagnosis'],
            [clinical ? patient.notes : patient.citizenNotes, 'Medical note', 'note'],
            [patient.labs, 'Lab result', 'test'],
            [patient.prescriptions, 'Prescription', 'medication'],
            [patient.vaccinations, 'Vaccination', 'name'],
            [patient.allergyEntries, 'Allergy', 'allergy'],
            [patient.conditionEntries, 'Chronic condition', 'condition'],
            [patient.reports.filter(report => !patient.labs.includes(report)), 'Medical report', 'test'],
            [appointments, 'Appointment', 'type'],
            [referrals, 'Referral', 'reason'],
        ];
        const birth = { kind: 'Health record established', field: 'facility', entry: {
            date: patient.birthDate, facility: patient.birthCity,
        } };
        const events = groups.flatMap(([entries, kind, field]) =>
            entries.filter(entry => entry.date).map(entry => ({ kind, field, entry })),
        );
        return [birth, ...events].sort((a, b) => a.entry.date.localeCompare(b.entry.date));
    }

    function subscribe(listener) {
        window.addEventListener('medical-record-change', listener);
        window.addEventListener('storage', (event) => {
            if (event.key === null || event.key === key || event.key.startsWith(updatePrefix) || event.key.startsWith(legacyFamilyPrefix)) listener();
        });
    }

    return { add, records, familyEntries, timeline, subscribe, entryText, entrySummary, formatDate: demoDate, formatAge };
})();
