import {readFileSync,writeFileSync} from 'node:fs';
const read=name=>JSON.parse(readFileSync(new URL('../'+name,import.meta.url),'utf8'));
const games=read('games.json'),team=read('team.json');
if(!Array.isArray(games)||!Array.isArray(team))throw Error('Проверьте структуру каталога');
const catalog={games:games.filter(p=>!p.draft),team};
const result='// Снимок для открытия из файловой системы. На сервере используются JSON.\nwindow.localCatalog = '+JSON.stringify(catalog,null,2)+';\n';
writeFileSync(new URL('../offline-catalog.js',import.meta.url),result);
console.log('Копия для локального просмотра обновлена.');
