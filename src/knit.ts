// Knit and Stitches runtime: a small vocabulary over Alpine (state) and htmx (requests).
//
//   use({ Alpine, htmx })     hand over the page's own Alpine (and htmx, for stitch); call first
//   threadball({ ... })       shared state for the whole page; each key is a thread
//   thread(name)              read a thread
//   tighten(name, value)      set a thread; every component reading it updates
//   loosen(name)              put a thread back to its starting value
//   block(value)              in threadball(): keep this thread across reloads (localStorage, via the @alpinejs/persist plugin)
//   knit(name, () => ({}))    a component's own state, used in markup as x-data="name"
//   stitch({ get, params })   mixin for a knit: loads JSON through htmx, gives status, data, error and pull()
//   allowHosts(...hosts)      let stitch() reach these hosts besides the page's own
//
// thread, tighten and loosen work in markup too (@click="tighten('modal', 'agreement')"),
// because the threadball sits on <body x-data="threadball"> and every component inherits its scope.
// The types they use are in types.ts.
import type { Alpine as AlpineType } from 'alpinejs';
import type { KnitFactory, SettableThreadName, Stitch, StitchOptions, ThreadName, ThreadValue } from './types.js';

declare global {
    interface Window { Alpine: AlpineType }
}

/** The part of htmx this library calls. The real htmx fits; so can any stand-in with these four members. */
export interface HtmxLike {
    config: { selfRequestsOnly: boolean };
    ajax(verb: string, path: string, context: { source: Element; values: object; swap: string }): Promise<void>;
    process(el: Element): void;
    trigger(el: Element, event: string): void;
}

/** What the page hands to use(): its own Alpine, htmx if it calls stitch(), and the @alpinejs/persist plugin if a thread uses block(). */
export interface Engine { Alpine: AlpineType; htmx?: HtmxLike; persist?: Parameters<AlpineType['plugin']>[0] }

type Persist = (key: string, ref: { get: () => unknown; set: (v: unknown) => void }) => unknown;
let A: AlpineType | undefined; // set once by use()
let H: HtmxLike | undefined;
// threadball() and knit() may run before use() (module order is not always the order written): they wait here
const waiting: (() => void)[] = [];
const withAlpine = (fn: (Alpine: AlpineType) => void) => (A ? fn(A) : void waiting.push(() => fn(A!)));
const http = (): HtmxLike => H ?? fail('stitch() needs htmx: call use({ Alpine, htmx })');
function fail(message: string): never { throw new Error(message); }

// htmx only talks to these hosts. htmx 2 allows same-origin requests only; this keeps an
// allowlist instead, so stitch() can reach the APIs you name with allowHosts() and nothing else.
const hosts = new Set([location.host]);

/**
 * Hand the library the Alpine (and htmx) your page runs on. Call it once, before Alpine.start();
 * the library imports neither, so you choose the copy and the version (npm, a CDN, or a stand-in
 * with the same shape):
 *
 *   import Alpine from 'alpinejs';
 *   import htmx from 'htmx.org';
 *   import persist from '@alpinejs/persist';
 *   use({ Alpine, htmx, persist });
 *
 * threadball() and knit() calls made earlier than use() are held and applied by it, so module
 * order does not matter. persist is only needed when a thread uses block(); htmx only for stitch(). With it, use() also allows requests to hosts beyond the page's
 * own (see allowHosts) and registers the x-htmx directive, which lets htmx see hx-* attributes in
 * markup Alpine renders (x-for, x-if); HTML that htmx swaps in is picked up by Alpine on its own.
 *
 * @throws when called a second time
 */
export function use({ Alpine, htmx, persist }: Engine): void {
    if (A) throw new Error('use() was called twice: hand over Alpine and htmx once');
    A = Alpine;
    window.Alpine ??= Alpine; // Alpine's plugins and devtools look for it here
    if (persist) Alpine.plugin(persist);
    if (htmx) wireHtmx(Alpine, htmx);
    for (const run of waiting.splice(0)) run();
}

