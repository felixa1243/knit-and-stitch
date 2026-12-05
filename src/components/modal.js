// x-data="modal('<name>')": state for one <x-modal> (markup and attributes: modal.html).
//
// Which modal is open is shared state: the "modal" thread in src/threadball.js holds the open
// modal's name, or null. So anything on the page can open one without a reference to it:
//   tighten('modal', 'details')   open "details" (and close any other)
//   loosen('modal')               close whichever is open
// Each modal only compares the thread with its own name.
import { knit, thread, loosen } from '../knit.js';

knit('modal', (name) => ({
    name, // from the markup: x-data="modal('details')"
    get open() { return thread('modal') === this.name; },
    close() { loosen('modal'); }, // used by Esc, the backdrop and <x-modal-header>'s X
}));
