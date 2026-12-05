// The threadball: shared state for the whole page. Each key is a thread.
// Read with thread('name') (or just name in markup), set with tighten('name', value), reset with loosen('name').
import { threadball, block } from 'knit-and-stitches';
import type { CartLine, Post } from './types.ts';

const threads = {
    dateRange: { start: '30th Apr 2025', end: '30th Apr 2025' },
    get dateRangeLabel(): string { return `${this.dateRange.start} - ${this.dateRange.end}`; },

    modal: null as string | null, // name of the open <x-modal>, or null
    selectedPost: null as Post | null, // set by <x-posts>, shown by the "post" modal

    cart: block<CartLine[]>([]), // lines lifted up from <x-item-card>; <x-cart> renders them; saved across reloads
    get cartCount(): number { return this.cart.reduce((n, line) => n + line.qty, 0); },
    get cartTotal(): number { return this.cart.reduce((sum, line) => sum + line.qty * line.price, 0); },
    currency: 'USD', // ISO 4217 code used by money()
};

// Registers these threads with the library, so thread('cart') is a CartLine[], tighten('nope', …)
// does not compile, and getters (cartTotal…) cannot be tightened.
type ExampleThreads = typeof threads;
declare module 'knit-and-stitches' {
    interface Threads extends ExampleThreads {}
}

threadball(threads);
