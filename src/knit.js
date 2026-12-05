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

let ball = null; // the reactive threadball
const start = {}; // starting value of every settable thread, for loosen()
const BLOCKED = Symbol('block');

// Blocking sets a finished piece so it keeps its shape: a blocked thread keeps its value after a reload.
export const block = (value) => ({ [BLOCKED]: true, value });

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

const known = (name, settable) => {
    if (!ball) throw new Error('No threadball yet: call threadball() in src/threadball.js');
    if (settable ? !(name in start) : !(name in ball)) {
        throw new Error(`Unknown ${settable ? 'settable ' : ''}thread "${name}": add it to threadball() in src/threadball.js`);
    }
};
export function thread(name) { known(name, false); return ball[name]; }
export function tighten(name, value) { known(name, true); ball[name] = value; }
export function loosen(name) { known(name, true); ball[name] = structuredClone(start[name]); }

export const knit = (name, state) => Alpine.data(name, state);

// Spread into a knit: ...stitch({ get: 'https://api.example.com/items', params() { return { page: this.page }; } })
// It loads on start; if the knit has its own init(), call this.pull() there. The host must be in htmxHosts (src/main.js).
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
        fray(message) { this.status = 'error'; this.error = message; },
        destroy() { htmx.trigger(this.$el, 'htmx:abort'); }, // removed mid-request: drop it
    };
}
