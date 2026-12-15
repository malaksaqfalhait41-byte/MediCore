// Mirrors the Citizen/Doctor segmented control with the hidden #role select that login.js reads.
// Runs after login.js (deferred order), so the saved role and ?role= value are already applied.
(() => {
    const select = document.querySelector('#role');
    const choices = document.querySelectorAll('input[name="role-choice"]');
    if (!select || !choices.length) return;

    const showSelected = () => {
        for (const choice of choices) choice.checked = choice.value === select.value;
    };

    for (const choice of choices) {
        choice.addEventListener('change', () => {
            if (!choice.checked) return;
            select.value = choice.value;
            select.dispatchEvent(new Event('change'));
        });
    }

    // The "Use account" buttons set #role.value without firing an event; resync after their click.
    document.querySelector('.demo-accounts')?.addEventListener('click', showSelected);
    showSelected();
})();
