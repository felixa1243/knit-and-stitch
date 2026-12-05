// The threadball: shared state for the whole page. Each key is a thread.
// Read with thread('name') (or just name in markup), set with tighten('name', value), reset with loosen('name').
import { threadball } from './knit.js';

threadball({
    dateRange: { start: '30th Apr 2025', end: '30th Apr 2025' },
    get dateRangeLabel() { return `${this.dateRange.start} - ${this.dateRange.end}`; },

    modal: null, // name of the open <x-modal>, or null
    selectedPost: null, // set by <x-posts>, shown by the "post" modal
});
