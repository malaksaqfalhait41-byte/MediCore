const form = document.querySelector('#login-form');
const role = document.querySelector('#role');
const identifier = document.querySelector('#identifier');
const password = document.querySelector('#password');
const passwordToggle = document.querySelector('#password-toggle');
const remember = document.querySelector('#remember');
const status = document.querySelector('#login-status');
const dashboardLink = document.querySelector('#doctor-workspace');
const loginParams = new URLSearchParams(location.search);
const requestedRole = loginParams.get('role');
const demoFill = document.querySelector('.demo-fill');
// The sample password is the one printed in the Demo mode panel.
const demoPasswordNode = document.querySelector('.demo-panel code');
let demoAccounts = [];

function showStatus(message, kind = '') {
    dashboardLink.hidden = true;
    status.textContent = message;
    status.className = kind ? 'login-status is-' + kind : 'login-status';
}

function fieldError(field, message) {
    const error = document.querySelector('#' + field.id + '-error');
    error.textContent = message;
    error.hidden = !message;
    if (message) {
        field.setAttribute('aria-invalid', 'true');
    } else {
        field.removeAttribute('aria-invalid');
    }
}

const roleLabels = { doctor: 'Doctor', patient: 'Patient', admin: 'Admin' };
const dashboardLabels = { doctor: 'Open doctor workspace →', patient: 'Open patient dashboard →', admin: 'Open admin console →' };
const hasRole = (value) => Array.from(role.options).some((option) => option.value === value);
let roleTouched = false;

// The remembered role lives in an HttpOnly cookie, so the server reports it.
api.get('auth/preferences.php').then((preference) => {
    if (!preference.role || !hasRole(preference.role)) return;
    remember.checked = true;
    if (!hasRole(requestedRole) && !roleTouched) role.value = preference.role;
}).catch(() => {
    // Without the preference the page keeps its default role.
});

function accountName(value) {
    return value.trim().toLowerCase().replace(/@medicore\.example$/, '');
}

function isDemoAccount(selectedRole, account) {
    return demoAccounts.some((item) => item.role === selectedRole && item.username === account);
}

if (hasRole(requestedRole)) role.value = requestedRole;
const activatedAccount = loginParams.get('account');
if (role.value === 'patient' && activatedAccount && /^[a-z0-9._-]{1,60}$/i.test(activatedAccount)) identifier.value = activatedAccount;

remember.addEventListener('change', () => {
    if (!remember.checked) api.post('auth/preferences.php', { remember: false }).catch(() => {});
});

for (const field of [identifier, password]) {
    field.addEventListener('input', () => {
        fieldError(field, '');
        showStatus('');
    });
}

role.addEventListener('change', () => {
    roleTouched = true;
    showStatus('');
});

passwordToggle.addEventListener('click', () => {
    const reveal = password.type === 'password';
    password.type = reveal ? 'text' : 'password';
    passwordToggle.textContent = reveal ? 'Hide' : 'Show';
    passwordToggle.setAttribute('aria-label', reveal ? 'Hide password' : 'Show password');
});

demoFill.addEventListener('click', () => {
    const account = accountName(identifier.value);
    identifier.value = (isDemoAccount(role.value, account) ? account : role.value) + '@medicore.example';
    password.value = demoPasswordNode ? demoPasswordNode.textContent.trim() : '';
    fieldError(identifier, '');
    fieldError(password, '');
    showStatus('Sample sign-in details filled. Use your activation password if you changed it.');
});

document.querySelector('#forgot').addEventListener('click', (event) => {
    event.preventDefault();
    showStatus('The demo has no password reset. Use the password shown in Demo mode or fill the selected account.');
});

form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const enteredIdentifier = identifier.value.trim();
    const validIdentifier = /^(?:[a-z0-9]+(?:[._-][a-z0-9]+)*)(?:@[a-z0-9.-]+\.[a-z]{2,})?$/i.test(enteredIdentifier);
    const accountError = !enteredIdentifier ? 'Enter the demo email or username.'
        : validIdentifier ? '' : 'Enter a valid email address or demo username.';
    const passwordError = password.value ? '' : 'Enter the demo password.';

    fieldError(identifier, accountError);
    fieldError(password, passwordError);

    if (accountError || passwordError) {
        showStatus('Complete the highlighted fields.', 'error');
        (accountError ? identifier : password).focus();
        return;
    }

    const selectedRole = role.value;
    const submit = form.querySelector('[type="submit"]');
    if (submit.disabled) return;
    submit.disabled = true;
    let session;
    try {
        session = await api.post('auth/login.php', {
            role: selectedRole, identifier: enteredIdentifier, password: password.value, remember: remember.checked,
        });
    } catch (error) {
        if (error.status === 401) {
            showStatus('Those details do not match the selected demo role. Check the account or use the fill button.', 'error');
        } else if (error.status === 0) {
            showStatus('The MediCore server could not be reached. Start Apache and MySQL in XAMPP and try again.', 'error');
        } else {
            showStatus(error.message, 'error');
        }
        return;
    } finally {
        submit.disabled = false;
    }

    const signedInRole = session.user.role;
    password.value = '';
    if (password.type === 'text') passwordToggle.click();
    showStatus('Demo login successful as ' + roleLabels[signedInRole] + '.', 'success');
    dashboardLink.href = authSession.dashboard(signedInRole, loginParams.get('section'));
    dashboardLink.textContent = dashboardLabels[signedInRole];
    dashboardLink.hidden = false;
    location.assign(dashboardLink.href);
});

passwordToggle.setAttribute('aria-label', 'Show password');
passwordToggle.disabled = false;
demoFill.disabled = false;
form.querySelector('[type="submit"]').disabled = false;

if (loginParams.has('signedOut')) showStatus('You have signed out of the demo.', 'success');

const accountsList = document.querySelector('.demo-accounts ul');
api.get('auth/demo-accounts.php').then(({ accounts }) => {
    demoAccounts = accounts;
    accountsList.replaceChildren(...accounts.map(account => {
        const row = document.createElement('li');
        const name = document.createElement('span');
        const login = document.createElement('code');
        const choose = document.createElement('button');
        name.textContent = account.role === 'doctor' ? 'Doctor' : account.role === 'admin' ? 'Administrator' : account.name;
        login.textContent = account.username;
        choose.type = 'button';
        choose.className = 'button button-outline';
        choose.textContent = 'Use account';
        choose.addEventListener('click', () => {
            role.value = account.role;
            identifier.value = account.username;
            demoFill.click();
            identifier.focus();
        });
        row.append(name, ' · ', login, ' ', choose);
        return row;
    }));
}).catch(() => {
    // The static account list in the page stays visible when the list cannot be loaded.
});
document.querySelector('#citizen-activation-link').hidden = false;
