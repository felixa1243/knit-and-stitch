// Start-up for the example page: plugins, allowed APIs, state, section scripts, then Alpine and animations.
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import focus from "@alpinejs/focus";
import 'iconify-icon';
import { Alpine, allowHosts } from "knit-and-stitches";

Alpine.plugin(focus); // x-trap, used by <x-modal>
gsap.registerPlugin(ScrollTrigger);

// APIs stitch() may call, besides this page's own host
allowHosts('jsonplaceholder.typicode.com');

// state: the threadball (shared) and every component's knit() (src/knit.ts in the library explains the words)
import './threadball.ts';
import.meta.glob('./components/*.ts', { eager: true });

// data-anim="<preset>" animates in once on scroll. Optional (all ms): data-anim-duration, data-anim-delay,
// data-anim-stagger (animates the element's children one after another instead of the element itself)
const presets: Record<string, gsap.TweenVars> = {
    "fade": {},
    "fade-up": { y: 40 },
    "fade-down": { y: -40 },
    "fade-left": { x: 40 },
    "fade-right": { x: -40 },
    "zoom-in": { scale: 0.85 },
    "zoom-out": { scale: 1.15 },
};
const ms = (v: string | undefined, fallback: number) => (v === undefined ? fallback : Number(v)) / 1000;
const animate = () => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.querySelectorAll<HTMLElement>("[data-anim]").forEach((el) => {
        const from = presets[el.dataset.anim ?? ''];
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
    let pending: ReturnType<typeof setTimeout> | undefined;
    new ResizeObserver(() => { clearTimeout(pending); pending = setTimeout(() => ScrollTrigger.refresh(), 100); }).observe(document.body);
};

// what a section script may export: init runs once per matching element, before Alpine starts
type SectionModule = { init?: (root: HTMLElement, alpine: typeof Alpine) => void };
const modules = import.meta.glob<SectionModule>('./sections/*.ts');
(async () => {
    for (const root of document.querySelectorAll<HTMLElement>('[data-section]')) {
        const load = modules[`./sections/${root.dataset.section}.ts`];
        if (!load) continue;
        // one broken section must not stop Alpine for the rest of the page
        try { (await load()).init?.(root, Alpine); } catch (err) { console.error(`Section "${root.dataset.section}" failed:`, err); }
    }
    Alpine.start();
    animate();
})();
