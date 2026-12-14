(() => {
    const byId = id => document.getElementById(id);
    const form = byId('login-form');
    const select = byId('activation-account');
    const status = byId('activation-status');
    const phoneStep = byId('activation-phone-step');
    const passwordStep = byId('activation-password-step');
    const signIn = byId('activation-login');
    let accounts = [];
    let identityVerified = false;
    let phoneVerified = false;
    const account = () => accounts.find(item => item.username === select.value);

    function message(text, error = false) {
        status.textContent = text;
        status.className = 'login-status ' + (error ? 'is-error' : 'is-success');
    }

    function failure(error) {
        return error.status === 0
            ? 'The MediCore server could not be reached. Start Apache and MySQL in XAMPP and try again.'
            : error.message;
    }

    select.replaceChildren(new Option('Choose a sample citizen', ''));
    api.get('citizen/accounts.php').then(data => {
        accounts = data.accounts;
        select.append(...accounts.map(item => new Option(item.name, item.username)));
    }).catch(error => message(failure(error), true));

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

    async function busy(button, task) {
        if (button.disabled) return;
        button.disabled = true;
        try {
            await task();
        } finally {
            button.disabled = false;
        }
    }

    byId('verify-identity').addEventListener('click', event => busy(event.currentTarget, async () => {
        const person = account();
        if (!person) {
            message('Choose a sample citizen before verifying identity.', true);
            select.focus();
            return;
        }
        try {
            await api.post('citizen/verify-identity.php', {
                username: person.username,
                nationalId: byId('activation-id').value,
                birthDate: byId('activation-birth').value,
            });
        } catch (error) {
            identityVerified = false;
            message(failure(error), true);
            return;
        }
        identityVerified = true;
        phoneVerified = false;
        phoneStep.hidden = false;
        passwordStep.hidden = true;
        message('Sample identity verified.');
        byId('activation-code').focus();
    }));

    byId('verify-phone').addEventListener('click', event => busy(event.currentTarget, async () => {
        if (!identityVerified) return;
        const code = byId('activation-code').value.trim();
        if (!/^\d{6}$/.test(code)) {
            message('Enter the displayed sample code.', true);
            byId('activation-code').focus();
            return;
        }
        try {
            await api.post('citizen/verify-phone.php', { code });
        } catch (error) {
            phoneVerified = false;
            passwordStep.hidden = true;
            message(error.status === 422 ? 'Enter the displayed sample code.' : failure(error), true);
            byId('activation-code').focus();
            return;
        }
        phoneVerified = true;
        passwordStep.hidden = false;
        message('Sample phone verified.');
        byId('activation-password').focus();
    }));

    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (!identityVerified || !phoneVerified) return;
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
            const result = await api.post('citizen/activate.php', { password: password.value, confirm: confirm.value });
            password.value = confirm.value = '';
            passwordStep.hidden = true;
            identityVerified = phoneVerified = false;
            signIn.href = 'login.html?role=patient&account=' + encodeURIComponent(result.username);
            signIn.hidden = false;
            message('Access activated for the existing sample record. Sign in with the password you created.');
            signIn.focus();
        } catch (error) {
            message(failure(error), true);
        } finally {
            submit.disabled = select.disabled = false;
        }
    });
})();
