// Compatibility adapter for main.js and existing plot modules.
import { text, updateLanguage, LANGUAGE_CHANGE } from './i18n.js?v=gain1';
export { text, LANGUAGE_CHANGE };
export function tr(pair) {
  const [ja, en] = pair.split('|');
  return document.documentElement.lang === 'en' ? en ?? ja : ja;
}
export function language(lang) {
  document.documentElement.lang = lang;
  updateLanguage();
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = tr(el.dataset.t);
  document.dispatchEvent(new Event(LANGUAGE_CHANGE));
}
