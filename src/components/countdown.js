// x-data="countdown": time left until data-to, split into days, hours, minutes and seconds.
import { knit } from '../knit.js';

const split = (ms) => {
    const s = Math.max(0, Math.floor(ms / 1000));
    return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
};

knit('countdown', () => ({
    target: 0,
    left: split(0),
    done: false,

    init() {
        this.target = new Date(this.$el.dataset.to).getTime();
        if (Number.isNaN(this.target)) throw new Error(`x-countdown: "${this.$el.dataset.to}" is not a date, use e.g. 2077-12-31T00:00:00`);
        this.tick();
        this.timer = setInterval(() => this.tick(), 1000); // each tick reads the clock, so drift never shows
    },
    tick() {
        const ms = this.target - Date.now();
        this.left = split(ms);
        this.done = ms <= 0;
        if (this.done) clearInterval(this.timer);
    },
    pad(n) { return String(n).padStart(2, '0'); },
    destroy() { clearInterval(this.timer); },
}));
