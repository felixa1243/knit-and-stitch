// The threadball: shared state for the whole page. Each key is a thread.
// Read with thread('name') (or just name in markup), set with tighten('name', value), reset with loosen('name').
import { threadball, block } from './knit.js';

threadball({
    dateRange: { start: '30th Apr 2025', end: '30th Apr 2025' },
    get dateRangeLabel() { return `${this.dateRange.start} - ${this.dateRange.end}`; },

    modal: null, // name of the open <x-modal>, or null
    selectedPost: null, // set by <x-posts>, shown by the "post" modal

    cart: block([]), // lines lifted up from <x-item-card>: { id, name, price, qty }; <x-cart> renders them
    get cartCount() { return this.cart.reduce((n, line) => n + line.qty, 0); },
    get cartTotal() { return this.cart.reduce((sum, line) => sum + line.qty * line.price, 0); },
    currency: 'USD', // ISO 4217 code used by money()
});
