/* Banco y buscador del tema «Preguntas y respuestas». Copia fiel de PreguntasRespuestas.kt.
   Es independiente del motor de situaciones: solo contesta si una de sus preguntas se parece más
   a la consulta que cualquier situación del banco actual. Funciona sin internet. */
(function (global) {
  'use strict';
  const VACIAS = new Set(('el la los las lo un una unos unas de del al a en por para con y o u e que se su sus mi mis tu tus me te le les nos ' +
    'si no mas pero como cuando donde quien quienes cual cuales es son esta este esto estan estoy hay ha he han hago hacer hacemos debo ' +
    'puedo puede pueden pasa ser muy ya aqui alli ahi yo ella ellos eso esa ese sobre entre todo todos alguien algo nada porque digo dice dicen').split(' '));
  const PLURAL_ES = /^.*[nrlzd]es$/;
  const VOTAR = /^vot(ar|a|an|o|e|en|ando|ado|aron|amo)$/;

  const limpia = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  function raiz(p) {
    let w = p;
    if (w.length > 4 && PLURAL_ES.test(w)) w = w.slice(0, -2);
    else if (w.length > 3 && w.endsWith('s')) w = w.slice(0, -1);
    return VOTAR.test(w) ? 'vot' : w.slice(0, 6);
  }

  let ix = null;

  function tokens(texto) {
    const w = limpia(texto).split(' ').filter(x => x);
    const out = new Set();
    let i = 0;
    while (i < w.length) {
      let n = Math.min(ix.maxPalabras, w.length - i), concepto;
      while (n > 0) { concepto = ix.terminos.get(w.slice(i, i + n).join(' ')); if (concepto !== undefined) break; n--; }
      if (concepto !== undefined) { out.add('#' + concepto); i += n; continue; }
      if (!VACIAS.has(w[i]) && (w[i].length > 1 || /[0-9]/.test(w[i][0]))) out.add(raiz(w[i]));
      i++;
    }
    return out;
  }
  const peso = (t) => { const v = ix.idf.get(t); return v === undefined ? ix.idfMax : v; };
  const txtONull = (v) => (v === null || v === undefined || !String(v).trim()) ? null : String(v);

  function leerPregunta(o) {
    return {
      id: o.id, numero: o.numero, categoriaId: o.categoria_id, pregunta: o.pregunta, respuesta: o.respuesta,
      tengaCuidado: txtONull(o.tenga_cuidado), paraPrecisar: txtONull(o.para_precisar), orientacionPractica: o.orientacion_practica === true,
      articulos: o.articulos.map(a => ({ ley: a.ley, mostrar: a.mostrar, pdfDocId: a.pdf_doc_id, pagina: a.pagina })),
      variantes: o.variantes, palabrasClave: o.palabras_clave
    };
  }

  /** actuales: [{titulo, descripcion, claves}] del banco de situaciones ya cargado. */
  function cargar(banco, sin, actuales) {
    const terminos = new Map(); let maxPalabras = 1;
    for (const c of sin.conceptos) for (const t of [c.id, ...c.terminos]) { const k = limpia(t); terminos.set(k, c.id); maxPalabras = Math.max(maxPalabras, k.split(' ').length); }
    const preguntas = banco.preguntas.filter(p => (p.estado || 'vigente') !== 'obsoleto').map(leerPregunta);
    const categorias = banco.categorias.map(c => ({ id: c.id, nombre: c.nombre }));
    ix = { preguntas, categorias, umbral: typeof sin.umbral === 'number' ? sin.umbral : 0.55, terminos, maxPalabras,
      frases: [], literales: new Map(), propias: new Set(), idf: new Map(), idfMax: 1 };
    const docs = [];
    const agregar = (p, textos) => {
      const doc = new Set();
      for (const x of textos) { const t = tokens(x); if (t.size) { ix.frases.push({ pregunta: p, tokens: t, peso: 0 }); t.forEach(k => doc.add(k)); } }
      docs.push(doc);
    };
    for (const p of preguntas) {
      for (const t of [p.pregunta, ...p.variantes]) ix.literales.set(limpia(t), p);
      agregar(p, [p.pregunta, ...p.variantes, ...p.palabrasClave]);
    }
    for (const s of actuales) {
      agregar(null, [s.titulo, s.descripcion, ...s.claves]);
      for (const t of [s.titulo, ...s.claves]) ix.propias.add(limpia(t));
    }
    const protegidas = sin.frases_protegidas || [];
    agregar(null, protegidas);
    protegidas.forEach(t => ix.propias.add(limpia(t)));
    const veces = new Map();
    docs.forEach(d => d.forEach(t => veces.set(t, (veces.get(t) || 0) + 1)));
    veces.forEach((n, t) => ix.idf.set(t, Math.log(1 + docs.length / n)));
    ix.idfMax = Math.log(1 + docs.length);
    ix.frases.forEach(f => { let s = 0; f.tokens.forEach(t => { s += peso(t); }); f.peso = s; });
  }

  /** Pregunta escrita igual que en el banco (o una de sus variantes). */
  function exacta(consulta) {
    if (!ix) return null;
    const k = limpia(consulta);
    return ix.propias.has(k) ? null : (ix.literales.get(k) || null);
  }

  /** Mejor respuesta, o null si corresponde contestar con el banco actual. En empate gana el banco actual. */
  function buscar(consulta) {
    if (!ix) return null;
    const q = tokens(consulta);
    if (!q.size) return null;
    let pesoQ = 0; q.forEach(t => { pesoQ += peso(t); });
    const mejores = new Map(); let rival = 0;
    for (const f of ix.frases) {
      let comun = 0;
      q.forEach(t => { if (f.tokens.has(t)) comun += peso(t); });
      if (comun > 0) {
        const p = 2 * comun / (pesoQ + f.peso);
        if (f.pregunta === null) rival = Math.max(rival, p);
        else if (p > (mejores.get(f.pregunta) || 0)) mejores.set(f.pregunta, p);
      }
    }
    const orden = [...mejores.entries()].sort((a, b) => (b[1] - a[1]) || (a[0].numero - b[0].numero));
    const literal = exacta(consulta);
    let pregunta, puntaje;
    if (literal) { pregunta = literal; puntaje = 1.0; }
    else { if (!orden.length) return null; [pregunta, puntaje] = orden[0]; }
    if (!literal) {
      const segundo = orden[1] ? orden[1][1] : 0;
      const clara = puntaje >= ix.umbral && puntaje > rival;
      const destacada = puntaje >= ix.umbral - 0.09 && puntaje - segundo >= 0.08 && puntaje - rival >= 0.04;
      if (!clara && !destacada) return null;
    }
    const relacionadas = orden.filter(e => e[0] !== pregunta && e[1] >= ix.umbral * 0.8).slice(0, 3).map(e => e[0]);
    return { pregunta, puntaje, relacionadas };
  }

  /** Apoyo al banco actual: preguntas parecidas a la consulta (sin competir con las situaciones). */
  function relacionadas(textos, n, minimo) {
    if (!ix) return [];
    const mejores = new Map();
    for (const consulta of [].concat(textos)) {
      const q = tokens(consulta); if (!q.size) continue;
      let pesoQ = 0; q.forEach(t => { pesoQ += peso(t); });
      for (const f of ix.frases) {
        if (f.pregunta === null) continue;
        let comun = 0; q.forEach(t => { if (f.tokens.has(t)) comun += peso(t); });
        if (comun > 0) { const p = 2 * comun / (pesoQ + f.peso); if (p > (mejores.get(f.pregunta) || 0)) mejores.set(f.pregunta, p); }
      }
    }
    const lim = minimo === undefined ? 0.35 : minimo;
    return [...mejores.entries()].filter(e => e[1] >= lim).sort((a, b) => (b[1] - a[1]) || (a[0].numero - b[0].numero)).slice(0, n || 3).map(e => e[0]);
  }

  /** Texto para el historial y la lectura en voz alta. */
  function textoPlano(p) {
    let s = p.respuesta;
    if (p.tengaCuidado !== null) s += '\n\nTenga cuidado: ' + p.tengaCuidado;
    if (p.paraPrecisar !== null) s += '\n\nPara precisar: ' + p.paraPrecisar;
    const g = new Map();
    for (const a of p.articulos) { if (!g.has(a.ley)) g.set(a.ley, []); g.get(a.ley).push(a.mostrar); }
    s += '\n\nReferencias: ' + [...g.entries()].map(([ley, l]) => ley + ', ' + l.join(', ')).join('; ');
    return s;
  }

  const agrupar = (p) => { const g = new Map(); for (const a of p.articulos) { if (!g.has(a.ley)) g.set(a.ley, []); g.get(a.ley).push(a); } return [...g.entries()]; };

  global.PreguntasRespuestas = {
    ARCHIVO_BANCO: 'data/preguntas_respuestas/banco_preguntas_respuestas.json',
    ARCHIVO_SINONIMOS: 'data/preguntas_respuestas/sinonimos_preguntas_respuestas.json',
    cargar, exacta, buscar, relacionadas, textoPlano, agrupar, limpia,
    get preguntas() { return ix ? ix.preguntas : []; },
    get categorias() { return ix ? ix.categorias : []; },
    porCategoria: (id) => (ix ? ix.preguntas.filter(p => p.categoriaId === id) : []),
    porId: (id) => (ix ? ix.preguntas.find(p => p.id === id) || null : null)
  };
})(typeof window !== 'undefined' ? window : globalThis);
