// x-data="cart": renders the "cart" thread that item cards lift into. It keeps no copy of its own;
// remove() and clear() write back to the thread, so the cards update too.
import { knit, thread, tighten, loosen } from '../knit.js';
import { money } from '../format.js';

knit('cart', () => ({
    money,
    remove(id) { tighten('cart', thread('cart').filter((line) => line.id !== id)); },
    clear() { loosen('cart'); },
}));
