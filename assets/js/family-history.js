// Fictional, record-scoped family history. Relative IDs identify people, not access grants.
const familyHistory = (() => {
    const ahmad = 'MC-DEMO-014';
    const layan = 'MC-DEMO-061';
    const adam = 'MC-DEMO-062';
    const roles = [
        ['Father', 'Paternal'], ['Mother', 'Maternal'],
        ['Paternal grandfather', 'Paternal'], ['Paternal grandmother', 'Paternal'],
        ['Maternal grandfather', 'Maternal'], ['Maternal grandmother', 'Maternal'],
    ];
    const parentsAndGrandparents = [ahmad, 'khalil-mother', 'khalil-grandfather', 'khalil-grandmother', 'saleh-grandfather', 'saleh-grandmother'];
    const kin = new Map([
        [ahmad, { ancestors: [...parentsAndGrandparents.slice(2, 4)], others: [[layan, 'Daughter'], [adam, 'Son'], ['khalil-sister', 'Sister']] }],
        [layan, { ancestors: parentsAndGrandparents, others: [[adam, 'Brother'], ['khalil-sister', 'Paternal aunt', 'Paternal']] }],
        [adam, { ancestors: parentsAndGrandparents, others: [[layan, 'Sister'], ['khalil-sister', 'Paternal aunt', 'Paternal']] }],
    ]);
    const conditions = [
        'Type 2 diabetes', 'Coronary artery disease', 'Hypertension', 'Beta thalassemia',
        'Sickle cell disease', 'Colorectal cancer', 'Breast cancer', 'Familial hypercholesterolemia',
    ];
    const seed = {
        [ahmad]: [
            { id: 'a1', relative: 'khalil-grandfather', condition: conditions[0], age: 54, verified: true, hereditary: false },
            { id: 'a2', relative: 'khalil-grandmother', condition: conditions[2], age: null, verified: true, hereditary: false },
            { id: 'a3', relative: 'khalil-sister', condition: conditions[3], age: null, verified: false, hereditary: false },
        ],
        [layan]: [{ id: 'l1', relative: 'khalil-grandfather', condition: conditions[0], age: 54, verified: true, hereditary: false }],
        [adam]: [{ id: 'd1', relative: 'khalil-grandmother', condition: conditions[2], age: null, verified: true, hereditary: false }],
        'MC-DEMO-063': [],
    };

    function relatives(id) {
        const family = kin.get(id);
        return [
            ...roles.map(([role, branch], i) => ({
                id: family?.ancestors[i] || 'slot-' + i, known: Boolean(family?.ancestors[i]), role, branch,
            })),
            ...(family?.others || []).map(([id, role, branch = 'Immediate family']) => ({ id, role, branch, known: true })),
        ];
    }

    function render(root, patient, canEdit) {
        const lookup = relatives(patient.id);
        let recorded;
        try {
            recorded = medicalStore.familyEntries(patient.healthId, seed[patient.healthId]);
        } catch {
            root.replaceChildren(node('p', 'Family history is unavailable in this browser.'));
            return;
        }
        const entries = recorded || [];
        const visible = canEdit ? entries : entries.filter(entry => entry.verified);
        const verified = visible.filter(entry => entry.verified);
        const editor = canEdit ? makeEditor() : null;

        function card(relative) {
            const section = node('details', null, 'family-relative');
            section.append(node('summary', relative.role), node('small', relative.branch));
            const related = visible.filter(entry => entry.relative === relative.id);
            if (!related.length) {
                section.append(node('p', relative.known ? 'No relevant conditions recorded.' : 'Relative information unavailable.'));
            }
            for (const entry of related) {
                const box = node('div', null, 'family-entry');
                box.append(node('strong', entry.condition));
                const facts = node('dl');
                for (const [label, value] of [
                    ['Age at diagnosis', entry.age === null ? 'Unknown' : String(entry.age)],
                    ['Hereditary relevance', entry.hereditary ? 'Clinically documented' : 'Not established'],
                    ['Verification status', entry.verified ? 'Clinically verified' : 'Reported, not verified'],
                ]) facts.append(node('dt', label), node('dd', value));
                box.append(facts);
                if (editor) {
                    const edit = node('button', 'Edit family entry', 'button button-outline');
                    edit.type = 'button';
                    edit.addEventListener('click', () => editor.edit(entry));
                    box.append(edit);
                }
                section.append(box);
            }
            return section;
        }

        const tree = node('div', null, 'family-tree');
        const branches = node('div', null, 'family-branches');
        for (const [branch, indices] of [['Paternal', [2, 3, 0]], ['Maternal', [4, 5, 1]]]) {
            const group = node('div', null, 'family-branch');
            group.append(node('h4', branch));
            const grandparents = node('div', null, 'family-grandparents');
            grandparents.append(...indices.slice(0, 2).map(i => card(lookup[i])));
            group.append(grandparents, card(lookup[indices[2]]));
            branches.append(group);
        }
        const self = node('div', null, 'family-self');
        self.append(node('strong', 'Citizen'), node('span', patient.name));
        tree.append(branches, self);

        const others = node('details', null, 'family-other');
        others.append(node('summary', 'Siblings and other relatives'));
        if (lookup.length > roles.length) others.append(...lookup.slice(roles.length).map(card));
        else others.append(node('p', 'Relative information unavailable.'));

        const assessment = node('div', null, 'family-assessment');
        const personal = node('section');
        personal.append(node('h4', 'Personal diagnoses on record'));
        const diagnoses = [...new Set([
            ...patient.conditions,
            ...patient.diagnoses.map(entry => entry.diagnosis),
        ].filter(Boolean))];
        if (diagnoses.length) personal.append(list(diagnoses, true));
        else personal.append(node('p', 'No personal diagnoses recorded.'));
        const risks = node('section');
        risks.append(node('h4', 'Familial and Hereditary Risk Factors'),
            node('p', 'Verified family history can guide a clinical discussion. It does not establish a personal diagnosis or estimate disease probability.'));
        if (verified.length) risks.append(list([...new Set(verified.map(entry => entry.condition))]));
        else risks.append(node('p', 'No verified family risk factors recorded.'));
        assessment.append(personal, risks);

        root.replaceChildren(node('h3', 'Family Medical History'),
            node('p', 'Sample data. Expand a relative to review relevant history. Family links do not open another person’s health record.', 'muted'),
            node('h4', 'Medical Family Tree'));
        if (recorded === undefined || !visible.length) {
            root.append(node('p', recorded === undefined ? 'Family history has not been collected.' : 'No relevant family conditions recorded for this view.', 'muted'));
        }
        root.append(tree, others, assessment);
        if (editor) root.append(editor.panel);

        function makeEditor() {
            const panel = node('details', null, 'family-editor');
            panel.append(node('summary', 'Add or update family history'));
            const form = node('form');
            const relative = selectField(lookup.map(item => [item.id, item.role]));
            const condition = selectField(conditions.map(value => [value, value]));
            const age = node('input');
            Object.assign(age, { type: 'number', min: '0', max: '125', step: '1', dir: 'ltr' });
            const verification = selectField([['reported', 'Reported, not verified'], ['verified', 'Clinically verified']]);
            const hereditary = selectField([['unknown', 'Not established'], ['established', 'Clinically documented']]);
            const status = node('p');
            status.setAttribute('role', 'status');
            const save = node('button', 'Save family entry', 'button button-primary');
            const reset = node('button', 'Start new entry', 'button button-outline');
            reset.type = 'reset';
            let editing;
            form.append(field('Relationship', relative), field('Medical condition', condition), field('Age at diagnosis', age),
                field('Verification status', verification), field('Hereditary relevance', hereditary), save, reset, status);
            panel.append(form);
            form.addEventListener('reset', () => {
                editing = null;
                status.textContent = '';
            });
            form.addEventListener('submit', event => {
                event.preventDefault();
                if (!canEdit() || !root.isConnected) return;
                const years = age.value === '' ? null : Number(age.value);
                if (!lookup.some(item => item.id === relative.value) || !conditions.includes(condition.value) ||
                    (years !== null && (!Number.isInteger(years) || years < 0 || years > 125))) {
                    status.textContent = 'Choose a relative and condition and enter a valid age, if known.';
                    return;
                }
                const entry = {
                    id: editing?.id || crypto.randomUUID(), relative: relative.value, condition: condition.value, age: years,
                    verified: verification.value === 'verified', hereditary: hereditary.value === 'established',
                };
                try {
                    const latest = medicalStore.familyEntries(patient.healthId, seed[patient.healthId]) || [];
                    if (latest.some(item => item.id !== entry.id && item.relative === entry.relative && item.condition === entry.condition)) {
                        status.textContent = 'This relative and condition are already recorded. Edit the existing entry.';
                        return;
                    }
                    medicalStore.add(patient.healthId, 'family', entry);
                } catch {
                    status.textContent = 'Family history could not be saved in this browser.';
                    return;
                }
                render(root, patient, canEdit);
                const saved = node('p', 'Family history saved.');
                saved.setAttribute('role', 'status');
                saved.tabIndex = -1;
                root.append(saved);
                saved.focus();
            });
            return { panel, edit(entry) {
                editing = entry;
                panel.open = true;
                relative.value = entry.relative;
                condition.value = entry.condition;
                age.value = entry.age ?? '';
                verification.value = entry.verified ? 'verified' : 'reported';
                hereditary.value = entry.hereditary ? 'established' : 'unknown';
                status.textContent = 'Editing a family history entry.';
                relative.focus();
            } };
        }
    }

    function node(tag, text, className) {
        const element = document.createElement(tag);
        if (text != null) element.textContent = text;
        if (className) element.className = className;
        return element;
    }

    function list(values, clinicalText = false) {
        const ul = node('ul');
        for (const value of values) {
            const li = node('li', value);
            if (clinicalText) {
                li.dir = 'auto';
                li.dataset.recordEntry = '';
            }
            ul.append(li);
        }
        return ul;
    }

    function field(label, input) {
        const wrapper = node('label');
        wrapper.append(node('span', label), input);
        return wrapper;
    }

    function selectField(options) {
        const select = node('select');
        select.append(...options.map(([value, label]) => new Option(label, value)));
        return select;
    }

    return { render };
})();
