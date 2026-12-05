import Alpine from "alpinejs";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { focus } from "@alpinejs/focus";
import 'iconify-icon';
import htmx from "htmx.org";
window.Alpine = Alpine;
window.htmx = htmx;
Alpine.plugin(focus);
gsap.registerPlugin(ScrollTrigger);

// htmx only talks to these hosts (htmx 2 allows same-origin only by default; this keeps an allowlist instead)
const htmxHosts = [location.host, 'jsonplaceholder.typicode.com'];
htmx.config.selfRequestsOnly = false;
document.addEventListener('htmx:validateUrl', (e) => { if (!htmxHosts.includes(e.detail.url.host)) e.preventDefault(); });
// htmx asks every response for its HX-* headers by name; on cross-origin APIs that logs "Refused to get unsafe header"
// for each one. Only look up headers the response actually exposes.
document.addEventListener('htmx:beforeSend', ({ detail: { xhr } }) => {
    const get = xhr.getResponseHeader.bind(xhr);
    const exposed = (name) => `\n${xhr.getAllResponseHeaders()}`.toLowerCase().includes(`\n${name.toLowerCase()}:`);
    xhr.getResponseHeader = (name) => (exposed(name) ? get(name) : null);
});
// HTML that htmx swaps in is picked up by Alpine on its own; markup Alpine renders (x-for, x-if) with hx-* attributes needs x-htmx
Alpine.directive('htmx', (el) => htmx.process(el));

// state: the threadball (shared) and every component's knit() (src/knit.js explains the words)
import './threadball.js';
import.meta.glob('./components/*.js', { eager: true });

// data-anim="<preset>" animates in once on scroll. Optional (all ms): data-anim-duration, data-anim-delay,
// data-anim-stagger (animates the element's children one after another instead of the element itself)
const presets = {
    "fade": {},
    "fade-up": { y: 40 },
    "fade-down": { y: -40 },
    "fade-left": { x: 40 },
    "fade-right": { x: -40 },
    "zoom-in": { scale: 0.85 },
    "zoom-out": { scale: 1.15 },
};
const ms = (v, fallback) => (v === undefined ? fallback : Number(v)) / 1000;
const animate = () => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.querySelectorAll("[data-anim]").forEach((el) => {
        const from = presets[el.dataset.anim];
        if (!from) return console.warn(`Unknown data-anim "${el.dataset.anim}"`);
        const { animDuration, animDelay, animStagger } = el.dataset;
        // explicit end values: from() reads them off the element, which reads "hidden" if a refresh re-measures mid-way;
        // clearProps hands transform back to CSS so hover-lift still works afterwards
        gsap.fromTo(animStagger ? el.children : el, { opacity: 0, ...from }, {
            opacity: 1, x: 0, y: 0, scale: 1,
            duration: ms(animDuration, 600), delay: ms(animDelay, 0), stagger: ms(animStagger, 0),
            ease: "power2.out", clearProps: "opacity,transform,translate,rotate,scale",
            scrollTrigger: { trigger: el, start: "top 85%", once: true },
        });
    });
    // content that arrives later (stitch() data, x-show) moves sections down: re-measure when the page height changes
    let pending;
    new ResizeObserver(() => { clearTimeout(pending); pending = setTimeout(() => ScrollTrigger.refresh(), 100); }).observe(document.body);
};

const modules = import.meta.glob('./sections/*.js');
(async () => {
    for (const root of document.querySelectorAll('[data-section]')) {
        const load = modules[`./sections/${root.dataset.section}.js`];
        if (!load) continue;
        // one broken section must not stop Alpine for the rest of the page
        try { (await load()).init?.(root, Alpine); } catch (err) { console.error(`Section "${root.dataset.section}" failed:`, err); }
    }
    Alpine.start();
    animate();
})();
