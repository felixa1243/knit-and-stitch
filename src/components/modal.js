// x-data="modal('<name>')": open while the "modal" thread holds this name.
import { knit, thread, loosen } from '../knit.js';

knit('modal', (name) => ({
    name,
    get open() { return thread('modal') === this.name; },
    close() { loosen('modal'); },
}));
