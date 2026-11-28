(() => {
    const network = document.querySelector('.network');
    const stage = network.querySelector('.network-map');
    const svg = stage.querySelector('svg');
    const cards = [...stage.querySelectorAll('.hospital-node')];
    const labels = cards.map(card => card.querySelector('.network-label'));
    const record = stage.querySelector('.network-record');
    const routes = [...svg.querySelectorAll('.connection')];
    const pulses = [...svg.querySelectorAll('.network-pulse')];
    const control = network.querySelector('.network-pause');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let hospitals = [];
    let start = 0;
    let paused = reduced.matches;
    let inView = false;
    let rotationTimer;
    let fadeTimer;
    let pulseFrame;
    let animations = [];
    let lengths = [];

    function align() {
        const canvas = svg.getBoundingClientRect();
        if (!canvas.width || !canvas.height) return;
        svg.setAttribute('viewBox', `0 0 ${canvas.width} ${canvas.height}`);
        const center = record.getBoundingClientRect();
        lengths = routes.map((route, index) => {
            const box = cards[index].getBoundingClientRect();
            if (!box.width) return 0;
            const middleX = box.left + box.width / 2;
            const above = box.bottom <= center.top;
            const fromX = middleX - canvas.left;
            const fromY = (above ? box.bottom : box.top) - canvas.top;
            const toX = center.left + center.width * (middleX < center.left + center.width / 2 ? .25 : .75) - canvas.left;
            const toY = (above ? center.top : center.bottom) - canvas.top;
            const middleY = (fromY + toY) / 2;
            route.setAttribute('d', `M ${fromX} ${fromY} C ${fromX} ${middleY} ${toX} ${middleY} ${toX} ${toY}`);
            return route.getTotalLength();
        });
    }

    function drawNames() {
        labels.forEach((label, index) => {
            const hospital = hospitals[(start + index) % hospitals.length];
            label.dataset.recordEntry = '';
            label.querySelector('strong').textContent = hospitalData.localized(hospital, 'name');
            label.querySelector('small').textContent = hospitalData.localized(hospital, 'governorate');
        });
    }

    function rotate() {
        if (!canPlay()) return;
        rotationTimer = setTimeout(rotate, 5000);
        const changeNames = () => {
            start = (start + cards.length) % hospitals.length;
            drawNames();
        };
        if (reduced.matches) {
            changeNames();
            return;
        }
        animations = labels.map(label => label.animate([{opacity: 1}, {opacity: 0}], {duration: 200, fill: 'forwards'}));
        fadeTimer = setTimeout(() => {
            changeNames();
            animations.forEach(animation => animation.cancel());
            animations = labels.map(label => label.animate([{opacity: 0}, {opacity: 1}], {duration: 320, easing: 'ease-out'}));
        }, 200);
    }

    function drawPulses(now) {
        for (const [index, route] of routes.entries()) {
            if (!lengths[index]) continue;
            const phase = (now / 2600 + index * .25) % 1;
            const point = route.getPointAtLength(lengths[index] * phase);
            const pulse = pulses[index];
            pulse.setAttribute('cx', point.x);
            pulse.setAttribute('cy', point.y);
            pulse.setAttribute('opacity', Math.sin(phase * Math.PI));
            pulse.setAttribute('visibility', 'visible');
        }
        pulseFrame = requestAnimationFrame(drawPulses);
    }

    function canPlay() {
        return !paused && inView && !document.hidden;
    }

    function sync() {
        clearTimeout(rotationTimer);
        clearTimeout(fadeTimer);
        cancelAnimationFrame(pulseFrame);
        animations.forEach(animation => animation.cancel());
        pulses.forEach(pulse => pulse.setAttribute('visibility', 'hidden'));
        control.textContent = paused ? 'Resume network' : 'Pause network';
        if (canPlay()) {
            rotationTimer = setTimeout(rotate, 5000);
            if (!reduced.matches) pulseFrame = requestAnimationFrame(drawPulses);
        }
    }

    hospitalData.load().then(data => {
        hospitals = data;
        drawNames();
        cards.forEach(card => { card.hidden = false; });
        control.hidden = false;
        align();
        sync();
        new ResizeObserver(align).observe(stage);
        new IntersectionObserver(([entry]) => {
            inView = entry.isIntersecting;
            sync();
        }).observe(stage);
        document.addEventListener('medicore-language-change', () => {
            drawNames();
            align();
        });
        control.addEventListener('click', () => { paused = !paused; sync(); });
        document.addEventListener('visibilitychange', sync);
        reduced.addEventListener('change', () => { paused = reduced.matches; sync(); });
    }).catch(() => {
        const error = network.querySelector('#network-error');
        error.textContent = 'Hospital data could not be loaded. Reload the page to try again.';
        error.hidden = false;
    });
})();
