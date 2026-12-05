// x-data="cart": actions for <x-cart> (markup and attributes: cart.html).
//
// The cart keeps no state of its own. The lines live in the "cart" thread (src/threadball.js),
// filled by <x-item-card>'s add(). Both actions here write back to that thread, so the change
// shows everywhere at once: this list, the total, and every card's "N in cart" line. The thread
// is blocked, so removals and clears are saved to localStorage too.
//
// Adding a checkout: read thread('cart') for the lines and thread('cartTotal') for the sum.
// Prices come from the page, so the backend must re-price the lines and not trust that total.
import { knit, thread, tighten, loosen } from '../knit.js';
import { money } from '../format.js';

knit('cart', () => ({
    money, // formatter used by the markup: money(12.5) -> "$12.50"

    // Drop one line (all of its quantity): a new list without it, set with tighten().
    remove(id) { tighten('cart', thread('cart').filter((line) => line.id !== id)); },

    // Back to the starting value from src/threadball.js (an empty list). Also clears the saved cart.
    clear() { loosen('cart'); },
}));
