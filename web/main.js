import {language} from './language.js?v=gain1'
for (const id of ['ja','en']) document.getElementById(id).onclick = () => language(id)
language('ja')
await import('./app.js?v=gain1')
language(document.documentElement.lang)
