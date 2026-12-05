import Alpine from "alpinejs";
import Aos from "aos";
import "aos/dist/aos.css";
import { focus } from "@alpinejs/focus";
import 'iconify-icon';
window.Alpine = Alpine;
Alpine.plugin(focus);
Aos.init();

const modules = import.meta.glob('./sections/*.js');
(async () => {
    for (const root of document.querySelectorAll('[data-section]')) {
        const load = modules[`./sections/${root.dataset.section}.js`];
        if (load) (await load()).init(root, Alpine);
    }
    Alpine.start();
})();
