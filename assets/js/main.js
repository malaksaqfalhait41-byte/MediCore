const menuToggle = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');
const mobileLayout = window.matchMedia('(max-width: 700px)');

function closeMenu() {
    menuToggle.setAttribute('aria-expanded', 'false');
    navigation.classList.remove('is-open');
}

menuToggle.hidden = false;
navigation.classList.add('is-collapsible');

menuToggle.addEventListener('click', () => {
    const open = navigation.classList.toggle('is-open');
    menuToggle.setAttribute('aria-expanded', String(open));
});

navigation.addEventListener('click', (event) => {
    if (event.target.closest('a') && mobileLayout.matches) {
        menuToggle.focus();
        closeMenu();
    }
});

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
        closeMenu();
        menuToggle.focus();
    }
});

mobileLayout.addEventListener('change', closeMenu);
