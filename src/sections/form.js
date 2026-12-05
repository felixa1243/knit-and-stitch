// form's own state; shared values (date range, which modal is open) are threads in src/threadball.js
import { knit } from '../knit.js';

knit('form', () => ({ showFormTitle: true, showGuide: false }));
