const fs=require('fs');const A=require('./montar.js')(null,{base:!!process.env.BASE,sinSim:!!process.env.SINSIM});
const T=JSON.parse(fs.readFileSync(require('path').join(__dirname,process.argv[2]||'consultas_final.json')));let ok=0,prn=0,low=0,mal=0,amb=0;const out=[];
for(const [q,e] of T){const x=A.asistente(q),acc=e.split('|');
 if(x.pr){prn++;out.push(`PR   ${q} → PR-${x.pr.numero} ${x.pr.pregunta.slice(0,90)} [esp ${e}]`);continue}
 if(x.sit&&acc.includes(x.sit.id)){ok++;if(x.amb)amb++;continue}
 if(!x.sit||x.lvl==='LOW'){low++;out.push(`NADA ${q} [esp ${e}]`)}else{mal++;out.push(`MAL  ${q} → ${x.sit.id} ${x.sit.titulo.slice(0,50)} (${x.lvl}${x.amb?' opciones:'+x.ops.join(','):''}) [esp ${e}]`)}}
console.log(`total ${T.length} · correctas ${ok} (de ellas con opciones ${amb}) · tarjeta PR ${prn} · sin respuesta ${low} · equivocadas ${mal}`);if(!process.env.Q)console.log(out.join('\n'));
