const A=require('./montar.js')(null,{base:!!process.env.BASE});const {M,PR}=A;
const sits=M.situaciones();let tit=0,malT=[];for(const s of sits){const x=A.asistente(s.titulo);if(x.sit&&x.sit.id===s.id&&!x.pr)tit++;else malT.push(s.id+'→'+(x.pr?'PR-'+x.pr.numero:x.sit&&x.sit.id))}
let self=0;for(const p of PR.preguntas){const x=A.asistente(p.pregunta);if(x.pr===p)self++}
let vars=0,nv=0;for(const p of PR.preguntas)for(const v of p.variantes){nv++;const x=A.asistente(v);if(x.pr===p)vars++}
const off=['receta de pupusas','quien gano el partido del barcelona','cuentame un chiste','como esta el clima mañana','hola','asdfgh','me duele la cabeza','precio del dolar'];
const offr=off.map(q=>{const x=A.asistente(q);return q+':'+(x.pr?'PR':x.ley?'LEY':x.lvl)});
console.log('titulos→su situación',tit,'/',sits.length,malT.slice(0,10).join(' '));console.log('PR pregunta→sí misma',self,'/',PR.preguntas.length,'· variantes→su pregunta',vars,'/',nv);console.log('fuera de tema:',offr.join(' | '));
const c=(q,n)=>{const x=A.asistente(q);console.log(q,'→',x.pr?'PR-'+x.pr.numero:(x.sit?x.sit.id:'nada'),'esperado',n)};
c('vino bolo uno de los miembros de la mesa','PR-24');c('se cayo la urna y los votos quedaron en el suelo','PR-179');c('el votante olvidó su DUI','DUI-001');c('llego un bolo a votar','VOT-005');c('art 113 del codigo electoral','LEY');c('constitucion sobre el voto','LEY');
