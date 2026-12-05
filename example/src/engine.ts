// The page's own Alpine and htmx, handed to the library. threadball() and knit() calls that run
// before use() are held until it runs, so the order the modules load in does not matter.
import Alpine from 'alpinejs';
import htmx from 'htmx.org';
import persist from '@alpinejs/persist';
import focus from '@alpinejs/focus';
import { use } from 'knit-and-stitches';

use({ Alpine, htmx, persist }); // persist: block() saves threads through it
Alpine.plugin(focus); // x-trap, used by <x-modal>

export { Alpine };
