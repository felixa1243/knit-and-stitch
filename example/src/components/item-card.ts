// x-data="itemCard": state for one <x-item-card> (markup and attributes: item-card.html).
//
// Lifting state up, step by step:
//   1. qty is local. Pressing − or + changes only this card; nothing else re-renders.
//   2. add() "lifts" qty into the shared "cart" thread with tighten('cart', newList).
//   3. Everything reading the thread updates: <x-cart> (lines, total), the threadball getters
//      (cartCount, cartTotal) and every card's "N in cart" (inCart).
//   4. The cart is blocked in threadball.ts, so the new list is also saved to localStorage.
// The card never talks to <x-cart> directly; the thread is the only link between them.
//
// A cart line is { id, name, price, qty }. id is the card's sku. name and price are copied
// into the line when it is added, so a saved cart keeps the price it was added at.
import { knit, thread, tighten, money } from 'knit-and-stitches';
import type { CartLine } from '../types.ts';

knit('itemCard', () => ({
    money, // formatter used by the markup: money(price) -> "$12.50"
    id: '', // the sku, from data-sku
    name: '',
    price: 0,
    qty: 1, // local: only this card cares until it is added

    // Reads the values the build wrote into data-* attributes. A typo in the section
    // (missing sku, price="abc") fails here with a message instead of adding broken lines.
    init() {
        const { sku: id = '', name = '', price } = this.$el.dataset;
        Object.assign(this, { id, name, price: Number(price) });
        if (!id || !name || !(this.price >= 0)) throw new Error(`x-item-card needs sku, name and a number price (got sku="${id}", price="${price}")`);
    },

    // How many of this item are already in the cart (0 if none). A getter, so it re-runs
    // whenever the cart thread changes, from any component.
    get inCart(): number { return thread('cart').find((line) => line.id === this.id)?.qty ?? 0; },

    less() { this.qty = Math.max(1, this.qty - 1); }, // 0 would add nothing: stop at 1
    more() { this.qty++; },

    // Lift the local quantity into the cart. Same sku already there: add to its qty.
    // Otherwise: append a new line. The new list is built here and handed to tighten(),
    // so every change to the cart goes through one name-checked call that is easy to
    // search for (changing thread('cart') in place would also update readers, but hides
    // where the cart changes).
    add() {
        const cart = thread('cart');
        const added: CartLine[] = cart.some((line) => line.id === this.id)
            ? cart.map((line) => (line.id === this.id ? { ...line, qty: line.qty + this.qty } : line))
            : [...cart, { id: this.id, name: this.name, price: this.price, qty: this.qty }];
        tighten('cart', added);
        this.qty = 1; // ready for the next add
    },
}));
