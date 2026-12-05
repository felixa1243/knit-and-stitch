// Shared formatters for knits; add one to a knit (knit('x', () => ({ money, ... }))) to use it in markup.
import { thread } from './knit.js';

// Amount in the "currency" thread, in the visitor's locale: money(12.5) -> "$12.50"
export const money = (amount) => new Intl.NumberFormat(undefined, { style: 'currency', currency: thread('currency') }).format(amount);
