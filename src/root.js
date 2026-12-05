// Shared page state, on <body x-data="root">. Every component sits inside it, so any of them can read or set
// these through Alpine's scope (e.g. openModal('agreement') in a section, activeModal in x-modal): set once here, every consumer updates.
export default (Alpine) => Alpine.data('root', () => ({
    dateRange: { start: '30th Apr 2025', end: '30th Apr 2025' },
    get dateRangeLabel() { return `${this.dateRange.start} - ${this.dateRange.end}`; },

    activeModal: null, // name of the open <x-modal>, or null
    openModal(name) { this.activeModal = name; },
    closeModal() { this.activeModal = null; },

    selectedPost: null, // set by <x-posts>, shown by the "post" modal
}));