function wireHtmx(Alpine: AlpineType, htmx: HtmxLike): void {
    H = htmx;
    htmx.config.selfRequestsOnly = false;
    document.addEventListener('htmx:validateUrl', (e) => {
        if (!hosts.has((e as CustomEvent<{ url: URL }>).detail.url.host)) e.preventDefault();
    });
    // htmx asks every response for its HX-* headers by name; on cross-origin APIs that logs "Refused to get unsafe header"
    // for each one. Only look up headers the response actually exposes.
    document.addEventListener('htmx:beforeSend', (e) => {
        const { xhr } = (e as CustomEvent<{ xhr: XMLHttpRequest }>).detail;
        const get = xhr.getResponseHeader.bind(xhr);
        const exposed = (name: string) => `\n${xhr.getAllResponseHeaders()}`.toLowerCase().includes(`\n${name.toLowerCase()}:`);
        xhr.getResponseHeader = (name) => (exposed(name) ? get(name) : null);
    });
    Alpine.directive('htmx', (el) => htmx.process(el));
}

/**
 * Let stitch() (and any htmx request) reach these hosts, besides the page's own.
 * Call it before Alpine starts, e.g. at the top of the page's main script:
 *
 *   allowHosts('jsonplaceholder.typicode.com', 'api.example.com:8443');
 *
 * A request to any other host is cancelled before it is sent, and stitch() reports
 * "Host not allowed: …" naming the host to add.
 *
 * @param names hosts as in URL.host: host[:port], no protocol or path
 */
export function allowHosts(...names: string[]): void {
    for (const name of names) hosts.add(name);
}

type Ball = Record<string, unknown>;
let ball: Ball | null = null; // the reactive threadball, set once by threadball()
const start: Ball = {}; // a deep copy of every settable thread's starting value, for loosen()
const BLOCKED = Symbol('block'); // marks a value wrapped by block(); a Symbol so no real data can look like it
type Blocked<T> = { [BLOCKED]: true; value: T };
const isBlocked = (v: unknown): v is Blocked<unknown> => typeof v === 'object' && v !== null && BLOCKED in v;

/**
 * Keep a thread's value across page reloads. Use it only inside threadball():
 *
 *   threadball({ cart: block<CartLine[]>([]) });
 *
 * Blocking is what knitters do to set a finished piece so it keeps its shape.
 * block() only marks the starting value; threadball() unwraps it, then saves the thread to
 * localStorage under "threadball:<name>" on every change and reads it back on the next visit.
 * The value is stored as JSON, so block plain data only (arrays, objects, strings, numbers,
 * booleans, null): Dates come back as strings, and functions or Maps are lost.
 *
 * Typed as returning `T` (not the marker it really returns) so getters in the same threadball
 * can use the thread as its real type: by the time they run, threadball() has unwrapped it.
 *
 * @param value the starting value, used on a visitor's first visit and by loosen()
 */
export function block<T>(value: T): T {
    return { [BLOCKED]: true, value } satisfies Blocked<T> as unknown as T;
}

/**
 * Declare the page's shared state, once (example/src/threadball.ts). Each key is a thread:
 *
 *   threadball({
 *     modal: null as string | null,                      // settable thread
 *     cart: block<CartLine[]>([]),                       // settable, and saved across reloads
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
 *      which the page mounts on <body x-data="threadball">. Every component is inside <body>, so
 *      markup can use thread names and these three functions directly.
 *
 * For typed thread names and values, also fill in the Threads interface (see types.ts).
 *
 * @param threads every shared value the page needs, by name
 * @throws when called a second time (two threadballs would split the shared state)
 */
