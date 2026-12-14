const mediLanguage = (() => {
    const key = 'medicore.language';
    const originals = new WeakMap();
    const attributes = ['aria-label', 'placeholder', 'alt'];
    const monthNames = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    const ageUnits = new Map(['day', 'month', 'year'].map(unit => [
        unit, new Intl.NumberFormat('ar-PS', { style: 'unit', unit, unitDisplay: 'long' }),
    ]));
    let language = 'en';
    try { if (localStorage.getItem(key) === 'ar') language = 'ar'; } catch {}
    const setDirection = () => {
        document.documentElement.lang = language;
        document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    };
    setDirection();

    function arabic(text) {
        if (revisedCopy.has(text)) return revisedCopy.get(text)[1];
        if (arabicCopy.has(text)) return arabicCopy.get(text);
        const age = text.match(/^(\d+) (day|month|year)s?$/);
        if (age) return ageUnits.get(age[2]).format(Number(age[1]));
        for (const [prefix, label] of [
            ['Welcome, ', 'مرحبًا، '], ['Open profile for ', 'افتح ملف '], ['View record for ', 'اعرض سجل '], ['View report for ', 'اعرض تقرير '],
        ]) {
            if (text.startsWith(prefix)) return label + arabic(text.slice(prefix.length));
        }
        if (/^\d+ (fictional records?|visits?|appointments?)$/.test(text)) {
            const [count, kind] = text.split(' ', 2);
            return ({ fictional: 'عدد السجلات', visit: 'عدد الزيارات', visits: 'عدد الزيارات', appointment: 'عدد المواعيد', appointments: 'عدد المواعيد' })[kind] + ': ' + count;
        }
        const date = text.match(/^(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})$/);
        if (date) return date[1] + ' ' + monthNames['Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ').indexOf(date[2])] + ' ' + date[3];
        for (const separator of [' · ', ' → ']) {
            if (text.includes(separator)) return text.split(separator).map(arabic).join(separator);
        }
        const localTime = text.match(/^(\d\d:\d\d) \(Palestine local time\)$/);
        if (localTime) return localTime[1] + ' (التوقيت المحلي لفلسطين)';
        return text;
    }

    function translated(text) {
        if (language === 'ar') return arabic(text);
        const copy = revisedCopy.get(text);
        if (copy) return copy[0];
        return text.replace(/^(\d+) fictional (records?)$/, '$1 $2')
            .replace(' · Palestine (demo locality)', ' · Palestine')
            .replace(/^Demo family contact · /, 'Sample family contact · ')
            .replace(/^Demo login successful as (Doctor|Patient|Admin)\./, 'Signed in as $1.');
    }

    function update(owner, property, value, write) {
        const state = originals.get(owner) || {};
        const original = state[property]?.rendered === value ? state[property].source : value;
        const rendered = original.replace(/^(\s*)([\s\S]*?)(\s*)$/, (_, before, phrase, after) => before + translated(phrase) + after);
        state[property] = { source: original, rendered };
        originals.set(owner, state);
        if (value !== rendered) write(rendered);
    }

    const observer = new MutationObserver(render);
    function render() {
        observer.disconnect();
        for (const option of document.querySelectorAll('option:not([value])')) option.value = option.textContent;
        const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT, {
            acceptNode(node) {
                return node.parentElement?.closest('script, style, [data-language-switch], [data-record-entry]')
                    ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
            },
        });
        while (walker.nextNode()) {
            const node = walker.currentNode;
            if (node.data.trim()) update(node, 'text', node.data, (value) => { node.data = value; });
        }
        for (const node of document.querySelectorAll('[aria-label], [placeholder], [alt]')) {
            for (const attribute of attributes) {
                const value = node.getAttribute(attribute);
                if (value) update(node, attribute, value, (text) => node.setAttribute(attribute, text));
            }
        }
        observer.observe(document.documentElement, {
            subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: attributes,
        });
    }

    document.addEventListener('DOMContentLoaded', () => {
        for (const button of document.querySelectorAll('[data-language-switch]')) {
            const showTarget = () => {
                if (button.hasAttribute('data-language-pair')) {
                    button.setAttribute('aria-label', language === 'ar' ? 'التبديل إلى الإنجليزية' : 'Switch to Arabic');
                    return;
                }
                button.textContent = language === 'ar' ? 'English' : 'العربية';
                button.lang = language === 'ar' ? 'en' : 'ar';
            };
            button.hidden = false;
            button.addEventListener('click', () => {
                language = language === 'ar' ? 'en' : 'ar';
                try { localStorage.setItem(key, language); } catch {}
                setDirection();
                showTarget();
                render();
                document.dispatchEvent(new Event('medicore-language-change'));
            });
            showTarget();
        }
        render();
    });

    // Both spellings are searchable regardless of the current display language.
    return { searchText: (text) => text + ' ' + arabic(text) };
})();
