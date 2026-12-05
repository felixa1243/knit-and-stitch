import Alpine from "alpinejs";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { focus } from "@alpinejs/focus";
import 'iconify-icon';
window.Alpine = Alpine;
Alpine.plugin(focus);
gsap.registerPlugin(ScrollTrigger);

// data-anim="fade-up|fade-right|zoom-in" [data-anim-duration="ms"]: animate in once on scroll
const presets = { "fade-up": { y: 40 }, "fade-right": { x: -40 }, "zoom-in": { scale: 0.85 } };
const animate = () => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.querySelectorAll("[data-anim]").forEach((el) => {
        const from = presets[el.dataset.anim];
        if (!from) return console.warn(`Unknown data-anim "${el.dataset.anim}"`);
        gsap.from(el, { opacity: 0, ...from, duration: (el.dataset.animDuration || 600) / 1000, ease: "power2.out", scrollTrigger: { trigger: el, start: "top 85%", once: true } });
    });
};

const modules = import.meta.glob('./sections/*.js');
(async () => {
    for (const root of document.querySelectorAll('[data-section]')) {
        const load = modules[`./sections/${root.dataset.section}.js`];
        if (!load) continue;
        // one broken section must not stop Alpine for the rest of the page
        try { (await load()).init(root, Alpine); } catch (err) { console.error(`Section "${root.dataset.section}" failed:`, err); }
    }
    Alpine.start();
    animate();
})();
