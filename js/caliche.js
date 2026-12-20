/* Capa de lenguaje cotidiano salvadoreño para el asistente.
   No modifica los archivos oficiales: trabaja sobre copias en memoria.
   1) traducir(): cambia expresiones de caliche por palabras que los bancos conocen.
   2) reforzar(): agrega a cada situación las frases de apoyo de data/caliche_sv.json como palabras clave
      y como un concepto propio (así suma puntos de coincidencia igual que los sinónimos globales). */
(function (global) {
  'use strict';
  let REEMPLAZOS = [], COMBINACIONES = [], DATOS = null;
  // palabra que empieza con alguno de los prefijos del grupo ("enferm|patatus")
  const grupo = (g) => new RegExp('(^|[^a-z0-9])(' + g.split('|').map(x => esc(sinTildes(x.trim()))).join('|') + ')');
  const sinTildes = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  function cargar(json) {
    DATOS = json;
    // Un solo recorrido: lo ya traducido no se vuelve a traducir (evita «persona lgbti lgbti trans»).
    const mapa = new Map();
    for (const g of json.reemplazos || []) for (const t of g.dice) { const k = sinTildes(t).trim(); if (k && !mapa.has(k)) mapa.set(k, g.significa); }
    const claves = [...mapa.keys()].sort((x, y) => y.length - x.length);
    REEMPLAZOS = claves.length ? [[new RegExp('(^|[^a-z0-9])(' + claves.map(esc).join('|') + ')(?=$|[^a-z0-9])', 'g'), mapa]] : [];
    COMBINACIONES = (json.combinaciones || []).map(c => ({ grupos: c.si.map(grupo), salvo: (c.salvo || []).map(grupo), agrega: c.agrega }));
  }

  /** Devuelve la consulta con el caliche traducido (sin tildes ni signos raros, en minúsculas). */
  function traducir(q) {
    if (!DATOS) return q;
    let t = ' ' + sinTildes(q).replace(/[¿?¡!,;:"]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
    for (const [rx, mapa] of REEMPLAZOS) t = t.replace(rx, (m, pre, w) => pre + mapa.get(w));
    t = t.replace(/\s+/g, ' ').trim();
    // combinaciones: si la consulta tiene una palabra de cada grupo, se agrega la frase que la explica
    const extra = COMBINACIONES.filter(c => c.grupos.every(g => g.test(t)) && !c.salvo.some(g => g.test(t))).map(c => c.agrega);
    return extra.length ? t + ' ' + extra.join(' ') : t;
  }

  function traducirSolo(q) { const c = COMBINACIONES; COMBINACIONES = []; const r = traducir(q); COMBINACIONES = c; return r; }

  /** Copias del banco y de los sinónimos con las frases de apoyo agregadas. */
  function reforzar(banco, sinonimos) {
    if (!DATOS || !DATOS.frases_de_apoyo) return { banco, sinonimos };
    const b = JSON.parse(JSON.stringify(banco)), s = JSON.parse(JSON.stringify(sinonimos));
    const lista = Array.isArray(b) ? b : (b.situaciones || b[Object.keys(b).find(k => Array.isArray(b[k]))]);
    const porId = new Map(lista.map(x => [x.id, x]));
    for (const [id, frases] of Object.entries(DATOS.frases_de_apoyo)) {
      const sit = porId.get(id); if (!sit) continue;
      const lim = [];
      for (const f of frases) for (const v of [f, f.replace(/\bjrv\b/g, 'mesa')]) { const x = traducirSolo(v); if (!lim.includes(x)) lim.push(x); }
      sit.palabras_clave = [...(sit.palabras_clave || []), ...lim];
      s.conceptos.push({ id: 'apoyo_' + id, descripcion: 'Frases de apoyo de ' + id, terminos: lim });
    }
    return { banco: b, sinonimos: s };
  }

  global.Caliche = { cargar, traducir, reforzar, get datos() { return DATOS; } };
})(typeof window !== 'undefined' ? window : globalThis);
