export function init(root, Alpine) {
    // form's own state; shared values (date range, which modal is open) live in root.js
    Alpine.data('form', () => ({ showFormTitle: true, showGuide: false }));
}