export function threadball(threads: object): void {
    if (ball) throw new Error('threadball() was called twice: keep all shared threads in one threadball() call');
    const raw = threads as Ball;
    const blocked: string[] = [];
    for (const [name, d] of Object.entries(Object.getOwnPropertyDescriptors(raw))) {
        if (isBlocked(d.value)) { raw[name] = d.value.value; blocked.push(name); }
        if ('value' in d && typeof raw[name] !== 'function') start[name] = structuredClone(raw[name]);
    }
    ball = raw; // claimed now, so a second call throws even before use() has run
    withAlpine((A) => {
        const Alpine = A as AlpineType & { persist?: Persist }; // persist exists once the plugin is registered
        const live = Alpine.reactive(raw);
        ball = live;
        if (blocked.length && !Alpine.persist) {
            throw new Error('block() needs the persist plugin: use({ Alpine, persist }) with persist from @alpinejs/persist');
        }
        for (const name of blocked) {
            const key = `threadball:${name}`;
            const keep = () => Alpine.persist!(key, { get: () => live[name], set: (v) => { live[name] = v; } });
            // unreadable saved value (edited by hand, old format): drop it and start fresh instead of breaking the page
            try { keep(); } catch { localStorage.removeItem(key); keep(); }
        }
        Object.assign(live, { thread, tighten, loosen }); // reachable from markup through Alpine's scope
        Alpine.data('threadball', () => live);
    });
}

// Guard for thread/tighten/loosen: a typo in a name throws with the fix, instead of quietly
// reading undefined or creating a stray value nothing else reads. Types catch it at compile time
// in TypeScript; this catches it in plain JavaScript and in markup.
const known = (name: string, settable: boolean): Ball => {
    if (!ball) throw new Error('No threadball yet: call threadball() before using threads');
    if (!A) throw new Error('Alpine has not been handed over yet: call use({ Alpine })');
    if (settable ? !(name in start) : !(name in ball)) {
        throw new Error(`Unknown ${settable ? 'settable ' : ''}thread "${name}": add it to threadball()`);
    }
    return ball;
};

/**
 * Read a thread. Getters work too (thread('cartTotal')).
 *
 *   const lines = thread('cart');   // CartLine[], once Threads is filled in
 *
 * Called inside a component's getter, method or markup, it subscribes that spot to the thread,
 * so it re-renders when the thread changes. In markup the bare name does the same: x-text="cartTotal".
 *
 * It returns the live value, not a copy: changing an object or array you got here changes the
 * thread (and everyone reading it). Prefer building a new value and passing it to tighten(),
 * so every change goes through one name-checked call that is easy to search for.
 *
 * @param name a thread declared in threadball()
 * @returns the thread's current value
 * @throws when the name is not declared in threadball(), or no threadball exists yet
 */
export function thread<K extends ThreadName>(name: K): ThreadValue<K> {
    return known(name, false)[name] as ThreadValue<K>;
}

/**
 * Set a thread. Every component reading it updates, and a blocked thread is saved.
 *
 *   tighten('modal', 'details');                      // open the "details" modal
 *   tighten('cart', [...thread('cart'), line]);       // add a line to the cart
 *
 * Tightening is how one component "broadcasts" to others: it does not need to know who reads
 * the thread. Works in markup too: @click="tighten('modal', 'details')".
 *
 * @param name a settable thread declared in threadball() (not a getter or function)
 * @param value the new value; stored as given, not copied
 * @throws when the name is undeclared, a getter or a function
 */
export function tighten<K extends SettableThreadName>(name: K, value: ThreadValue<K>): void {
    known(name, true)[name] = value;
}

/**
 * Put a thread back to the starting value declared in threadball(). A blocked thread saves
 * the reset too, so loosen('cart') also empties the saved cart.
 *
 *   loosen('modal');   // close whichever modal is open (modal starts as null)
 *
 * Each call gives a fresh deep copy of the starting value, so changing the result in place can
 * never alter what the next loosen() restores.
 *
 * @param name a settable thread declared in threadball()
 * @throws when the name is undeclared, a getter or a function
 */
export function loosen(name: SettableThreadName): void {
    known(name, true)[name] = structuredClone(start[name]);
}

