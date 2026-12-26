import {language} from './language.js'
for (const id of ['ja','en']) document.getElementById(id).onclick = () => language(id)
language('ja')
await import('./app.js?v=loop2')
language(document.documentElement.lang)
