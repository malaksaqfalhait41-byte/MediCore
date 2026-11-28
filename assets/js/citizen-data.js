// All identifiers and account operations below belong to the standalone sample.
const citizenData = (() => {
    const password = 'DemoCare2026!';
    const code = '246810';
    const accountIds = new Map([
        ['patient', 'MC-DEMO-014'],
        ['patient.mohammad', 'MC-DEMO-022'],
        ['citizen.newborn', 'MC-DEMO-061'],
        ['citizen.child', 'MC-DEMO-062'],
        ['citizen.young', 'MC-DEMO-063'],
        ['citizen.senior', 'MC-DEMO-064'],
    ]);
    const guardianLinks = new Map([['MC-DEMO-014', ['MC-DEMO-061', 'MC-DEMO-062']]]);
    const births = new Map([
        ['MC-DEMO-014', 'Nablus'], ['MC-DEMO-022', 'Ramallah'],
        ['MC-DEMO-061', 'Nablus'], ['MC-DEMO-062', 'Nablus'], ['MC-DEMO-063', 'Ramallah'], ['MC-DEMO-064', 'Hebron'],
    ]);
    const vaccinations = new Map([
        ['MC-DEMO-062', [{ name: 'Routine childhood vaccination', date: '2020-03-17', facility: 'Nablus' }]],
        ['MC-DEMO-063', [{ name: 'Routine vaccination review', date: '2018-09-10', facility: 'Ramallah' }]],
    ]);
    const activationKey = 'medicore.citizenActivation.';
    const guardianKey = 'medicore.guardianVerification.';

    function identifiers(id) {
        const suffix = id.split('-').at(-1);
        return { healthId: id, nationalId: suffix.padStart(9, '0'), phone: '000-000-' + suffix.padStart(4, '0') };
    }

    function metadata(id) {
        return { ...identifiers(id), birthCity: births.get(id) || 'Not recorded', vaccinations: [...(vaccinations.get(id) || [])] };
    }

    function accounts() {
        return [...accountIds].map(([username, id]) => {
            const profile = demoPatients.find(patient => patient.id === id);
            return {username, id, name: profile.name, birthDate: profile.birthDate, ...identifiers(id)};
        });
    }

    async function digest(value, salt) {
        const bytes = new TextEncoder().encode(salt + ':' + value);
        return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), byte => byte.toString(16).padStart(2, '0')).join('');
    }

    async function activate(username, password) {
        if (!accountIds.has(username)) throw new Error('Unknown sample account');
        const salt = crypto.randomUUID();
        const hash = await digest(password, salt);
        localStorage.setItem(activationKey + username, JSON.stringify({salt, hash}));
    }

    async function verifies(username, candidate) {
        if (!accountIds.has(username)) return false;
        const saved = localStorage.getItem(activationKey + username);
        if (!saved) return candidate === password;
        const {salt, hash} = JSON.parse(saved);
        return await digest(candidate, salt) === hash;
    }

    function children(id) {
        return guardianLinks.get(id) || [];
    }

    function hasGuardianAccess(id) {
        return children(id).length > 0 && localStorage.getItem(guardianKey + id) === 'verified';
    }

    function verifyGuardian(id) {
        if (!children(id).length) return false;
        localStorage.setItem(guardianKey + id, 'verified');
        return true;
    }

    return {password, code, accountIds, accounts, metadata, activate, verifies, children, hasGuardianAccess, verifyGuardian};
})();
