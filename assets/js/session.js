// Server-side sign-in state for the dashboards and the login page.
const authSession = (() => {
    const destinations = { doctor: 'doctor-dashboard.html', patient: 'patient-dashboard.html', admin: 'admin.html' };
    const doctorSections = new Set(['#workspace', '#patients', '#recent-visits', '#appointments', '#prescriptions', '#labs', '#referrals', '#alerts', '#activity']);
    const patientSections = new Set(['#overview', '#medical-record', '#visits', '#prescriptions', '#labs', '#appointments', '#referrals', '#personal-information', '#vaccinations', '#lifelong-timeline', '#medical-reports', '#family-medical-history', '#tutorial']);

    const adminSections = new Set(['#registrations', '#reviewed']);

    function dashboard(role, fragment) {
        const allowed = { doctor: doctorSections, patient: patientSections, admin: adminSections }[role];
        return destinations[role] + (allowed.has(fragment) ? fragment : '');
    }

    function loginUrl(role) {
        return 'login.html?role=' + role;
    }

    function redirectToLogin(role) {
        location.replace(loginUrl(role) + (location.hash ? '&section=' + encodeURIComponent(location.hash) : ''));
    }

    async function current() {
        try {
            return await api.get('auth/me.php');
        } catch (error) {
            if (error.status === 401) return null;
            throw error;
        }
    }

    // Resolves with the session details, or null after sending the visitor to the login page.
    async function requireRole(role) {
        let session;
        try {
            session = await current();
        } catch {
            document.querySelector('[data-demo-user]').textContent = 'The MediCore server could not be reached.';
            return null;
        }
        if (!session || session.user.role !== role) {
            redirectToLogin(role);
            return null;
        }
        // Pages restored from the back-forward cache must check the session again.
        window.addEventListener('pageshow', async (event) => {
            if (!event.persisted) return;
            const latest = await current().catch(() => null);
            if (!latest || latest.user.role !== role || latest.user.username !== session.user.username) redirectToLogin(role);
        });
        document.querySelector('[data-demo-user]').textContent = session.user.name;
        document.querySelector('[data-demo-logout]').addEventListener('click', async (event) => {
            event.currentTarget.disabled = true;
            try {
                await api.post('auth/logout.php');
            } finally {
                location.replace(loginUrl(role) + '&signedOut=1');
            }
        });
        return session;
    }

    return { requireRole, dashboard, current };
})();
