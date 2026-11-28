(() => {
    const hero = document.querySelector('.living-hero');
    const canvas = hero.querySelector('.hero-field');
    const context = canvas.getContext('2d');
    const palette = getComputedStyle(hero);
    const lineColor = palette.getPropertyValue('--home-blue').trim();
    const particleColor = palette.getPropertyValue('--home-cyan').trim();
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = matchMedia('(pointer: fine)');

    // Branches lead from the edge of the hero toward the shared record panel.
    const stations = [
        [.02, .20], [.17, .11], [.31, .18], [.43, .07], [.57, .16],
        [.74, .09], [.91, .16], [.98, .36], [.91, .56], [.96, .79],
        [.81, .94], [.65, .86], [.52, .96], [.41, .81], [.26, .9],
        [.12, .80], [.03, .65], [.48, .42], [.62, .52], [.72, .63],
    ];
    const links = [
        [0, 1], [1, 2], [2, 3], [2, 17], [3, 4], [4, 5], [4, 17],
        [5, 6], [6, 7], [7, 8], [8, 9], [8, 19], [9, 10], [10, 11],
        [11, 12], [11, 19], [12, 13], [13, 14], [13, 17], [14, 15],
        [15, 16], [17, 18], [18, 19], [18, 4],
    ];

    let width = 0;
    let height = 0;
    let frame = null;
    let previousTime = null;
    let elapsed = 0;
    let visible = true;
    let x = 0;
    let y = 0;
    let targetX = 0;
    let targetY = 0;
    let lastFieldDraw = -Infinity;

    function drawField(seconds) {
        if (!context || !width || !height) return;

        const compact = width < 701;
        context.clearRect(0, 0, width, height);
        const points = stations.map(([left, top], index) => [
            Math.max(2, Math.min(width - 2, left * width + Math.sin(seconds * .29 + index) * 4 + x * (4 + index % 5))),
            top * height + Math.cos(seconds * .24 + index) * 5 + y * (4 + index % 4),
        ]);
        context.beginPath();
        context.strokeStyle = lineColor;
        context.globalAlpha = compact ? .12 : .18;
        for (const [from, to] of links) {
            context.moveTo(...points[from]);
            context.lineTo(...points[to]);
        }
        context.stroke();

        for (const [index, [left, top]] of points.entries()) {
            if (compact && index % 2) continue;
            const brightness = .34 + .25 * (1 + Math.sin(seconds * .7 + index)) / 2;
            context.beginPath();
            context.fillStyle = particleColor;
            context.globalAlpha = brightness * .18;
            context.arc(left, top, 4, 0, 2 * Math.PI);
            context.fill();
            context.beginPath();
            context.globalAlpha = brightness;
            context.arc(left, top, index % 4 === 0 ? 1.7 : 1.05, 0, 2 * Math.PI);
            context.fill();
        }
        context.globalAlpha = 1;
    }

    function draw(seconds) {
        if (seconds - lastFieldDraw >= 1 / 30) {
            drawField(seconds);
            lastFieldDraw = seconds;
        }
        hero.style.setProperty('--light-x', `${x * 15 + Math.sin(seconds * .15) * 17}px`);
        hero.style.setProperty('--light-y', `${y * 11 + Math.cos(seconds * .12) * 11}px`);
    }

    function animate(now) {
        if (previousTime !== null) elapsed += Math.min(now - previousTime, 50) / 1000;
        previousTime = now;
        x += (targetX - x) * .055;
        y += (targetY - y) * .055;
        draw(elapsed);
        frame = requestAnimationFrame(animate);
    }

    function syncMotion() {
        const play = visible && !document.hidden && !reducedMotion.matches;
        if (play && frame === null) {
            previousTime = null;
            frame = requestAnimationFrame(animate);
        } else if (!play && frame !== null) {
            cancelAnimationFrame(frame);
            frame = null;
        }
        document.body.classList.toggle('page-hidden', document.hidden);
        if (reducedMotion.matches) {
            x = y = targetX = targetY = 0;
            hero.style.cssText = '';
            drawField(0);
        }
    }

    function resizeField() {
        ({ width, height } = hero.getBoundingClientRect());
        if (!context) return;
        const scale = Math.min(devicePixelRatio || 1, width < 701 ? 1 : 1.5);
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        context.setTransform(scale, 0, 0, scale, 0, 0);
        drawField(reducedMotion.matches ? 0 : elapsed);
    }

    hero.addEventListener('pointermove', (event) => {
        if (!finePointer.matches || event.pointerType !== 'mouse' || reducedMotion.matches) return;
        const bounds = hero.getBoundingClientRect();
        targetX = (event.clientX - bounds.left) / bounds.width * 2 - 1;
        targetY = (event.clientY - bounds.top) / bounds.height * 2 - 1;
    });
    hero.addEventListener('pointerleave', () => { targetX = targetY = 0; });
    document.addEventListener('visibilitychange', syncMotion);
    reducedMotion.addEventListener('change', syncMotion);
    new ResizeObserver(resizeField).observe(hero);
    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        syncMotion();
    }).observe(hero);

    const sectionObserver = new IntersectionObserver((entries) => {
        for (const { target, isIntersecting } of entries) {
            if (!isIntersecting || reducedMotion.matches || document.hidden) continue;
            target.classList.add('section-entering');
            target.addEventListener('animationend', () => target.classList.remove('section-entering'), { once: true });
            sectionObserver.unobserve(target);
        }
    }, { threshold: .12 });
    document.querySelectorAll('main [data-reveal]').forEach((section) => sectionObserver.observe(section));

    resizeField();
    syncMotion();
})();
