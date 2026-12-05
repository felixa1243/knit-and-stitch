// Knit and Stitches runtime: a small vocabulary over Alpine (state) and htmx (requests).
//
//   threadball({ ... })       shared state for the whole page; each key is a thread
//   thread(name)              read a thread
//   tighten(name, value)      set a thread; every component reading it updates
//   loosen(name)              put a thread back to its starting value
//   block(value)              in threadball(): keep this thread across reloads (localStorage, via @alpinejs/persist)
//   knit(name, () => ({}))    a component's own state, used in markup as x-data="name"
//   stitch({ get, params })   mixin for a knit: loads JSON through htmx, gives status, data, error and pull()
//
// thread, tighten and loosen work in markup too (@click="tighten('modal', 'agreement')"),
// because the threadball sits on <body x-data="threadball"> and every component inherits its scope.
import Alpine from 'alpinejs';
import htmx from 'htmx.org';
import persist from '@alpinejs/persist';

Alpine.plugin(persist); // registered here, not in main.js: threadball() runs on import, before main.js's own code

let ball = null; // the reactive threadball, set once by threadball()
const start = {}; // a deep copy of every settable thread's starting value, for loosen()
const BLOCKED = Symbol('block'); // marks a value wrapped by block(); a Symbol so no real data can look like it

/**
 * Keep a thread's value across page reloads. Use it only inside threadball():
 *
 *   threadball({ cart: block([]) });
 *
 * Blocking is what knitters do to set a finished piece so it keeps its shape.
 * block() only marks the starting value; threadball() unwraps it, then saves the thread to
 * localStorage under "threadball:<name>" on every change and reads it back on the next visit.
 * The value is stored as JSON, so block plain data only (arrays, objects, strings, numbers,
 * booleans, null): Dates come back as strings, and functions or Maps are lost.
 *
 * @template T
 * @param {T} value the starting value, used on a visitor's first visit and by loosen()
 * @returns {{ value: T }} a marker that threadball() unwraps; do not read it yourself
 */
export const block = (value) => ({ [BLOCKED]: true, value });

/**
 * Declare the page's shared state, once, in src/threadball.js. Each key is a thread:
 *
 *   threadball({
 *     modal: null,                                       // settable thread
 *     cart: block([]),                                   // settable, and saved across reloads
 *     get cartCount() { return this.cart.length; },      // getter: read-only, recomputed when cart changes
 *   });
 *
 * What it does, in order:
 *   1. Unwraps block() values and remembers which threads to save.
 *   2. Copies every settable thread's starting value (structuredClone), so loosen() can restore it
 *      even after the live value was changed in place. Getters and functions are not settable.
 *   3. Makes the object reactive (Alpine.reactive): reading a thread inside a component or getter
 *      subscribes to it, and changing it re-renders exactly those readers.
 *   4. Restores and starts saving each blocked thread (Alpine.persist). A saved value that is not
 *      valid JSON is removed and the thread starts from its starting value instead.
 *   5. Adds thread, tighten and loosen to the object and registers it as Alpine.data('threadball'),
 *      which index.html mounts on <body>. Every component is inside <body>, so markup can use
 *      thread names and these three functions directly.
 *
 * @param {object} threads every shared value the page needs, by name
 * @throws {Error} when called a second time (two threadballs would split the shared state)
 */
export function threadball(threads) {
    if (ball) throw new Error('threadball() was called twice: keep all shared threads in src/threadball.js');
    const blocked = [];
    for (const [name, d] of Object.entries(Object.getOwnPropertyDescriptors(threads))) {
        if (d.value?.[BLOCKED]) { threads[name] = d.value.value; blocked.push(name); }
        if ('value' in d && typeof threads[name] !== 'function') start[name] = structuredClone(threads[name]);
    }
    ball = Alpine.reactive(threads);
    for (const name of blocked) {
        const key = `threadball:${name}`;
        const keep = () => Alpine.persist(key, { get: () => ball[name], set: (v) => { ball[name] = v; } });
        // unreadable saved value (edited by hand, old format): drop it and start fresh instead of breaking the page
        try { keep(); } catch { localStorage.removeItem(key); keep(); }
    }
    Object.assign(ball, { thread, tighten, loosen }); // reachable from markup through Alpine's scope
    Alpine.data('threadball', () => ball);
}

// Guard for thread/tighten/loosen: a typo in a name throws with the fix, instead of quietly
// reading undefined or creating a stray value nothing else reads.
const known = (name, settable) => {
    if (!ball) throw new Error('No threadball yet: call threadball() in src/threadball.js');
    if (settable ? !(name in start) : !(name in ball)) {
        throw new Error(`Unknown ${settable ? 'settable ' : ''}thread "${name}": add it to threadball() in src/threadball.js`);
    }
};
/**
 * Read a thread. Getters work too (thread('cartTotal')).
 *
 *   const lines = thread('cart');
 *
 * Called inside a component's getter, method or markup, it subscribes that spot to the thread,
 * so it re-renders when the thread changes. In markup the bare name does the same: x-text="cartTotal".
 *
 * It returns the live value, not a copy: changing an object or array you got here changes the
 * thread (and everyone reading it). Prefer building a new value and passing it to tighten(),
 * so every change goes through one name-checked call that is easy to search for.
 *
 * @param {string} name a key declared in threadball()
 * @returns {*} the thread's current value
 * @throws {Error} when the name is not declared in threadball(), or no threadball exists yet
 */
