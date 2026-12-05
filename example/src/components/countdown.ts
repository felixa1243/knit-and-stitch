// x-data="countdown": state for one <x-countdown> (markup and attributes: countdown.html).
//
// Every second, tick() compares the target with the clock and splits what is left into
// days, hours, minutes and seconds. It reads the real time on each tick instead of counting
// down by 1, so a slow or paused tab (browsers throttle background timers) shows the right
// time as soon as it ticks again.
import { knit } from 'knit-and-stitches';

type Left = { days: number; hours: number; minutes: number; seconds: number };

// milliseconds -> { days, hours, minutes, seconds }; negative (date passed) counts as 0
const split = (ms: number): Left => {
    const s = Math.max(0, Math.floor(ms / 1000));
    return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
};

knit('countdown', () => ({
    target: 0, // the "to" date, in ms since 1970
    left: split(0),
    timer: undefined as ReturnType<typeof setInterval> | undefined, // the 1-second tick, set in init()
    done: false, // true once the date has passed: the markup swaps the numbers for the slot text

    init() {
        this.target = new Date(this.$el.dataset.to ?? '').getTime();
        if (Number.isNaN(this.target)) throw new Error(`x-countdown: "${this.$el.dataset.to}" is not a date, use e.g. 2077-12-31T00:00:00`);
        this.tick(); // fill the numbers at once, not one second after load
        this.timer = setInterval(() => this.tick(), 1000); // each tick reads the clock, so drift never shows
    },
    tick() {
        const ms = this.target - Date.now();
        this.left = split(ms);
        this.done = ms <= 0;
        if (this.done) clearInterval(this.timer); // nothing left to count
    },
    pad(n: number) { return String(n).padStart(2, '0'); }, // 9 -> "09"
    destroy() { clearInterval(this.timer); }, // removed from the page: stop ticking
}));
