// Types for the knit vocabulary. Exported from the package root, so a page imports them as
//   import type { Threads, Stitch, KnitFactory } from 'knit-and-stitches';
import type { AlpineComponent } from 'alpinejs';

/**
 * The page's threads, by name. Empty here: each site fills it in once, so thread(), tighten()
 * and loosen() check names and value types. The usual way, next to the threadball() call:
 *
 *   const threads = { modal: null as string | null, cart: block<CartLine[]>([]) };
 *   declare module 'knit-and-stitches' {
 *     interface Threads extends SiteThreads {}   // type SiteThreads = typeof threads
 *   }
 *   threadball(threads);
 *
 * Getter threads (get cartTotal() {…}) become readonly, so tighten('cartTotal', …) does not compile.
 * Without this step (plain JavaScript, the script-tag build) every name is a string and every
 * value unknown.
 */
export interface Threads {}

type NoThreadsDeclared = [keyof Threads] extends [never] ? true : false;

/** Any thread name: a key of Threads (or any string while Threads is empty). */
export type ThreadName = NoThreadsDeclared extends true ? string : Extract<keyof Threads, string>;

/** The value type of thread `K`. */
export type ThreadValue<K extends ThreadName> = K extends keyof Threads ? Threads[K] : unknown;

// true when property K of T is readonly (a getter thread), by comparing it with a writable copy
type IsReadonly<T, K extends keyof T> =
    (<V>() => V extends { [Q in K]: T[K] } ? 1 : 2) extends (<V>() => V extends { -readonly [Q in K]: T[K] } ? 1 : 2) ? false : true;

/** Thread names tighten() and loosen() accept: not getters, not functions. */
export type SettableThreadName = NoThreadsDeclared extends true
    ? string
    : Extract<{
        [K in keyof Threads]-?: IsReadonly<Threads, K> extends true ? never
            : Threads[K] extends (...args: never[]) => unknown ? never
            : K;
    }[keyof Threads], string>;

/**
 * The function given to knit(): returns a fresh state object for each element. Inside its
 * methods `this` is that state plus Alpine's magics ($el, $refs, $dispatch, $nextTick, $watch…).
 * `Args` are the arguments of x-data="name(arg)".
 */
export type KnitFactory<State, Args extends unknown[] = []> = (...args: Args) => AlpineComponent<State>;

/** Where a stitch() request is: not started, running, done, or failed. */
export type StitchStatus = 'idle' | 'loading' | 'success' | 'error';

/** Query string values for a stitch() request. */
export type StitchParams = Record<string, string | number | boolean>;

/** What stitch() needs: the URL, and optionally the query string, built fresh for every pull(). */
export interface StitchOptions<Self = unknown> {
    /** URL that returns JSON. Its host must be the page's own or allowed with allowHosts(). */
    get: string;
    /** Query string for each request, called with the knit as `this` (annotate it: params(this: { page: number })). */
    params?: (this: Self) => StitchParams;
}

/** The state and methods stitch() adds to a knit. `Data` is the JSON the URL returns. */
export interface Stitch<Data = unknown> {
    status: StitchStatus;
    /** The parsed JSON after a success; kept while the next request loads. */
    data: Data | null;
    /** A readable message after a failure, empty otherwise. */
    error: string;
    /** Starts the first request. A knit with its own init() must call this.pull() there. */
    init(): void;
    /** Load again (after changing what params() returns, say). Never rejects: failures land in status and error. */
    pull(): Promise<void>;
    /** Mark the request failed with a message. */
    fray(message: string): void;
    /** Cancels a request still running when the element is removed. */
    destroy(): void;
}