export function thread(name) { known(name, false); return ball[name]; }

/**
 * Set a thread. Every component reading it updates, and a blocked thread is saved.
 *
 *   tighten('modal', 'details');                      // open the "details" modal
 *   tighten('cart', [...thread('cart'), line]);       // add a line to the cart
 *
 * Tightening is how one component "broadcasts" to others: it does not need to know who reads
 * the thread. Works in markup too: @click="tighten('modal', 'details')".
 *
 * @param {string} name a settable key declared in threadball() (not a getter or function)
 * @param {*} value the new value; stored as given, not copied
 * @throws {Error} when the name is undeclared, a getter or a function
 */
export function tighten(name, value) { known(name, true); ball[name] = value; }

/**
 * Put a thread back to the starting value declared in threadball(). A blocked thread saves
 * the reset too, so loosen('cart') also empties the saved cart.
 *
 *   loosen('modal');   // close whichever modal is open (modal starts as null)
 *
 * Each call gives a fresh deep copy of the starting value, so changing the result in place can
 * never alter what the next loosen() restores.
 *
 * @param {string} name a settable key declared in threadball()
 * @throws {Error} when the name is undeclared, a getter or a function
 */
export function loosen(name) { known(name, true); ball[name] = structuredClone(start[name]); }

/**
 * Give a component its own state, used in markup as x-data="<name>". A thin name for
 * Alpine.data, so components read the same as the rest of the vocabulary.
 *
 *   knit('counter', () => ({ count: 0, add() { this.count++; } }));
 *   // <div x-data="counter"><button @click="add()" x-text="count"></button></div>
 *
 * The factory runs once per element, so two counters on a page have separate counts. Values
 * the markup passes in come through data-* attributes, read in init() (see item-card.js).
 * Optional hooks: init() runs when the element starts, destroy() when it is removed.
 * Put the call in src/components/<name>.js (loaded automatically) or src/sections/<name>.js.
 * State two or more components need belongs in a thread instead.
 *
 * @param {string} name the x-data name; unique across the page
 * @param {(...args: any[]) => object} state returns a fresh state object; receives the
 *   arguments of x-data="name(arg)" (see modal.js)
 */
export const knit = (name, state) => Alpine.data(name, state);

/**
 * Load JSON into a knit through htmx. Spread it into the state object:
 *
 *   knit('items', () => ({
 *     ...stitch({ get: 'https://api.example.com/items', params() { return { page: this.page }; } }),
 *     page: 1,
 *   }));
 *
 * It adds:
 *   status   'idle' -> 'loading' -> 'success' or 'error'
 *   data     the parsed JSON after a success (kept while the next request loads)
 *   error    a readable message after a failure: "Request failed (404)", "Network error",
 *            "Request timed out", "Unexpected response" (not JSON) or "Host not allowed: …"
 *   pull()   load again, e.g. after changing what params() returns
 *   init()   calls pull(), so it loads on start. If the knit defines its own init(), that one
 *            wins (it comes later in the object): call this.pull() in it yourself.
 *   destroy() cancels a request still running when the element is removed.
 *
 * The request is a GET with params() as the query string; params() runs on every pull()
 * with `this` as the knit. The host must be listed in htmxHosts in src/main.js.
 *
 * @param {{ get: string, params?: () => object }} options
 * @returns {object} state and methods to spread into a knit
 */
export function stitch({ get, params = () => ({}) }) {
    return {
        status: 'idle', // idle | loading | success | error
        data: null,
        error: '',
        init() { this.pull(); },
        pull() {
            const el = this.$el;
            if (!el._stitched) { // htmx lifecycle events -> state, wired once per element
                el._stitched = true;
                const on = (ev, fn) => el.addEventListener(ev, (e) => e.target === el && fn(e.detail));
                on('htmx:beforeRequest', () => { this.status = 'loading'; this.error = ''; });
                on('htmx:afterRequest', (d) => {
                    if (!d.successful) return this.fray(d.xhr?.status ? `Request failed (${d.xhr.status})` : 'Network error');
                    try { this.data = JSON.parse(d.xhr.responseText); this.status = 'success'; }
                    catch { this.fray('Unexpected response'); }
                });
                on('htmx:timeout', () => this.fray('Request timed out'));
                on('htmx:invalidPath', () => this.fray(`Host not allowed: add ${new URL(get, location.href).host} to htmxHosts in src/main.js`));
            }
            // response is JSON, so nothing is swapped into the page
            // failures already land in status/error, so the returned promise needs no handler
            return htmx.ajax('GET', get, { source: el, values: params.call(this), swap: 'none' }).catch(() => {});
        },
        fray(message) { this.status = 'error'; this.error = message; }, // a frayed thread: the request failed
        destroy() { htmx.trigger(this.$el, 'htmx:abort'); }, // removed mid-request: drop it
    };
}
