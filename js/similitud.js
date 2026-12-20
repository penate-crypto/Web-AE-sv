/* Segunda opinión para el motor de situaciones: similitud de palabras (mismo método que Preguntas y respuestas:
   raíces, conceptos de sinónimos y peso según lo rara que es cada palabra). Devuelve un valor de 0 a 1 por situación.
   El motor suma PESO × similitud a sus puntos de coincidencia antes de ordenar. */
(function (global) {
  'use strict';
  const VACIAS = new Set(('el la los las lo un una unos unas de del al a en por para con y o u e que se su sus mi mis tu tus me te le les nos ' +
    'si no mas pero como cuando donde quien quienes cual cuales es son esta este esto estan estoy hay ha he han hago hacer hacemos debo ' +
    'puedo puede pueden pasa ser muy ya aqui alli ahi yo ella ellos eso esa ese sobre entre todo todos alguien algo nada porque digo dice dicen').split(' '));
  const limpia = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  function raiz(p) {
    let w = p;
    if (w.length > 4 && /^.*[nrlzd]es$/.test(w)) w = w.slice(0, -2);
    else if (w.length > 3 && w.endsWith('s')) w = w.slice(0, -1);
    return /^vot(ar|a|an|o|e|en|ando|ado|aron|amo)$/.test(w) ? 'vot' : w.slice(0, 6);
  }
  /** situaciones: las del motor (titulo, descripcion, keywords, sinonimos). conceptos: [{id, terminos}]. */
  function crear(situaciones, conceptos) {
    const term = new Map(); let mx = 1;
    for (const c of conceptos) for (const t of [c.id, ...c.terminos]) { const k = limpia(t); if (!k || term.has(k)) continue; term.set(k, c.id); mx = Math.max(mx, k.split(' ').length); }
    function tokens(x) {
      const w = limpia(x).split(' ').filter(Boolean), o = new Set(); let i = 0;
      while (i < w.length) {
        let n = Math.min(mx, w.length - i), c;
        while (n > 0) { c = term.get(w.slice(i, i + n).join(' ')); if (c !== undefined) break; n--; }
        if (c !== undefined) { o.add('#' + c); i += n; continue; }
        if (!VACIAS.has(w[i]) && (w[i].length > 1 || /[0-9]/.test(w[i][0]))) o.add(raiz(w[i]));
        i++;
      }
      return o;
    }
    const docs = situaciones.map(s => {
      const fr = [s.titulo, s.descripcion, ...s.keywords, ...s.sinonimos].map(tokens).filter(t => t.size), all = new Set();
      fr.forEach(f => f.forEach(t => all.add(t)));
      return { id: s.id, fr, all };
    });
    const df = new Map(); docs.forEach(d => d.all.forEach(t => df.set(t, (df.get(t) || 0) + 1)));
    const N = docs.length, idf = (t) => df.has(t) ? Math.log(1 + N / df.get(t)) : Math.log(1 + N);
    docs.forEach(d => { d.frp = d.fr.map(f => { let p = 0; f.forEach(t => { p += idf(t); }); return { f, p }; }); });
    return function (q) {
      const r = new Map(), qt = tokens(q); if (!qt.size) return r;
      let pq = 0; qt.forEach(t => { pq += idf(t); });
      for (const d of docs) {
        let mejor = 0, cub = 0;
        for (const { f, p } of d.frp) { let c = 0; qt.forEach(t => { if (f.has(t)) c += idf(t); }); if (c) mejor = Math.max(mejor, 2 * c / (pq + p)); }
        qt.forEach(t => { if (d.all.has(t)) cub += idf(t); });
        const v = 0.5 * mejor + 0.5 * cub / pq; if (v > 0) r.set(d.id, v);
      }
      return r;
    };
  }
  global.Similitud = { crear, limpia };
})(typeof window !== 'undefined' ? window : globalThis);
