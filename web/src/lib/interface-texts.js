import 'server-only';
import { strings } from './i18n';

/**
 * The interface texts of a site language: the tables in lib/i18n.js, complete for every language
 * (German for Germany is the Swiss German table in Germany's spelling).
 */
export const getStrings = async (locale) => strings(locale);
