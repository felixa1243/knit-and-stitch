// form's own state; shared values (date range, which modal is open) are threads in ../threadball.ts
import { knit } from 'knit-and-stitches';

knit('form', () => ({ showFormTitle: true, showGuide: false }));
