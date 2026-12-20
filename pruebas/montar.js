// Arma el asistente igual que la web (app.js) para probarlo en Node.
const fs=require('fs');module.exports=function(R,opc={}){R=R||require('path').join(__dirname,'..')+'/';
 for(const k of Object.keys(require.cache))delete require.cache[k];
 const M=require(R+'js/motor.js');require(R+'js/preguntas.js');require(R+'js/caliche.js');require(R+'js/similitud.js');
 const PR=globalThis.PreguntasRespuestas,CAL=globalThis.Caliche,SIM=globalThis.Similitud;const j=f=>JSON.parse(fs.readFileSync(R+'data/'+f,'utf8'));
 let BK=j('banco_conocimientos.json'),SG=j('sinonimos_globales.json');const sPR=j('preguntas_respuestas/sinonimos_preguntas_respuestas.json');
 if(!opc.base){CAL.cargar(j('caliche_sv.json'));const x=CAL.reforzar(BK,SG);BK=x.banco;SG=x.sinonimos}
 M.cargar({codigo:j('banco_codigo_electoral.json'),constitucion:j('banco_constitucion.json'),sinonimos:SG,situaciones:BK});
 if(!opc.base&&!opc.sinSim)M.usarSimilitud(SIM.crear(M.situaciones(),[...SG.conceptos,...sPR.conceptos]));else M.usarSimilitud(null);
 PR.cargar(j('preguntas_respuestas/banco_preguntas_respuestas.json'),sPR,M.situaciones().map(s=>({titulo:s.titulo,descripcion:s.descripcion,claves:[...s.keywords,...s.sinonimos]})));
 function asistente(q0){const q=opc.base?q0:CAL.traducir(q0);let pr=PR.exacta(q0)||(opc.base?null:PR.exacta(q));if(pr)return{pr,q};
  const ley=M.preguntar(q0);const esT=ley.ley&&ley.ley.kind!=='NUM'&&M.situaciones().some(s=>globalThis.Similitud.limpia(s.titulo)===globalThis.Similitud.limpia(q0));if(ley.ley&&!esT)return{ley:1,q};const r=M.preguntar(q,{sinLey:true});if(!r.resultado.offTopic){const b=PR.buscar(q);if(b)return{pr:b.pregunta,q}}return{r,q,sit:r.resultado.top,lvl:r.resultado.level,amb:r.resultado.ambiguous,ops:(r.resultado.options||[]).map(o=>o.id),off:r.resultado.offTopic}}
 return {M,PR,CAL,asistente,j}};
