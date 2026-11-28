(() => {
    const dialog = document.getElementById('product-tour');
    const opener = document.querySelector('[aria-controls="product-tour"]');
    const steps = Array.from(dialog.querySelectorAll('.tour-step'));
    const counter = dialog.querySelector('[data-tour-count]');
    const progress = dialog.querySelector('progress');
    const previous = dialog.querySelector('[data-tour-previous]');
    const next = dialog.querySelector('[data-tour-next]');
    const done = dialog.querySelector('[data-tour-done]');
    let current = 0;

    function showStep(index) {
        current = index;
        steps.forEach((step, position) => { step.hidden = position !== current; });
        progress.value = current + 1;
        counter.textContent = `${current + 1} / ${steps.length}`;
        previous.disabled = current === 0;
        next.hidden = current === steps.length - 1;
        done.hidden = !next.hidden;
    }

    function move(delta) {
        const index = current + delta;
        if (index < 0 || index >= steps.length) return;
        showStep(index);
        steps[current].querySelector('h3').focus();
        dialog.scrollTop = 0;
    }

    opener.addEventListener('click', () => {
        showStep(0);
        dialog.showModal();
        dialog.scrollTop = 0;
    });
    dialog.addEventListener('close', () => opener.focus());
    dialog.querySelectorAll('.tour-close').forEach(button => {
        button.addEventListener('click', () => dialog.close());
    });
    previous.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    dialog.addEventListener('keydown', event => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        event.preventDefault();
        const forward = document.documentElement.dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
        move(event.key === forward ? 1 : -1);
    });
    opener.hidden = false;
})();
