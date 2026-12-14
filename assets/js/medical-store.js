// Health record access through the MediCore API, plus shared formatting helpers.
const medicalStore = (() => {
    const timeZone = 'Asia/Hebron';
    const endpoints = {
        visit: 'visits/create.php',
        diagnosis: 'diagnoses/create.php',
        prescription: 'prescriptions/create.php',
        lab: 'lab-results/create.php',
        report: 'reports/create.php',
        referral: 'referrals/create.php',
        appointment: 'appointments/create.php',
        note: 'notes/create.php',
        allergy: 'allergies/create.php',
        chronic: 'chronic-conditions/create.php',
        vaccination: 'vaccinations/create.php',
    };

    const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone });
    const formatDate = (date) => dateFormat.format(new Date(date + 'T12:00:00Z'));

    function entryText(entry, field) {
        const span = document.createElement('span');
        span.textContent = entry[field] || 'Not recorded';
        // Text typed by clinicians is shown as written and is not translated.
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

    const ageDateFormat = new Intl.DateTimeFormat('en-GB', {
        timeZone, year: 'numeric', month: 'numeric', day: 'numeric',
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

    // Adds the derived lists the dashboards read.
    function normalize(patient) {
        patient.medications = patient.prescriptions.filter(item => item.status === 'Active');
        patient.citizenNotes = patient.notes.filter(item => item.visibility === undefined || item.visibility === 'citizen');
        patient.reports = [...patient.reports, ...patient.labs.filter(item => item.report)];
        return patient;
    }

    async function patient(healthId) {
        const { patient: record } = await api.get('patients/record.php', { id: healthId });
        return normalize(record);
    }

    function add(healthId, type, fields) {
        if (!Object.hasOwn(endpoints, type)) return Promise.reject(new Error('Unknown entry type'));
        return api.post(endpoints[type], { patientId: healthId, fields });
    }

    // Uploads a file for a lab result or medical report that was just saved.
    function attach(healthId, type, recordId, file) {
        const form = new FormData();
        form.append('patientId', healthId);
        form.append('recordType', type);
        form.append('recordId', recordId);
        form.append('file', file);
        return api.upload('attachments/upload.php', form);
    }

    // A "View attachment" link followed by the file name as uploaded.
    function attachmentLink(file) {
        const link = document.createElement('a');
        link.className = 'text-link';
        link.href = api.url('attachments/view.php', { id: file.id });
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent = 'View attachment';
        const name = document.createElement('span');
        name.textContent = '(' + file.name + ')';
        name.dataset.recordEntry = '';
        name.dir = 'auto';
        return [link, ' ', name];
    }

    async function saveFamily(healthId, entry) {
        const { family } = await api.post('family-history/save.php', { patientId: healthId, ...entry });
        return family;
    }

    const overview = () => api.get('doctor/overview.php');
    const search = (q, status) => api.get('patients/search.php', { q, status });
    const options = () => api.get('doctors/options.php');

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

    return { patient, add, attach, attachmentLink, saveFamily, overview, search, options, timeline, entryText, entrySummary, formatDate, formatAge };
})();
