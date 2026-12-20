/* Motor de búsqueda de Asistente Electoral SV — traducción fiel del motor de la app Android.
   Funciona sin servidor: solo lee los bancos JSON de la carpeta data/. */
(function (root) {
  'use strict';

  // ---------------- Normalizador ----------------
  const STOP_WORDS = new Set(["el","la","los","las","un","una","unos","unas","de","del","al","a","en","por","para","con","sin","sobre","tras","durante","mediante","y","o","u","e","que","se","su","sus","mi","mis","tu","tus","me","te","le","nos","les","lo","como","cuando","donde","quien","cual","cuales","si","no","mas","pero","aunque","hago","debo","hacer","hacerlo","pasa","sucede","ocurre","iba","iba a","estaba","fui"]);
  const TYPO_MAP = {"q":"que","k":"que","c":"se","d":"de","x":"por","xq":"porque","pq":"porque","xk":"porque","tmb":"tambien","tmbn":"tambien","istala":"instala","intala":"instala","istalar":"instala","intalar":"instala","istalacion":"instalacion","intalacion":"instalacion","nesecita":"necesita","nesecitan":"necesitan","necesitan":"necesita","ocupa":"necesita","requiere":"necesita","aparesco":"aparece","aparese":"aparece","aparesca":"aparece","foto":"fotografia","fotos":"fotografia","retrato":"fotografia","parece":"parece","rasgos":"rasgos","fisonomia":"rasgos","presi":"presidente","precidente":"presidente","presidete":"presidente","precidete":"presidente","secre":"secretario","cecretario":"secretario","secretaro":"secretario","vocal":"vocal","bocal":"vocal","vocales":"vocal","bocales":"vocal","policia":"pnc","policias":"pnc","chota":"pnc","cuete":"pistola","coete":"pistola","arma":"arma","armas":"arma","pistolas":"pistola","revolveres":"revolver","papeletas":"papeleta","boletas":"papeleta","boleta":"papeleta","cedula":"dui","duis":"dui","urnas":"urna","padrones":"padron","actas":"acta","conteo":"escrutinio","vigilantes":"vigilante","fiscales":"vigilante","fiscal":"vigilante","votantes":"votante","electores":"votante","elector":"votante","ciudadanos":"votante","ciudadano":"votante","escrutinioo":"escrutinio","escrutineo":"escrutinio","exclutinio":"escrutinio","esclutinio":"escrutinio","escrutino":"escrutinio","excrutinio":"escrutinio","escutrinio":"escrutinio","ecrutinio":"escrutinio","escrutnio":"escrutinio","bigilante":"vigilante","bijilante":"vigilante","vijilante":"vigilante","votasion":"votacion","botacion":"votacion","papelta":"papeleta","padro":"padron","credensial":"credencial","credenciales":"credencial","sufragar":"votar","sufragio":"voto","sufrago":"voto","cajas":"urna","papeletotas":"papeleta","boletin":"papeleta","atril":"atril","atriles":"atril","mampara":"atril","mamparas":"atril","cabina":"atril","cabinas":"atril"};
  const B = '(?<![\\p{L}\\p{N}_])', E = '(?![\\p{L}\\p{N}_])';
  const rx = (s) => new RegExp(B + s + E, 'giu');
  const PHRASE_REPLACEMENTS = [
    [rx('alas\\s+5'), 'a las 5 de la tarde'], [rx('alas'), 'a las'],
    [rx('cierre\\s+de\\s+votos'), 'cierre de votacion'], [rx('cerrar\\s+los\\s+votos'), 'cierre de votacion'],
    [rx('cerrar\\s+la\\s+mesa'), 'cierre de votacion'], [rx('contar\\s+votos'), 'escrutinio conteo de votos'],
    [rx('conteo\\s+de\\s+votos'), 'escrutinio conteo de votos'], [rx('persona\\s+que\\s+fue\\s+a\\s+votar'), 'votante'],
    [rx('persona\\s+que\\s+va\\s+a\\s+votar'), 'votante'], [rx('persona\\s+que\\s+quiere\\s+sufragar'), 'votante'],
    [rx('persona\\s+que\\s+sufrago'), 'votante'], [rx('ciudadano\\s+que\\s+va\\s+a\\s+emitir\\s+su\\s+voto'), 'votante'],
    [rx('cinco\\s+de\\s+la\\s+tarde'), '5 pm cierre de votacion'],
    [rx('5\\s*p\\.?m\\.?'), '5 pm'], [rx('7\\s*a\\.?m\\.?'), '7 am'], [rx('6\\s*a\\.?m\\.?'), '6 am'],
    [rx('(?:se\\s+)?arma(?:r)?\\s+(?:la\\s+)?(mesa|jrv)'), 'instalar la $1'],
    [rx('como\\s+se\\s+arma'), 'como se instala'],
  ];
  function stripAccents(s) { return /^[\x00-\x7f]*$/.test(s) ? s : s.normalize('NFD').replace(/[̀-ͯ]+/g, ''); }
  const limpia = (s) => stripAccents(s.toLowerCase()).replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  function singularize(w) {
    if (w.endsWith('ces')) return w.slice(0, -3) + 'z';
    if (w.endsWith('es') && (w.endsWith('nes') || w.endsWith('res') || w.endsWith('les'))) return w.slice(0, -2);
    if (w.endsWith('s') && !w.endsWith('is') && !w.endsWith('us') && w.length > 3) return w.slice(0, -1);
    return w;
  }
  function normalize(raw) {
    let pre = raw.toLowerCase();
    for (const [p, r] of PHRASE_REPLACEMENTS) pre = pre.replace(p, r);
    const clean = stripAccents(pre).replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    const tokens = clean.split(' ').filter(t => t.trim());
    const corrected = tokens.map(t => Object.prototype.hasOwnProperty.call(TYPO_MAP, t) ? TYPO_MAP[t] : singularize(t));
    const keywords = [...new Set(corrected.filter(t => !STOP_WORDS.has(t) && t.length > 2))];
    return { raw: raw.trim(), cleanedText: clean, tokens: corrected, keywords };
  }
  const isWordChar = (c) => (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9');
  function containsWholeWord(text, term) {
    const t = stripAccents(term.toLowerCase()).trim();
    if (!t) return false;
    let from = 0;
    for (;;) {
      const i = text.indexOf(t, from); if (i < 0) return false;
      const e = i + t.length;
      if ((i === 0 || !isWordChar(text[i - 1])) && (e >= text.length || !isWordChar(text[e]))) return true;
      from = i + 1;
    }
  }
  function containsWordPrefix(text, prefix) {
    const t = stripAccents(prefix.toLowerCase()).trim();
    if (!t) return false;
    let from = 0;
    for (;;) {
      const i = text.indexOf(t, from); if (i < 0) return false;
      if (i === 0 || !isWordChar(text[i - 1])) return true;
      from = i + 1;
    }
  }
  const tokenizeAndSingularize = (c) => c.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(x => x.trim()).map(singularize);
  const W = containsWholeWord, P = containsWordPrefix;

  // ---------------- Sinónimos ----------------
  const SYNONYM_GROUPS = {
    arma: ["arma","arma de fuego","pistola","revolver","revólver","rifle","escopeta","fusil","arma blanca","cuchillo","machete","navaja","armado","armada","puñal","artefacto"],
    votante: ["votante","elector","ciudadano","persona que vota","votantes","electores","ciudadanos","persona","individuo"],
    amenaza: ["amenaza","amenazo","amenazó","amenazar","apunto","apuntó","apuntando","intimido","intimidó","intimidar","intimidacion","intimidación","coacciono","coaccionó","coaccionar","coaccion","coacción","agredio","agredió","agredir","violencia","agresion","agresión"],
    papeleta: ["papeleta","boleta","papeleta de votacion","papeletas","boletas","hoja de votacion","voto"],
    centro_votacion: ["centro de votacion","centro de votación","centro electoral","lugar de votacion","lugar de votación","centro","escuela","recinto electoral","sede de votacion"],
    jrv: ["jrv","junta receptora de votos","junta receptora","miembros de jrv","mesa electoral","mesa de votacion","integrantes de jrv","mesa"],
    vigilante: ["vigilante","vigilantes","vigilante de partido","fiscal de mesa","representante de partido","vigilancia partidaria","vigilante suplente"],
    pnc: ["pnc","policia","policía","policia nacional civil","agente","agentes","fuerza publica","seguridad publica","agente policial"],
    dui: ["dui","documento unico de identidad","documento de identidad","cedula","identificacion","documento unico","carnet"],
    acta: ["acta","actas","acta de escrutinio","acta de instalacion","acta de cierre","hoja de conteo","documento de escrutinio"],
    urna: ["urna","urnas","caja de votos","deposito de votos","caja receptora"],
    escrutinio: ["escrutinio","conteo","conteo de votos","escrutinio preliminar","contar votos","calificacion de votos","escrutinio final"],
    instalacion: ["instalacion","instalación","apertura","armar mesa","instalar mesa","hora de instalacion","6 am","7 am","inicio de votacion"],
    tinta: ["tinta","tinta indeleble","marcado de dedo","dedo manchado","manchador","liquido indeleble"],
    padron: ["padron","padrón","padron electoral","padrón electoral","lista de electores","registro electoral","listado"],
    jefe_centro: ["jefe de centro","jefes de centro","coordinador de centro","delegado tse","supervisor tse","soporte tse"],
    fiscalia: ["fiscalia","fiscalía","fgr","fiscal electoral","representante fiscal","ministerio publico"],
    ley_seca: ["ley seca","alcohol","bebidas alcoholicas","cerveza","licor","ebrio","embriaguez","estado de ebriedad","borracho"],
    voto_nulo: ["voto nulo","nulo","anulado","voto invalido","estropeado","papeleta rota","marca fuera"],
    voto_impugnado: ["voto impugnado","impugnado","impugnacion","impugnar voto","reclamado","objecion"],
    voto_asistido: ["voto asistido","asistido","discapacidad","ciego","no vidente","silla de ruedas","adulto mayor","anciano","tercera edad","embarazada","gravidez"],
    permiso_laboral: ["permiso laboral","trabajo","patrono","empleador","empresa","sueldo","goce de sueldo","permiso","art 113","descanso"],
  };
  function findCanonicalConcepts(text) {
    const clean = stripAccents(text.toLowerCase()); const out = new Set();
    for (const [k, syns] of Object.entries(SYNONYM_GROUPS)) for (const s of syns) if (W(clean, s)) { out.add(k); break; }
    return out;
  }
  const NORMALIZED_GROUPS = Object.values(SYNONYM_GROUPS).map(g => g.map(x => stripAccents(x.toLowerCase())));
  const groupsCache = new Map();
  function groupsOf(t) {
    if (groupsCache.has(t)) return groupsCache.get(t);
    const r = new Set();
    NORMALIZED_GROUPS.forEach((g, i) => { if (g.some(x => x === t || W(t, x))) r.add(i); });
    groupsCache.set(t, r); return r;
  }
  function areSynonyms(a, b) {
    const ca = stripAccents(a.toLowerCase()), cb = stripAccents(b.toLowerCase());
    if (ca === cb) return true;
    const ga = groupsOf(ca); if (!ga.size) return false;
    const gb = groupsOf(cb); for (const x of ga) if (gb.has(x)) return true; return false;
  }

  // ---------------- Conceptos (sinonimos_globales.json) ----------------
  let concepts = []; const sitConceptCache = new Map(); let lastQuery = null;
  function initConcepts(json) {
    concepts = (json.conceptos || []).map(o => ({ id: o.id, terms: o.terminos.map(limpia).filter(Boolean) }));
    sitConceptCache.clear(); lastQuery = null;
  }
  function conceptsIn(text) { const r = new Set(); for (const c of concepts) if (c.terms.some(t => W(text, t))) r.add(c.id); return r; }
  function queryConcepts(q) { if (lastQuery && lastQuery[0] === q) return lastQuery[1]; const r = conceptsIn(q); lastQuery = [q, r]; return r; }
  const GRUPOS_COTIDIANOS = new Set(['celular', 'extranjero', 'apagon']);
  function mencionaAlgunConcepto(q) { for (const c of queryConcepts(q)) if (!GRUPOS_COTIDIANOS.has(c)) return true; return false; }
  function situationConcepts(s) {
    if (!sitConceptCache.has(s.id)) {
      let sb = limpia(s.titulo);
      s.keywords.forEach(k => { sb += ' | ' + limpia(k); });
      s.sinonimos.forEach(k => { sb += ' | ' + limpia(k); });
      sitConceptCache.set(s.id, conceptsIn(sb.replace(/\|/g, ' ')));
    }
    return sitConceptCache.get(s.id);
  }

  // ---------------- Extractor de entidades ----------------
  const ACTOR_PATTERNS = { vigilante:["vigilante","fiscal de mesa","representante de partido","fiscal partidario"], votante:["votante","elector","ciudadano","persona","sujeto"], miembro_jrv:["miembro de jrv","jrv","integrante de mesa","mesa receptora"], presidente:["presidente","presidenta","presidente de jrv"], secretario:["secretario","secretaria","secretario de jrv"], vocal:["vocal","primer vocal","segundo vocal","tercer vocal"], pnc:["pnc","policia","policia nacional civil","agente policial","fuerza armada"], fgr:["fgr","fiscal","fiscal electoral","fiscalia","fiscal general"], jefe_centro:["jefe de centro","coordinador","delegado tse","supervisor tse"], observador:["observador","observador internacional","observador nacional"], patrono:["patrono","empleador","jefe","empresa","trabajo"] };
  const OBJECT_PATTERNS = { arma_de_fuego:["arma","pistola","revolver","rifle","escopeta","fusil","arma de fuego","cuchillo","machete"], dui:["dui","documento de identidad","cedula","identificacion","documento unico"], papeleta:["papeleta","boleta","voto","hoja de votacion"], urna:["urna","caja","deposito"], acta:["acta","acta de escrutinio","acta de instalacion","acta de cierre","hoja de conteo"], padron:["padron","padron electoral","lista","listado electoral"], tinta:["tinta","tinta indeleble","marcador","manchador"], credencial:["credencial","acreditacion","gafete","carnet"], celular:["celular","telefono","camara","foto","fotografia","grabar","video"], alcohol:["alcohol","cerveza","licor","bebida","ley seca"] };
  const ACTION_PATTERNS = { amenaza:["amenazar","amenazo","amenaza","apunto","apuntando","intimidar","intimido","coaccionar","coacciono","violencia","agredir","agredio"], ingresar:["ingresar","ingreso","entrar","entro","acceder","llego","llegar"], portar:["portar","porta","lleva","llevaba","cargar","tenia","traia","saco","mostrar"], votar:["votar","voto","ejercer el sufragio","sufragio","emitir voto"], entregar:["entregar","entrego","dar","dio","recibir","paso","entrega","recepcion"], negar:["negar","nego","rechazar","rechazo","impedir","impidio","no dejar"], fotografiar:["tomar foto","fotografiar","foto","filmar","grabar","usar celular"], romper:["romper","rompio","manchar","danar","destruir","alterar"], impugnar:["impugnar","impugno","reclamar","objetar","anular"], instalar:["instalar","instalo","armar","apertura","abrir","instalacion"], cerrar:["cerrar","cierre","cierre de votacion","finalizar","concluir","5 pm","5:00","cinco de la tarde"], contar:["contar","conteo","escrutar","escrutinio","clasificar","separar"], verificar:["verificar","cotejar","comparar","revisar","inspeccionar"], sustituir:["sustituir","sustitucion","reemplazar","suplente"] };
  const PLACE_PATTERNS = { centro_de_votacion:["centro de votacion","centro electoral","escuela","recinto","instalaciones"], mesa_jrv:["mesa","jrv","mesa receptora","mesa electoral"], cabina_secreta:["cabina","recinto secreto","atril","espacio secreto"] };
  const MOMENT_PATTERNS = { instalacion:["instalacion","6 am","seis de la mañana","madrugada","armar"], apertura:["apertura","7 am","siete de la mañana","abrir votacion"], votacion:["durante el dia","votando","al votar","al entregar","votacion"], cierre:["cierre","5 pm","cinco de la tarde","cerrar"], escrutinio:["escrutinio","conteo","despues de las 5","al contar"] };
  const keysMatching = (clean, pats, skip) => Object.entries(pats).filter(([k, ps]) => !(skip && skip(k)) && ps.some(p => W(clean, p))).map(([k]) => k);
  function extract(normalizedText, rawQuery) {
    const clean = limpia(rawQuery);
    const armarMesa = /\b(?:se\s+)?arma(?:r)?\s+(?:la\s+)?(?:mesa|jrv)\b/.test(clean) &&
      !["pistola","revolver","rifle","escopeta","fusil","cuchillo","machete","arma de fuego","arma blanca"].some(x => W(clean, x));
    const actors = keysMatching(clean, ACTOR_PATTERNS);
    const objects = keysMatching(clean, OBJECT_PATTERNS, k => k === 'arma_de_fuego' && armarMesa);
    const actions = keysMatching(clean, ACTION_PATTERNS);
    const places = keysMatching(clean, PLACE_PATTERNS);
    const moments = keysMatching(clean, MOMENT_PATTERNS);
    const any = (...ws) => ws.some(w => W(clean, w));
    let context;
    if (objects.includes('arma_de_fuego') || actions.includes('amenaza') || actors.includes('pnc') || any('seguridad','delito')) context = 'seguridad_electoral';
    else if (objects.includes('dui') || any('cedula','apariencia','identidad')) context = 'identificacion_elector';
    else if (moments.includes('instalacion') || any('instalar','6 am')) context = 'instalacion_jrv';
    else if (moments.includes('escrutinio') || actions.includes('contar') || objects.includes('acta') || any('escrutinio')) context = 'escrutinio_conteo';
    else if (objects.includes('tinta') || any('manchado')) context = 'proceso_votacion';
    else if (any('discapacidad','asistido','ciego','embarazada')) context = 'inclusion_asistencia';
    else if (actors.includes('vigilante') || objects.includes('credencial')) context = 'acreditacion_vigilancia';
    else if (any('permiso','trabajo','sueldo','patrono')) context = 'derechos_laborales';
    else context = 'proceso_votacion';
    let intent;
    if (any('que dice el reglamento','que dice la ley','segun el codigo','fundamento','articulo')) intent = 'consulta_legal_normativa';
    else if (any('quien puede','quienes pueden','autorizados')) intent = 'competencia_quien_puede';
    else if (any('quien no puede','quienes no pueden')) intent = 'quien_no_puede';
    else if (any('que debo hacer','que hago','como actuar','cual es el procedimiento','pasos a seguir','como se hace')) intent = 'procedimiento';
    else if (any('se puede','esta permitido','es permitido','puedo','puede un')) intent = 'consulta_permiso_prohibicion';
    else if (any('prohibido','prohibicion','sancion','castigo','delito','multa')) intent = 'prohibicion_sancion';
    else if (any('funciones','papel','atribuciones','rol')) intent = 'funciones_atribuciones';
    else if (any('derechos')) intent = 'derechos';
    else if (actions.includes('amenaza')) intent = 'procedimiento_emergencia';
    else intent = 'procedimiento';
    return { actors, objects, actions, places, moments, context, intent, canonicalConcepts: findCanonicalConcepts(normalizedText || clean) };
  }

  // ---------------- Banco de situaciones ----------------
  let SITUACIONES = [];
  const arr = (a) => Array.isArray(a) ? a.filter(x => x != null && String(x).trim() !== '' && x !== null).map(String) : [];
  function parseSituaciones(json) {
    const lista = Array.isArray(json) ? json : (json.situaciones || json.situacion || json.registros || json.banco || json.items || []);
    return lista.map((o, i) => {
      const descripcion = o.descripcion_situacion || o.descripcion || '';
      let sinonimos = [];
      const so = o.sinonimos || o.synonyms;
      if (so && !Array.isArray(so) && typeof so === 'object') { for (const k of Object.keys(so)) { sinonimos.push(k); sinonimos.push(...arr(so[k])); } }
      else sinonimos = arr(so);
      const r = o.respuesta || o.response || null;
      const situacion = r ? (r.situacion_detectada || r.respuesta || r.situacion || descripcion) : descripcion;
      const adv = r && r.advertencia != null && String(r.advertencia).trim() && String(r.advertencia).toLowerCase() !== 'null' ? String(r.advertencia) : null;
      const qi = arr(r && r.quien_interviene), qp = arr(r && r.quien_puede), qnp = arr(r && r.quien_no_puede), cond = arr(r && r.condiciones);
      const auth = (qp.length || qnp.length || cond.length || qi.length) ? { quienPuede: qp, quienNoPuede: qnp, quienInterviene: qi, condiciones: cond } : null;
      const fundDet = [], fundTxt = [];
      const fa = r && (r.fundamento_legal || r.fundamentos || r.articulos);
      if (Array.isArray(fa)) for (const f of fa) {
        if (f && typeof f === 'object') {
          const ley = f.ley || 'Código Electoral';
          if (Array.isArray(f.articulos)) for (const a of f.articulos) { if (a && typeof a === 'object') { const num = a.numero != null ? String(a.numero) : '', fu = a.fuente || ''; fundDet.push({ ley, articulo: 'Art. ' + num, inciso: '', descripcion: fu }); fundTxt.push(`${ley} — Art. ${num}: ${fu}`); } }
          else { const an = String(f.articulo || f.numero || ''), d = f.descripcion || f.fuente || ''; if (an.trim() || d.trim()) { fundDet.push({ ley, articulo: /^art/i.test(an) ? an : 'Art. ' + an, inciso: '', descripcion: d }); fundTxt.push(`${ley} — ${an}: ${d}`); } }
        } else if (f && String(f).trim()) fundTxt.push(String(f));
      }
      const fuentesDoc = [], fuentesTxt = [];
      const fu = r && (r.fuentes || r.sources);
      if (Array.isArray(fu)) for (const f of fu) {
        if (f && typeof f === 'object') {
          const nombre = f.nombre || 'TSE', tipo = f.tipo || 'Oficial', pag = f.pagina != null ? String(f.pagina) : '', sec = f.seccion || '', doc = f.pdf_doc_id || 'codigo_electoral_decreto_413';
          const pagInt = parseInt(pag.replace(/\D/g, ''), 10) || 1;
          fuentesDoc.push({ documento: nombre, pagina: pagInt, articulo: sec || null, pdfDocId: doc });
          fuentesTxt.push(`${nombre} (${tipo})${sec ? ' — ' + sec : ''}${pag ? ' — Pág. ' + pag : ''}`);
        } else if (f && String(f).trim()) fuentesTxt.push(String(f));
      }
      const contextos = arr(o.contextos || o.contexto);
      return {
        id: o.id || ('SIT-' + i), categoria: o.categoria || o.category || 'General', subcategoria: o.subcategoria || o.subcategory || '',
        titulo: o.titulo || o.title || '', descripcion, keywords: arr(o.palabras_clave || o.keywords || o.tags), sinonimos,
        actores: arr(o.actores || o.actors), acciones: arr(o.acciones || o.actions), objetos: arr(o.objetos || o.objects),
        contextos, intenciones: arr(o.intenciones || o.intents), contexto: contextos[0] || '',
        prioridad: String(o.nivel_prioridad || 'normal').toLowerCase() === 'alta' ? 1 : 2,
        obsoleto: String(o.estado || 'vigente').toLowerCase() === 'obsoleto',
        relacionadas: arr(o.situaciones_relacionadas || o.respuestas_relacionadas),
        r: { situacion, procedimiento: arr(r && (r.que_hacer || r.procedimiento || r.pasos)), noHacer: arr(r && (r.que_no_hacer || r.prohibiciones || r.no_hacer)), advertencia: adv, auth, fundDet, fundTxt, fuentesDoc, fuentesTxt,
          pdfDocId: fuentesDoc[0] ? fuentesDoc[0].pdfDocId : 'codigo_electoral_decreto_413', pdfPage: fuentesDoc[0] ? fuentesDoc[0].pagina : 1 },
      };
    });
  }
  const findById = (id) => SITUACIONES.find(s => s.id.toLowerCase() === String(id).toLowerCase()) || null;

  // ---------------- Puntuación ----------------
  function scoreSituation(s, nq, en) {
    let total = 0; const q = nq.cleanedText, toks = nq.tokens, kws = nq.keywords;
    const cTitle = limpia(s.titulo), tTok = new Set(tokenizeAndSingularize(cTitle));
    let ts = 0; for (const k of kws) if (tTok.has(k) || W(cTitle, k)) ts += 12;
    if (cTitle.length > 10 && (cTitle === q || W(q, cTitle))) ts += 60;
    total += ts;
    if (s.descripcion.trim()) { const cd = stripAccents(s.descripcion.toLowerCase()), dt = new Set(tokenizeAndSingularize(cd)); for (const k of kws) if (dt.has(k) || W(cd, k)) total += 8; }
    for (const k of s.keywords) { const ck = stripAccents(k.toLowerCase()); if (kws.includes(ck) || toks.includes(ck) || W(q, ck)) total += 6; }
    for (const sy of s.sinonimos) { const cs = stripAccents(sy.toLowerCase()); if (W(q, cs) || toks.includes(cs) || kws.some(k => areSynonyms(k, cs))) total += 4; }
    const a = s.actores.filter(ac => { const c = stripAccents(ac.toLowerCase());
      return en.actors.includes(ac) || en.canonicalConcepts.has(ac) || W(q, c) ||
        (c.includes('vigilante') && (W(q,'vigilante') || W(q,'fiscal'))) || (c.includes('votante') && (W(q,'votante') || W(q,'elector') || W(q,'ciudadano'))) ||
        (c.includes('presidente') && W(q,'presidente')) || (c.includes('secretario') && W(q,'secretario')) || (c.includes('vocal') && W(q,'vocal')) ||
        (c.includes('pnc') && (W(q,'pnc') || W(q,'policia'))) || (c.includes('fiscal') && (W(q,'fgr') || W(q,'fiscalia'))) ||
        (c.includes('patrono') && (W(q,'patrono') || W(q,'jefe') || W(q,'empresa') || W(q,'trabajo'))) || (c.includes('observador') && W(q,'observador')) ||
        (c.includes('jefe de centro') && W(q,'jefe de centro')) || (c.includes('jem') && W(q,'jem')) || (c.includes('jed') && W(q,'jed')) || (c.includes('tse') && W(q,'tse')); });
    total += a.length * 10;
    const ac = s.acciones.filter(x => { const c = stripAccents(x.toLowerCase());
      return en.actions.includes(x) || W(q, c) ||
        (c.includes('amenaza') && (P(q,'amenaz') || W(q,'apunto') || W(q,'intimido'))) || (c.includes('ingresar') && (P(q,'ingres') || W(q,'entro') || W(q,'llego'))) ||
        (c.includes('portar') && (P(q,'porta') || W(q,'lleva') || W(q,'tenia') || W(q,'saco'))) || (c.includes('votar') && (W(q,'votar') || W(q,'voto'))) ||
        (c.includes('cotejo') && (W(q,'parece') || W(q,'foto') || W(q,'fotografia') || W(q,'rasgos'))) || (c.includes('instala') && (P(q,'instala') || W(q,'abrir') || W(q,'inicio'))) ||
        (c.includes('cerrar') && (W(q,'cierre') || W(q,'cierra') || W(q,'5 pm') || W(q,'5 00'))) || (c.includes('romper') && (P(q,'romp') || P(q,'dan') || W(q,'mancho'))) ||
        (c.includes('fotografiar') && (W(q,'foto') || W(q,'fotografia') || W(q,'celular') || W(q,'camara') || W(q,'grabar'))); });
    total += ac.length * 8;
    const ob = s.objetos.filter(x => { const c = stripAccents(x.toLowerCase());
      return en.objects.includes(x) || W(q, c) ||
        (W(c,'arma') && (en.objects.includes('arma_de_fuego') || W(q,'arma') || W(q,'pistola') || W(q,'revolver') || W(q,'cuchillo'))) ||
        (W(c,'dui') && (W(q,'dui') || W(q,'cedula') || W(q,'identidad') || W(q,'foto') || W(q,'fotografia'))) ||
        (c.includes('papeleta') && (W(q,'papeleta') || W(q,'boleta'))) || (c.includes('padron') && (W(q,'padron') || W(q,'lista'))) ||
        (W(c,'tinta') && (W(q,'tinta') || W(q,'manchado'))) || (W(c,'acta') && (W(q,'acta') || W(q,'conteo'))) || (W(c,'urna') && W(q,'urna')) ||
        (c.includes('celular') && (W(q,'celular') || W(q,'telefono') || W(q,'camara'))); });
    total += ob.length * 8;
    const ctxs = [...s.contextos, ...s.contextos, ...s.contextos, s.contexto].filter(x => x.trim());
    for (const c of ctxs) { const cc = stripAccents(c.toLowerCase()); if (W(q, cc) || cc === en.context) { total += 8; break; } }
    if (s.intenciones.some(it => it === en.intent ||
      (it.includes('quien_puede') && (W(q,'quien puede') || W(q,'quienes pueden') || W(q,'autorizados'))) ||
      (it.includes('prohibicion') && (W(q,'prohibido') || W(q,'sancion') || W(q,'delito') || W(q,'no hacer'))) ||
      (it.includes('procedimiento') && (W(q,'que hacer') || W(q,'como se') || W(q,'que pasa') || W(q,'que se necesita') || W(q,'procedimiento'))))) total += 8;
    const cc = stripAccents(s.categoria.toLowerCase()), cs = stripAccents(s.subcategoria.toLowerCase());
    if (W(q, cc) || (cs.trim() && W(q, cs))) total += 5;
    let rc = s.r.situacion + ' '; s.r.procedimiento.forEach(x => rc += x + ' '); s.r.noHacer.forEach(x => rc += x + ' '); if (s.r.advertencia != null) rc += s.r.advertencia + ' ';
    rc = stripAccents(rc.toLowerCase()); const rt = new Set(tokenizeAndSingularize(rc));
    let rs = 0; for (const k of kws) if (rt.has(k) || W(rc, k)) rs += 2; total += Math.min(rs, 12);
    const refs = [...s.r.fundDet.map(f => `${f.ley} ${f.articulo} ${f.inciso}`), ...s.r.fundTxt];
    for (const ref of refs) { const t = stripAccents(ref.toLowerCase()).split(' ').filter(x => x.length > 2); if (t.some(x => /\d/.test(x) && W(q, x))) { total += 12; break; } }
    if (a.length && ac.length && ob.length) total += 15;
    if (s.id === 'ARM-010' && W(q,'quien puede') && W(q,'arma')) total += 25;
    if (s.id === 'ARM-001' && W(q,'vigilante') && W(q,'arma') && !P(q,'amenaz')) total += 20;
    if (s.id === 'ARM-002' && (W(q,'votante') || W(q,'elector')) && P(q,'amenaz')) total += 25;
    // Persona trans o LGBTI: su caso propio manda sobre el cotejo general de la foto del DUI.
    if (s.id === 'VOT-015' && (W(q,'trans') || W(q,'lgbti') || W(q,'transgenero'))) total += 40;
    if (s.id === 'DUI-002' && (W(q,'foto') || W(q,'fotografia')) && (W(q,'parece') || W(q,'rasgos'))) total += 35;
    if ((s.id === 'INST-001' || s.id === 'INS-001') && P(q,'instala') && (W(q,'mesa') || W(q,'jrv') || W(q,'necesita'))) total += 30;
    if (s.id === 'ESC-001' && ((W(q,'cierre') && (W(q,'voto') || W(q,'votacion') || W(q,'mesa'))) || (W(q,'5') && (W(q,'cierre') || W(q,'escrutinio') || W(q,'tarde') || W(q,'pm'))))) total += 35;
    const qc = queryConcepts(q), sc = situationConcepts(s); let sh = 0; for (const x of qc) if (sc.has(x)) sh++;
    if (sh) total += 30 * Math.min(sh, 2);
    return { s, score: total };
  }

  // ---------------- Motor principal ----------------
  const EQUIPOS = ["barcelona","real madrid","madrid","juventus","manchester","liverpool","psg","champions","alianza","fas","aguila","firpo","isidro metapan","selecta","seleccion de futbol","partido de futbol","futbolista","cancha","estadio"];
  const OFF_TOPIC = ["receta","cocina","pastel","futbol","messi","ronaldo","pelicula","cancion","musica","chiste","poema","cuento","bitcoin","cripto","videojuego","clima manana","horoscopo","astrologia", ...EQUIPOS];
  const SPORTS = ["futbol","messi","ronaldo","beisbol","baloncesto","gol","mundial","liga", ...EQUIPOS];
  const EXTRA = ["votos","vote","voto","vota","votan","votaron","votamos","votas","votaste","votado","votando","sufragar","papeletas","boletas","urnas","deposito de votos","padrones","vigilantes","fiscales","actas","credenciales","junta","juntas","receptora","tribunal","magistrado","magistrados","concejo","concejal","concejales","alcaldia","municipal","departamental","asamblea","diputados","diputada","presidencial","vicepresidente","escrutar","impugnar","impugnacion","anular","anulado","nula","abstencion","abstenciones","preferente","banderas","candidatos","independiente","no partidario","militante","observadores","electores","votantes","miembro de la mesa","miembros de la mesa","miembros de la jrv","jornada electoral","dia de la eleccion","inscripcion","residencia","domicilio","jefes de centro","supervisores","presidenta","secretaria","primer vocal","segundo vocal","tercer vocal","suplente","suplentes","quorum","instalar","instalada","voten","volantes","listado","no trajo el documento","trajo el documento","su documento","el documento esta","apellido de casada","cambio de apellido","cambio el apellido","cambio su apellido","apellido distinto","viuda","viudo","enviudo","divorcio","divorciada","divorciado","resolucion","resoluciones","apelar","apelo","apelacion","impugno","dia libre","nos pagan","pagan a los miembros","embarazadas","ancianos","prioridad","dedo pintado","marcar el dedo","el dedo","escaner","kit de transmision","kit","transmitir","transmite","mandar los resultados","resultados","las cinco","a las 5","5 de la tarde","gente formada","cola sigue","reforma constitucional","segunda vuelta","sellado","bebe en brazos","encuestadores","turnar","para contar","se entrega todo","justifico","justificar","pido una revision","pedir revision","recurso de revision"];
  const ELECTORAL = ["jrv","voto","votacion","votar","dui","urna","papeleta","electoral","padron","escrutinio","mesa","vigilante","fiscal","pnc","fgr","tse","acta","tinta","centro de votacion","impugnado","nulo","partido","partidos","escuela","recinto","propaganda","campana","candidato","candidata","eleccion","elecciones","sufragio","jem","jed","jve","jelvex","observador","credencial","ley seca","conteo","recuento","instalacion","apertura","cierre","boleta","municipio","distrito","alcalde","diputado","constitucion","codigo","reglamento","multa","excusa","permiso","patrono","exterior","extranjero","consulado","pasaporte","bandera","coalicion","cruzado","asistido","discapacidad","braille","sello","crayon","anaquel","cabina","sobre","paquete","transmision","nulidad","recurso","delito","fraude","coaccion","soborno","violencia","politica","leiv","ciudadano","elector","votante","vocal","secretario","presidente","jefe de centro","supervisor","gestor","delegado","silencio electoral","encuesta","encuestas","rnpn","registro"];
  const isElectoral = (t, ig) => ELECTORAL.some(x => !(ig && (x === 'partido' || x === 'partidos')) && W(t, x));
  const senal = (cr, cn, ig) => isElectoral(cr, ig) || isElectoral(cn, ig) || EXTRA.some(x => W(cr, x) || W(cn, x)) || mencionaAlgunConcepto(cn) || mencionaAlgunConcepto(cr);
  const FUERA = "ℹ️ **Ámbito de Consulta:**\nAsistente Electoral SV está diseñado exclusivamente para consultas electorales, procedimientos de votación, normativa electoral, funciones de organismos electorales (JRV, JED, JEM, TSE, Fiscalía Electoral, PNC) y temas jurídicos electorales de la República de El Salvador.\n\nPor favor formule una pregunta relacionada con el proceso electoral.";
  const cap = (x) => x ? x[0].toUpperCase() + x.slice(1) : x;

  function formatStructuredResponse(s, nivel) {
    const r = s.r; let sb = '';
    sb += nivel === 'HIGH' ? '✅ **Coincidencia encontrada**\n\n' : nivel === 'MEDIUM' ? 'ℹ️ **Coincidencia probable**\n\n' : '⚠️ **Coincidencia baja**\n\n';
    sb += `Tema: ${s.titulo}\n\nSITUACIÓN DETECTADA\n${r.situacion}\n\n¿QUÉ HACER?\n`;
    r.procedimiento.forEach((p, i) => { sb += `${i + 1}. ${p.replace(/^\d+\.\s*/, '')}\n`; });
    sb += '\n';
    if (r.noHacer.length) { sb += '¿QUÉ NO HACER?\n'; r.noHacer.forEach(n => { sb += `- No ${n.replace(/^(NO\s*|•\s*)/i, '')}\n`; }); sb += '\n'; }
    const au = r.auth;
    if (au) {
      if (au.quienPuede.length) { sb += '¿QUIÉN PUEDE?\n'; au.quienPuede.forEach(x => sb += `• ${x}\n`); sb += '\n'; }
      if (au.quienNoPuede.length) { sb += '¿QUIÉN NO PUEDE?\n'; au.quienNoPuede.forEach(x => sb += `• ${x}\n`); sb += '\n'; }
    }
    let inter = au && au.quienInterviene.length ? [...au.quienInterviene] : [];
    if (!inter.length && (!au || !au.quienPuede.length) && s.actores.length) inter = s.actores.map(cap);
    if (inter.length) { sb += '¿QUIÉN INTERVIENE?\n'; [...new Set(inter)].forEach(x => sb += `• ${x}\n`); sb += '\n'; }
    if (au && au.condiciones.length) { sb += 'CONDICIONES\n'; au.condiciones.forEach(x => sb += `• ${x}\n`); sb += '\n'; }
    sb += 'FUNDAMENTO LEGAL\n';
    if (r.fundDet.length) r.fundDet.forEach(f => { sb += `• ${f.ley} — ${f.articulo}\n`; if (f.descripcion.trim()) sb += `  ${f.descripcion}\n`; });
    else if (r.fundTxt.length) r.fundTxt.forEach(f => sb += `• ${f}\n`);
    else sb += '• Normativa e instructivos vigentes del Tribunal Supremo Electoral.\n';
    sb += '\n';
    if (r.advertencia && r.advertencia.trim()) sb += `ADVERTENCIA\n⚠️ ${r.advertencia}\n\n`;
    sb += 'FUENTES\n';
    if (r.fuentesDoc.length) r.fuentesDoc.forEach(f => sb += `• ${f.documento}${f.pagina > 0 ? ` (Pág. ${f.pagina})` : ''}${f.articulo ? ' — ' + f.articulo : ''}\n`);
    else if (r.fuentesTxt.length) r.fuentesTxt.forEach(f => sb += `• ${f}\n`);
    else sb += '• Tribunal Supremo Electoral (TSE)\n';
    sb += '\nEsta respuesta proviene exclusivamente del banco oficial de situaciones JSON.';
    return sb.trim();
  }

  function search(rawQuery) {
    const t = rawQuery.trim();
    if (!t) return { level: 'LOW', top: null, score: 0, options: [], text: 'Por favor, ingrese una pregunta o describa una situación electoral para realizar la consulta.' };
    const cr = limpia(t), sports = SPORTS.some(x => W(cr, x));
    const fuera = { level: 'LOW', top: null, score: 0, options: [], text: FUERA, offTopic: true };
    if (OFF_TOPIC.some(x => W(cr, x)) && !isElectoral(cr, sports)) return fuera;
    const nq = normalize(t);
    if (!senal(cr, nq.tokens.join(' '), sports)) return fuera;
    const en = extract(nq.cleanedText, t);
    const list = SITUACIONES.filter(s => !s.obsoleto).map(s => scoreSituation(s, nq, en));
    if (SIMILITUD) { const m = SIMILITUD(t); list.forEach(x => { x.score += PESO_SIMILITUD * (m.get(x.s.id) || 0); }); }
    list.sort((x, y) => (y.score - x.score) || (x.s.prioridad - y.s.prioridad));
    const top = list[0], sec = list[1], ts = top ? top.score : 0, ss = sec ? sec.score : 0;
    if (top && sec && ts >= 18 && ss >= 18 && ts - ss < 5 && top.s.id !== sec.s.id) {
      const opts = list.slice(0, 3).map(x => x.s);
      let m = 'ℹ️ **Coincidencia probable**\n\nEncontré varias opciones en el banco de conocimientos. Por favor seleccione la que mejor describe su caso:\n\n';
      opts.forEach((o, i) => { m += `${i + 1}. **${o.titulo}**\n   ${o.r.situacion}\n\n`; });
      m += 'Toque o escriba el número de opción para ver el procedimiento exacto.';
      return { level: 'MEDIUM', top: top.s, score: ts, options: opts, text: m.trim(), ambiguous: true };
    }
    if (ts >= 35) return { level: 'HIGH', top: top.s, score: ts, options: top.s.relacionadas.map(findById).filter(Boolean).slice(0, 3), text: formatStructuredResponse(top.s, 'HIGH') };
    if (ts >= 18) return { level: 'MEDIUM', top: top.s, score: ts, options: list.slice(1).filter(x => x.score >= 18).map(x => x.s).slice(0, 3), text: formatStructuredResponse(top.s, 'MEDIUM') };
    let m = '⚠️ No se encontró una respuesta relacionada con esta consulta en el banco de conocimiento.\n\n';
    m += `Consulta recibida:\n"${t}"\n\nPara proteger la certeza jurídica electoral, la aplicación no inventa respuestas que no existan en su banco oficial.\n\n💡 **Sugerencia:**\n`;
    m += 'Por favor, formule su pregunta utilizando términos del proceso electoral (por ejemplo: "instalación de mesa", "votante con DUI", "vigilante portando arma", "quién puede portar arma", "cierre de votación", "permisos de trabajo art 113").';
    return { level: 'LOW', top: null, score: ts, options: [], text: m.trim() };
  }

  // ---------------- Código Electoral / Constitución ----------------
  const stem = (w) => w.length >= 6 ? w.slice(0, 5) : w;
  function LawBank() { this.arts = []; this.byNum = new Map(); this.df = new Map(); }
  LawBank.prototype.init = function (json) {
    const ts = (s) => tokenizeAndSingularize(limpia(s));
    this.arts = (json.articulos || []).map(o => {
      const st = (k) => Array.isArray(o[k]) ? o[k].map(String) : [];
      const titulo = o.titulo, leg = o.texto_legible;
      const clave = st('palabras_clave'), sin = st('sinonimos'), sec = st('sinonimos_secundarios');
      return { id: o.id, numero: String(o.numero), titulo, capitulo: o.capitulo || '', textoLegible: leg, derogado: o.estado === 'derogado',
        paginaPdf: o.pagina_pdf || 1, pdfDocId: o.pdf_doc_id || '',
        tituloN: limpia(titulo), claveN: clave.map(limpia), sinN: sin.map(limpia), secN: sec.map(limpia),
        tituloSet: new Set(ts(titulo)), cuerpoSet: new Set(ts(leg)), claveSet: new Set(clave.flatMap(ts)), sinSet: new Set(sin.flatMap(ts)), secSet: new Set(sec.flatMap(ts)),
        tituloStems: new Set(ts(titulo).map(stem)), claveStems: new Set(clave.flatMap(ts).map(stem)), sinStems: new Set([...sin, ...sec].flatMap(ts).map(stem)) };
    });
    this.df.clear(); this.byNum = new Map(this.arts.map(a => [a.numero.toLowerCase(), a]));
  };
  LawBank.prototype.docFreq = function (w) {
    if (!this.df.has(w)) this.df.set(w, this.arts.filter(a => a.cuerpoSet.has(w) || a.tituloSet.has(w) || a.sinSet.has(w) || a.secSet.has(w)).length);
    return this.df.get(w);
  };
  function lev(a, b) {
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const cur = [i]; for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
    return prev[b.length];
  }
  const isNear = (a, b, d) => !(Math.abs(a.length - b.length) > d || a.length < 3) && lev(a, b) <= d;
  const T_CODIGO = (t) => { for (let i = 0; i < t.length; i++) { const w = t[i];
    if (w === 'ce' && t[i + 1] === 'electoral') return i;
    if (isNear(w, 'codigo', 2) || w === 'cod') { const nx = t[i + 1]; if (nx === undefined) continue; if (isNear(nx, 'electoral', 3) || nx === 'elec') return i; } } return -1; };
  const T_CONST = (t) => t.findIndex(w => w === 'const' || isNear(w, 'constitucion', 2));
  const QUERY_EQUIV = { funcion: 'atribucion', reformar: 'reforma', obligacion: 'deber', requisito: 'requiere' };
  const FILLER = new Set(["en","el","la","los","las","del","de","al","codigo","electoral","donde","aparece","aparecen","dice","dicen","que","cual","cuales","es","esta","estan","hay","habla","hablan","menciona","mencionan","regula","regulan","articulo","articulos","art","numero","segun","busca","buscame","muestrame","dime","necesito","quiero","ver","saber","sobre","acerca","con","respecto","referente","relacionado","relacionados","lo","y","o","un","una","por","para","me","mi","si","se","ce","como","cuando","puedo","encontrar","encuentro","ubica","ubicado","viene","vienen","republica","constitucion","hasta","dia","tal","tiene","tienen","puede","pueden","escrito","establece","establecen","indica","indican","tema","ley"]);
  function LawSearch(bank, trig, tlen, bodyW) { this.bank = bank; this.trig = trig; this.tlen = tlen; this.bodyW = bodyW; }
  LawSearch.prototype.articleNumbers = function (clean) {
    const out = new Set(); const used = [];
    for (const m of clean.matchAll(/(\d{1,3})\s*(?:al|a|hasta|-)\s*(\d{1,3})\b/g)) {
      const a = +m[1], b = +m[2];
      if (b >= a && b - a < 12 && (clean.includes('art') || clean.includes('del '))) { for (let x = a; x <= b; x++) out.add(String(x)); used.push([m.index, m.index + m[0].length]); }
    }
    const rest = clean.split(''); for (const [s, e] of used) for (let i = s; i < e; i++) rest[i] = ' ';
    if (/\bart(?:iculos?)?\b/.test(clean) || /\b\d{1,3}-[a-z]\b/.test(clean))
      for (const m of rest.join('').matchAll(/\b(\d{1,3}(?:-[a-z])?)\b/g)) out.add(m[1].toUpperCase());
    return [...out];
  };
  LawSearch.prototype.score = function (a, clean, topic, kws) {
    if (a.derogado) return 0;
    let s = 0, mw = 0, tw = 0; const nArt = this.bank.arts.length + 1;
    for (const kw of kws) {
      let h = 0; let idf = Math.log(nArt / (this.bank.docFreq(kw) + 1)) / Math.log(nArt); idf = Math.min(4, Math.max(0.15, idf * idf * 4));
      tw += idf;
      if (a.tituloSet.has(kw) || W(a.tituloN, kw)) h += 12;
      if (a.claveSet.has(kw)) h += 6;
      if (a.sinSet.has(kw)) h += 12; else if (a.secSet.has(kw)) h += 4;
      if (a.cuerpoSet.has(kw)) h += this.bodyW;
      if (h === 0 && kw.length >= 6) { const st = stem(kw); if (a.tituloStems.has(st)) h += 7; if (a.sinStems.has(st)) h += 6; else if (a.claveStems.has(st)) h += 3; }
      if (h > 0) mw += idf; s += h * idf;
    }
    for (const p of a.sinN) if (p.includes(' ') && W(clean, p)) s += 20;
    for (const p of a.secN) if (p.includes(' ') && W(clean, p)) s += 8;
    for (const p of a.claveN) if (p.includes(' ') && W(clean, p)) s += 10;
    if (topic.trim() && W(a.tituloN, topic)) s += 15;
    if (kws.length > 1 && tw > 0) s *= (0.4 + 0.6 * mw / tw);
    return s;
  };
  LawSearch.prototype.search = function (raw) {
    if (!this.bank.arts.length) return null;
    const clean = stripAccents(raw.toLowerCase()).replace(/[^a-z0-9\s-]/g, ' ').replace(/\s+/g, ' ').trim();
    const all = clean.split(' ').filter(x => x.trim());
    if (this.trig(all) < 0) return null;
    const nums = this.articleNumbers(clean);
    if (nums.length) {
      const f = nums.map(n => this.bank.byNum.get(n.toLowerCase())).filter(Boolean);
      return f.length ? { articles: f.slice(0, 5), kind: 'NUM', topic: nums.join(', ') } : null;
    }
    const tr = this.trig(all);
    const tt = all.filter((w, i) => (i < tr || i >= tr + this.tlen) && (!FILLER.has(w) || w === 'electoral'));
    const topic = tt.join(' '); if (!topic.trim()) return null;
    const kws = [...new Set(tt.map(singularize).filter(w => w.length > 2 && !FILLER.has(w)).flatMap(w => QUERY_EQUIV[w] ? [w, QUERY_EQUIV[w]] : [w]))];
    if (!kws.length) return null;
    const sc = this.bank.arts.map(a => [a, this.score(a, clean, topic, kws)]).filter(x => x[1] > 0).sort((x, y) => y[1] - x[1]);
    if (!sc.length) return null;
    const top = sc[0][1], second = sc[1] ? sc[1][1] : 0;
    const broad = kws.length === 1 && this.bank.docFreq(kws[0]) >= 25;
    const rel = (top >= 2 * second && !broad) ? sc.slice(0, 1) : broad ? sc.slice(0, 5) : sc.filter(x => x[1] >= 0.55 * top);
    return { articles: rel.slice(0, 5).map(x => x[0]), kind: 'TOPIC', topic };
  };
  const codeBank = new LawBank(), constBank = new LawBank();
  const codeSearch = new LawSearch(codeBank, T_CODIGO, 2, 2), constSearch = new LawSearch(constBank, T_CONST, 1, 5);

  // ---------------- Sugerencias ----------------
  const BANCO_SUG = ["¿Cuáles son las funciones del Presidente de JRV?","¿Cuáles son las funciones del Secretario de JRV?","¿Cuáles son las funciones del Primer Vocal de JRV?","¿Cuáles son las funciones del Segundo y Tercer Vocal?","¿Con cuántos miembros se instala la JRV y qué pasa si faltan miembros?","¿A qué hora se instala la mesa electoral y a qué hora abre la votación?","¿Qué permisos de trabajo con goce de sueldo garantiza el Art. 113 del Código Electoral?","¿Cuál es la diferencia entre voto válido, voto nulo y voto impugnado?","¿Cómo se realiza el escrutinio preliminar paso a paso a partir de las 5:00 PM?","¿Qué derechos y prohibiciones tienen los vigilantes de partidos políticos?","¿Cuáles son las atribuciones del Tribunal Supremo Electoral (TSE)?","¿Quiénes están autorizados a portar armas y cómo aplica el Art. 290 del Código Electoral?","¿Qué sanciones contempla la Ley Seca (Art. 284) y los delitos electorales?","¿Qué hacer si un ciudadano no presenta su DUI o no aparece en el padrón?","¿Cómo se garantiza el voto asistido para personas con discapacidad o adultos mayores?","¿Qué funciones cumplen los Jefes de Centro y Supervisores del TSE?","¿Qué papel cumple la Policía Nacional Civil (PNC) y la Fiscalía Electoral?","¿Cómo se califica el voto por coalición en el escrutinio preliminar?","¿Qué son y cómo funcionan las JED y JEM en cada departamento y municipio?"];
  const fuzzy = (k, t) => k.length >= 4 && t.includes(k.substring(0, Math.floor(k.length * 0.75)));
  function sugerencias(raw) {
    const q = raw.toLowerCase().trim(); if (!q) return [];
    const kws = q.split(/[ ?¿,.\-_]/).filter(k => k.length >= 3); const m = [];
    for (const s of BANCO_SUG) { const l = s.toLowerCase(); let sc = 0; for (const k of kws) { if (l.includes(k)) sc += 2; else if (fuzzy(k, l)) sc += 1; } if (sc > 0) m.push(s); if (m.length >= 3) break; }
    if (!m.length) {
      const c = (...xs) => xs.some(x => q.includes(x));
      if (c('presi','precidente','presidete','jefe de mesa')) m.push(BANCO_SUG[0]);
      if (c('secre','cecretario','secretaro','actas')) m.push(BANCO_SUG[1]);
      if (c('vocal','bocal','vocales','tinta')) m.push(BANCO_SUG[2], BANCO_SUG[3]);
      if (c('tse','tribunal','magistrado','jem','jed')) m.push(BANCO_SUG[10]);
      if (c('arma','pistola','cuchillo','seguridad','pnc')) m.push(BANCO_SUG[11]);
      if (c('alcohol','cerveza','borracho','ley seca')) m.push(BANCO_SUG[12]);
      if (c('trabajo','jefe','patron','patrono','sueldo','113')) m.push(BANCO_SUG[6]);
      if (c('conteo','escrutinio','papeletas','acta','5 pm')) m.push(BANCO_SUG[8]);
    }
    return [...new Set(m)].slice(0, 3);
  }

  // ---------------- Entrada pública ----------------
  function preguntar(pregunta, opciones) {
    const t = pregunta.trim();
    const ley = (opciones && opciones.sinLey) ? null : (codeSearch.search(t) || constSearch.search(t));
    if (ley) {
      const first = ley.articles[0], esC = first && first.pdfDocId === 'constitucion_republica_1983';
      const corto = esC ? 'Constitución' : 'Código Electoral', gen = esC ? 'de la Constitución' : 'del Código Electoral', defId = esC ? 'constitucion_republica_1983' : 'codigo_electoral_decreto_413';
      let txt = (ley.kind === 'NUM' ? `Artículo(s) solicitado(s) ${gen}:` : `Artículos ${gen} sobre: ${ley.topic}`) + '\n\n';
      for (const a of ley.articles) { txt += `${corto} · Art. ${a.numero}${a.derogado ? ' (Derogado)' : ''}\n`; if (a.titulo.trim()) txt += a.titulo + '\n'; if (a.capitulo.trim()) txt += a.capitulo + '\n'; txt += a.textoLegible + '\n\n'; }
      txt += esC ? 'Texto tomado de la Constitución de la República. Verifícalo con el PDF de la biblioteca.' : 'Texto tomado del Código Electoral (Decreto 413). Verifícalo con el PDF de la biblioteca.';
      return { text: txt.trim(), suggestions: [], pdfDocId: (first && first.pdfDocId) || defId, pdfPage: first ? first.paginaPdf : 1, ley };
    }
    const smart = sugerencias(t), r = search(t);
    const sug = r.options.length ? [...new Set([...r.options.map(o => o.titulo), ...smart])].slice(0, 3) : smart;
    const fd = r.top && r.top.r.fuentesDoc[0];
    return { text: r.text, suggestions: sug, pdfDocId: fd ? fd.pdfDocId : (r.top ? r.top.r.pdfDocId : null), pdfPage: fd ? fd.pagina : (r.top ? r.top.r.pdfPage : 1), resultado: r };
  }
  function cargar(datos) {
    codeBank.init(datos.codigo); constBank.init(datos.constitucion); initConcepts(datos.sinonimos);
    SITUACIONES = parseSituaciones(datos.situaciones);
  }
  // Segunda opinión opcional (js/similitud.js): se suma PESO × similitud (0 a 1) a los puntos de cada situación.
  let SIMILITUD = null; const PESO_SIMILITUD = 60;
  const usarSimilitud = (fn) => { SIMILITUD = fn; };
  /** Puntaje del motor para todas las situaciones (sin decidir nada): lo usa el buscador combinado. */
  function puntuar(rawQuery) {
    const nq = normalize(rawQuery.trim()), en = extract(nq.cleanedText, rawQuery.trim());
    return SITUACIONES.filter(s => !s.obsoleto).map(s => scoreSituation(s, nq, en));
  }
  const api = { cargar, preguntar, search, puntuar, usarSimilitud, normalize, situaciones: () => SITUACIONES, findById };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MotorElectoral = api;
})(typeof window !== 'undefined' ? window : globalThis);
