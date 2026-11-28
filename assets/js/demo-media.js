for (const showcase of document.querySelectorAll('[data-demo-media]')) {
    const button = showcase.querySelector('.media-play');
    const notes = document.getElementById(button.getAttribute('aria-controls'));
    const video = showcase.querySelector('video');
    const error = showcase.querySelector('.media-error');
    const updateExpanded = () => {
        if (button.hasAttribute('aria-expanded')) button.setAttribute('aria-expanded', String(notes.open));
    };
    if (video.dataset.source) {
        const label = button.querySelector('span');
        if (label) label.textContent = 'Play walkthrough video';
        button.removeAttribute('aria-expanded');
        const placeholder = showcase.querySelector('.media-placeholder');
        if (placeholder) placeholder.hidden = true;
    }
    button.hidden = false;

    function openNotes() {
        notes.open = true;
        updateExpanded();
        notes.querySelector('summary').focus();
    }
    notes.addEventListener('toggle', updateExpanded);

    button.addEventListener('click', () => {
        if (!video.dataset.source) {
            openNotes();
            return;
        }
        video.hidden = false;
        if (!video.getAttribute('src')) video.src = video.dataset.source;
        if (video.dataset.captions && !video.querySelector('track')) {
            const track = document.createElement('track');
            track.kind = 'captions';
            track.src = video.dataset.captions;
            track.srclang = video.dataset.captionLanguage || 'en';
            track.label = video.dataset.captionLabel || 'English';
            track.default = true;
            video.append(track);
        }
        video.focus();
        video.play().catch(() => {
            error.hidden = false;
            openNotes();
        });
    });
}