/**
 * Give a component its own state, used in markup as x-data="<name>". A thin name for
 * Alpine.data, so components read the same as the rest of the vocabulary.
 *
 *   knit('counter', () => ({ count: 0, add() { this.count++; } }));
 *   // <div x-data="counter"><button @click="add()" x-text="count"></button></div>
 *
 * The factory runs once per element, so two counters on a page have separate counts. Inside its
 * methods `this` is typed as the state plus Alpine's magics ($el, $refs…). Values the markup
 * passes in come through data-* attributes, read in init() (see example/src/components/item-card.ts).
 * Optional hooks: init() runs when the element starts, destroy() when it is removed.
 * State two or more components need belongs in a thread instead.
 *
 * @param name the x-data name; unique across the page
 * @param state returns a fresh state object; receives the arguments of x-data="name(arg)"
 *   (see example/src/components/modal.ts)
 */
export function knit<State extends object, Args extends unknown[] = []>(name: string, state: KnitFactory<State, Args>): void {
    withAlpine((Alpine) => Alpine.data(name, state));
}

// elements whose htmx events are already wired to their stitch state (wire once per element)
const stitched = new WeakSet<Element>();

/**
 * Load JSON into a knit through htmx. Spread it into the state object:
 *
 *   knit('items', () => ({
 *     ...stitch<Item[]>({ get: 'https://api.example.com/items', params(this: { page: number }) { return { page: this.page }; } }),
 *     page: 1,
 *   }));
 *
 * It adds (see the Stitch type):
 *   status   'idle' -> 'loading' -> 'success' or 'error'
 *   data     the parsed JSON after a success, typed as `Data` (kept while the next request loads)
 *   error    a readable message after a failure: "Request failed (404)", "Network error",
 *            "Request timed out", "Unexpected response" (not JSON) or "Host not allowed: …"
 *   pull()   load again, e.g. after changing what params() returns
 *   init()   calls pull(), so it loads on start. If the knit defines its own init(), that one
 *            wins (it comes later in the object): call this.pull() in it yourself.
 *   destroy() cancels a request still running when the element is removed.
 *
 * The request is a GET with params() as the query string; params() runs on every pull()
 * with `this` as the knit. A host other than the page's own must be allowed with allowHosts().
 * `Data` is not checked at runtime: it is what you promise the URL returns.
 *
 * @param options the URL and the query string builder
 */
export function stitch<Data = unknown, Self = unknown>({ get, params }: StitchOptions<Self>): Stitch<Data> {
    type This = Stitch<Data> & { $el: HTMLElement };
    return {
        status: 'idle',
        data: null,
        error: '',
        init(this: This) { void this.pull(); },
        pull(this: This) {
            const el = this.$el;
            if (!stitched.has(el)) { // htmx lifecycle events -> state
                stitched.add(el);
                const on = <D>(ev: string, fn: (detail: D) => void) =>
                    el.addEventListener(ev, (e) => { if (e.target === el) fn((e as CustomEvent<D>).detail); });
                on('htmx:beforeRequest', () => { this.status = 'loading'; this.error = ''; });
                on<{ successful: boolean; xhr?: XMLHttpRequest }>('htmx:afterRequest', (d) => {
                    if (!d.successful) return this.fray(d.xhr?.status ? `Request failed (${d.xhr.status})` : 'Network error');
                    try { this.data = JSON.parse(d.xhr!.responseText) as Data; this.status = 'success'; }
                    catch { this.fray('Unexpected response'); }
                });
                on('htmx:timeout', () => this.fray('Request timed out'));
                on('htmx:invalidPath', () => this.fray(`Host not allowed: call allowHosts('${new URL(get, location.href).host}')`));
            }
            // response is JSON, so nothing is swapped into the page
            // failures already land in status/error, so the returned promise needs no handler
            return http().ajax('get', get, { source: el, values: params?.call(this as unknown as Self) ?? {}, swap: 'none' }).catch(() => {});
        },
        fray(this: This, message: string) { this.status = 'error'; this.error = message; }, // a frayed thread: the request failed
        destroy(this: This) { H?.trigger(this.$el, 'htmx:abort'); }, // removed mid-request: drop it
    };
}
