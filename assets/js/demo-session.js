// Browser-only role state for the fictional demonstration.
const demoSession = (() => {
    const key = 'medicore.activeDemoRole';
    const destinations = { doctor: 'doctor-dashboard.html', patient: 'patient-dashboard.html' };
    const patientKey = 'medicore.activeDemoPatient';
    function patientId() {
        try { return citizenData.accountIds.get(sessionStorage.getItem(patientKey)) || null; }
        catch { return null; }
    }

    function start(role, account) {
        sessionStorage.removeItem(key);
        if (role === 'patient') sessionStorage.setItem(patientKey, account);
        else sessionStorage.removeItem(patientKey);
        sessionStorage.setItem(key, role);
    }
    const doctorSections = new Set(['#workspace', '#patients', '#recent-visits', '#appointments', '#prescriptions', '#labs', '#referrals', '#alerts', '#activity']);
    const patientSections = new Set(['#overview', '#medical-record', '#visits', '#prescriptions', '#labs', '#appointments', '#referrals', '#personal-information', '#vaccinations', '#lifelong-timeline', '#medical-reports', '#family-medical-history', '#tutorial']);

    function activeRole() {
        try { return sessionStorage.getItem(key); } catch { return null; }
    }

    function dashboard(role, fragment) {
        const allowed = role === 'doctor' ? doctorSections : patientSections;
        return destinations[role] + (allowed.has(fragment) ? fragment : '');
    }

    function requireRole(role) {
        const login = 'login.html?role=' + role;
        const boundPatientId = role === 'patient' ? patientId() : null;
        const check = () => {
            if (activeRole() === role && (role === 'doctor' || patientId())) return true;
            const target = login + (location.hash ? '&section=' + encodeURIComponent(location.hash) : '');
            location.replace(target);
            return false;
        };
        if (!check()) return false;
        window.addEventListener('pageshow', () => {
            if (check() && role === 'patient' && patientId() !== boundPatientId) location.reload();
        });
        document.querySelector('[data-demo-user]').textContent = role === 'doctor' ? demoDoctors.D01.name
            : demoPatients.find((patient) => patient.id === patientId()).name;
        document.querySelector('[data-demo-logout]').addEventListener('click', () => {
            sessionStorage.removeItem(key);
            sessionStorage.removeItem(patientKey);
            location.replace(login + '&signedOut=1');
        });
        return true;
    }

    return { requireRole, dashboard, start, patientId, accepts: (role, account) => role === 'doctor' ? account === 'doctor' : citizenData.accountIds.has(account) };
})();
