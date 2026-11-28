(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const handoff = document.querySelector('.handoff');
    const replay = document.querySelector('#replay-handoff');
    const status = document.querySelector('#handoff-status');
    const workflow = document.querySelector('#workflow-flow');
    let frame = null;

    function finishHandoff() {
        handoff.classList.remove('is-sending');
        handoff.classList.add('is-received');
        status.textContent = 'Sample referral received by ' + demoHospitals[demoReferrals[0].toId].short + '.';
        replay.firstChild.textContent = 'Replay handoff ';
    }

    replay.hidden = false;
    replay.addEventListener('click', () => {
        if (handoff.classList.contains('is-sending')) return;
        if (motion.matches) {
            finishHandoff();
            return;
        }
        handoff.classList.remove('is-received');
        handoff.classList.add('is-sending');
        status.textContent = 'Sharing sample referral…';
    });
    handoff.querySelector('.handoff-segment span').addEventListener('animationend', finishHandoff);

    function updateProgress() {
        frame = null;
        const start = innerHeight * .85;
        const { top, height } = workflow.getBoundingClientRect();
        const progress = Math.max(0, Math.min(1, (start - top) / Math.min(height, start * .65)));
        workflow.style.setProperty('--workflow-progress', progress.toFixed(3));
    }

    function scheduleProgress() {
        if (!motion.matches && frame === null) frame = requestAnimationFrame(updateProgress);
    }

    addEventListener('scroll', scheduleProgress, { passive: true });
    addEventListener('resize', scheduleProgress);
    motion.addEventListener('change', () => {
        if (motion.matches && handoff.classList.contains('is-sending')) finishHandoff();
        scheduleProgress();
    });
    scheduleProgress();
})();
