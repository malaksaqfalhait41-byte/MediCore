(() => {
    const byId = id => document.getElementById(id);
    const form = byId('login-form');
    const select = byId('activation-account');
    const accounts = citizenData.accounts();
    const status = byId('activation-status');
    const account = () => accounts.find(item => item.username === select.value);
    const phoneStep = byId('activation-phone-step');
    const passwordStep = byId('activation-password-step');
    const signIn = byId('activation-login');
    let identityVerified = false;
    let phoneVerified = false;

    select.replaceChildren(new Option('Choose a sample citizen', ''), ...accounts.map(item => new Option(item.name, item.username)));

    function message(text, error = false) {
        status.textContent = text;
        status.className = 'login-status ' + (error ? 'is-error' : 'is-success');
    }

    select.addEventListener('change', () => {
        const person = account();
        byId('activation-id').value = person?.nationalId || '';
        byId('activation-birth').value = person?.birthDate || '';
        byId('activation-phone').value = person?.phone || '';
        for (const id of ['activation-code', 'activation-password', 'activation-confirm']) byId(id).value = '';
        identityVerified = phoneVerified = false;
        phoneStep.hidden = passwordStep.hidden = signIn.hidden = true;
        status.textContent = '';
    });

    byId('verify-identity').addEventListener('click', () => {
        const person = account();
        identityVerified = Boolean(person && byId('activation-id').value === person.nationalId &&
            byId('activation-birth').value === person.birthDate);
        if (!identityVerified) {
            message('Choose a sample citizen before verifying identity.', true);
            select.focus();
            return;
        }
        phoneStep.hidden = false;
        message('Sample identity verified.');
        byId('activation-code').focus();
    });

    byId('verify-phone').addEventListener('click', () => {
        phoneVerified = identityVerified && byId('activation-code').value.trim() === citizenData.code;
        passwordStep.hidden = !phoneVerified;
        if (!phoneVerified) {
            message('Enter the displayed sample code.', true);
            byId('activation-code').focus();
            return;
        }
        message('Sample phone verified.');
        byId('activation-password').focus();
    });

    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (!identityVerified || !phoneVerified) return;
        const person = account();
        const password = byId('activation-password');
        const confirm = byId('activation-confirm');
        if (password.value.length < 8 || password.value.length > 72 || password.value !== confirm.value) {
            message('Enter matching sample passwords of 8–72 characters.', true);
            password.focus();
            return;
        }
        const submit = form.querySelector('[type=submit]');
        if (submit.disabled) return;
        submit.disabled = select.disabled = true;
        try {
            await citizenData.activate(person.username, password.value);
            password.value = confirm.value = '';
            passwordStep.hidden = true;
            signIn.href = 'login.html?role=patient&account=' + encodeURIComponent(person.username);
            signIn.hidden = false;
            message('Access activated for the existing sample record. Sign in with the password you created.');
            signIn.focus();
        } catch {
            message('Activation could not be saved in this browser.', true);
        } finally {
            submit.disabled = select.disabled = false;
        }
    });
})();
