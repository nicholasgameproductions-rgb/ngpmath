import {readFile,writeFile,access} from 'node:fs/promises';
const games=JSON.parse(await readFile(new URL('../public/catalog.json',import.meta.url),'utf8'));
const report={checkedAt:new Date().toISOString(),total:games.length,unavailable:[],missingLocal:[],external:[],unverified:[]};
for(const g of games){
 const item={id:g.id,title:g.title};
 if(g.launch==='external'){report.external.push(item);continue}
 if(g.launch==='unavailable'){report.unavailable.push(item);continue}
 if(g.local&&g.url.startsWith('/games/')){
  try{await access(new URL('../public'+g.url,import.meta.url))}catch{report.missingLocal.push(item)}
 }else report.unverified.push(item);
}
await writeFile('game-audit.json',JSON.stringify(report,null,2)+'\n');
console.log('Game catalog:',report.total,'entries;',report.missingLocal.length,'missing local files;',report.unavailable.length,'marked unavailable;',report.external.length,'external;',report.unverified.length,'not runtime-tested.');
if(report.missingLocal.length)process.exitCode=1;
