(() => {
    const form = document.querySelector('#doctor-registration');
    const governorate = form.querySelector('#registration-governorate');
    const facility = form.querySelector('#registration-hospital');
    const status = form.querySelector('#registration-status');
    const preview = form.querySelector('#registration-preview');
    const name = form.querySelector('#demo-name');
    const email = form.querySelector('#demo-email');
    const specialty = form.querySelector('#registration-specialty');
    const password = form.querySelector('#registration-password');
    const confirm = form.querySelector('#registration-confirm');
    const submit = form.querySelector('[type=submit]');
    let hospitals = [];
    let reviewed;

    function updateFacilities() {
        const available = hospitals.filter(row => row.governorate_en === governorate.value);
        const options = available.map(row => [row.id, hospitalData.localized(row, 'name')])
            .sort((a, b) => a[1].localeCompare(b[1], document.documentElement.lang));
        hospitalData.filterOptions(facility, 'Select a hospital', options);
        facility.disabled = !available.length;
    }

    function drawPreview() {
        if (!reviewed) return;
        preview.hidden = false;
        preview.textContent = [hospitalData.localized(reviewed, 'name'), hospitalData.localized(reviewed, 'governorate')].join(' · ');
    }

    function refreshLanguage() {
        hospitalData.filterOptions(governorate, 'Select a governorate', hospitalData.options(hospitals, 'governorate'));
        updateFacilities();
        drawPreview();
    }

    form.addEventListener('input', event => {
        event.target.removeAttribute('aria-invalid');
        status.textContent = '';
        preview.hidden = true;
        reviewed = null;
    });
    governorate.addEventListener('change', () => {
        facility.value = '';
        facility.removeAttribute('aria-invalid');
        updateFacilities();
    });
    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (submit.disabled) return;
        const selected = hospitals.find(row => row.id === facility.value && row.governorate_en === governorate.value);
        const invalid = !name.value.trim() ? name : !email.validity.valid ? email : !specialty.value ? specialty
            : !governorate.value ? governorate : !selected ? facility : null;
        if (invalid) {
            status.textContent = 'Enter a fictional name and email, then select a specialty, governorate and hospital.';
            invalid.setAttribute('aria-invalid', 'true');
            invalid.focus();
            return;
        }
        const passwordInvalid = password.value.length < 8 || password.value.length > 72 ? password
            : password.value !== confirm.value ? confirm : null;
        if (passwordInvalid) {
            status.textContent = 'Enter matching passwords of 8–72 characters.';
            passwordInvalid.setAttribute('aria-invalid', 'true');
            passwordInvalid.focus();
            return;
        }
        submit.disabled = true;
        try {
            await api.post('doctors/register.php', {
                name: name.value.trim(), email: email.value.trim(), specialty: specialty.value,
                governorate: governorate.value, hospitalId: selected.id, password: password.value, confirm: confirm.value,
            });
        } catch (error) {
            const field = { name, email, specialty, hospitalId: facility, governorate, password, confirm }[error.field];
            if (field) field.setAttribute('aria-invalid', 'true');
            status.textContent = error.status === 0
                ? 'The MediCore server could not be reached. Start Apache and MySQL in XAMPP and try again.'
                : error.message;
            return;
        } finally {
            submit.disabled = false;
        }
        password.value = confirm.value = '';
        reviewed = selected;
        status.textContent = 'Registration submitted. An administrator will review it before the account can sign in.';
        drawPreview();
    });
    document.addEventListener('medicore-language-change', refreshLanguage);
    api.get('doctors/specialties.php').then(({ specialties }) => {
        hospitalData.filterOptions(specialty, 'Select a specialty', specialties.map(value => [value, value]));
        specialty.disabled = false;
    }).catch(() => {
        status.textContent = 'Specialties could not be loaded. Reload the page to try again.';
    });
    hospitalData.load().then(data => {
        hospitals = data;
        governorate.disabled = submit.disabled = false;
        refreshLanguage();
        status.textContent = '';
    }).catch(() => {
        status.textContent = 'Hospital data could not be loaded. Reload the page to try again.';
    });
})();
