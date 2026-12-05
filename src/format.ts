// Shared formatters for knits; add one to a knit (knit('x', () => ({ money, ... }))) to use it in markup.
import { thread } from './knit.js';

/**
 * Format an amount in the "currency" thread (an ISO 4217 code such as 'USD'), in the
 * visitor's locale: money(12.5) -> "$12.50". The page's threadball must declare `currency`.
 */
export const money = (amount: number): string =>
    new Intl.NumberFormat(undefined, { style: 'currency', currency: thread('currency') as string }).format(amount);
