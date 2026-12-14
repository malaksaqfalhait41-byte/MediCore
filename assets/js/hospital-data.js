const hospitalData = (() => {
    const source = new URL('../../api/hospitals/list.php', document.currentScript.src);
    let pending;

    function load() {
        pending ??= fetch(source).then(response => {
            if (!response.ok) throw new Error('Hospital data unavailable');
            return response.json();
        });
        return pending;
    }

    function localized(record, field) {
        return record[field + (document.documentElement.lang === 'ar' ? '_ar' : '_en')];
    }

    function options(records, field) {
        return [...new Map(records.map(record => [record[field + '_en'], localized(record, field)]))]
            .sort((a, b) => a[1].localeCompare(b[1], document.documentElement.lang));
    }

    function filterOptions(select, first, entries) {
        const value = select.value;
        select.replaceChildren(new Option(first, ''), ...entries.map(([key, label]) => new Option(label, key)));
        if (entries.some(([key]) => key === value)) select.value = value;
    }

    return { load, localized, options, filterOptions };
})();
