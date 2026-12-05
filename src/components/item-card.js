// x-data="itemCard": one item with a local quantity. add() lifts it up into the "cart" thread,
// so <x-cart> (and every other card) sees it; inCart reads the same thread back.
import { knit, thread, tighten } from '../knit.js';
import { money } from '../format.js';

knit('itemCard', () => ({
    money,
    id: '',
    name: '',
    price: 0,
    qty: 1, // local: only this card cares until it is added

    init() {
        const { sku: id, name, price } = this.$el.dataset;
        Object.assign(this, { id, name, price: Number(price) });
        if (!id || !name || !(this.price >= 0)) throw new Error(`x-item-card needs sku, name and a number price (got sku="${id}", price="${price}")`);
    },
    get inCart() { return thread('cart').find((line) => line.id === this.id)?.qty ?? 0; },
    less() { this.qty = Math.max(1, this.qty - 1); },
    more() { this.qty++; },
    add() {
        const cart = thread('cart');
        const added = cart.some((line) => line.id === this.id)
            ? cart.map((line) => (line.id === this.id ? { ...line, qty: line.qty + this.qty } : line))
            : [...cart, { id: this.id, name: this.name, price: this.price, qty: this.qty }];
        tighten('cart', added);
        this.qty = 1;
    },
}));
