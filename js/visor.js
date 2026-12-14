/* Visor de PDF propio (pdf.js): funciona igual en Android, iPhone y PC, sin descargar el archivo. */
(function () {
  'use strict';
  const lib = window.pdfjsLib;
  lib.GlobalWorkerOptions.workerSrc = 'js/pdfjs/pdf.worker.min.js';
  const cache = {};           // id -> promesa del documento
  const textos = {};          // id -> [texto por página]
  const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const IC = {
    atras: 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z',
    buscar: 'M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
    menos: 'M19 13H5v-2h14v2z', mas: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
    bajar: 'M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z',
  };
  const ic = (n) => `<svg class="ic" viewBox="0 0 24 24"><path d="${IC[n]}"/></svg>`;
  const doc = (id) => cache[id] || (cache[id] = lib.getDocument({ url: 'libros/' + id + '.pdf', disableRange: true, disableStream: true }).promise);

  let V = null;               // estado del visor abierto
  function cerrar() { if (V) { V.obs && V.obs.disconnect(); V.el.remove(); V = null; document.body.style.overflow = ''; } }
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && V) { e.stopImmediatePropagation(); cerrar(); } }, true);

  async function abrir(id, titulo, pagina, consulta, conBusqueda) {
    cerrar();
    const el = document.createElement('div');
    el.className = 'completa visor';
    el.innerHTML = `<div class="completa-cab"><button class="ib" data-v="cerrar" aria-label="Volver">${ic('atras')}</button>
      <div class="titulo"><b>${esc(titulo)}</b><small id="vPag">Cargando…</small></div>
      <button class="ib" data-v="menos" aria-label="Reducir">${ic('menos')}</button><button class="ib" data-v="mas" aria-label="Ampliar">${ic('mas')}</button>
      <button class="ib" data-v="buscar" aria-label="Buscar en el libro">${ic('buscar')}</button>
      <a class="ib" href="libros/${id}.pdf" download aria-label="Descargar PDF">${ic('bajar')}</a></div>
      <form class="v-busca oculto" id="vForm"><label class="buscador" style="margin:0">${ic('buscar')}<input id="vQ" placeholder="Buscar palabra o frase en este libro" autocomplete="off"></label></form>
      <div class="v-res oculto" id="vRes"></div>
      <div class="v-hojas" id="vHojas"><div class="spinner" style="margin:60px auto"></div></div>`;
    document.body.appendChild(el); document.body.style.overflow = 'hidden';
    V = { el, id, zoom: 1, n: 0, pdf: null };
    const yo = V;
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-v]'); if (!b) return;
      const a = b.dataset.v;
      if (a === 'cerrar') cerrar();
      if (a === 'buscar') { const f = el.querySelector('#vForm'); f.classList.toggle('oculto'); if (!f.classList.contains('oculto')) el.querySelector('#vQ').focus(); else el.querySelector('#vRes').classList.add('oculto'); }
      if (a === 'mas' || a === 'menos') { const p = paginaVisible(); yo.zoom = Math.min(3, Math.max(0.6, yo.zoom * (a === 'mas' ? 1.25 : 0.8))); construir(p); }
      if (a === 'ir') { el.querySelector('#vRes').classList.add('oculto'); irA(+b.dataset.p); }
    });
    el.querySelector('#vForm').addEventListener('submit', (e) => { e.preventDefault(); buscar(el.querySelector('#vQ').value); });
    try { yo.pdf = await doc(id); } catch (e) { el.querySelector('#vHojas').innerHTML = '<p class="sub" style="padding:20px">No se pudo abrir el PDF.</p>'; return; }
    if (V !== yo) return;
    yo.n = yo.pdf.numPages;
    const pr = await yo.pdf.getPage(1); yo.vp1 = pr.getViewport({ scale: 1 });
    construir(Math.min(Math.max(1, pagina || 1), yo.n));
    if (conBusqueda && !consulta) { el.querySelector('#vForm').classList.remove('oculto'); el.querySelector('#vQ').focus(); }
    if (consulta) { el.querySelector('#vForm').classList.remove('oculto'); el.querySelector('#vQ').value = consulta; buscar(consulta); }
  }
  function anchoHoja() { return Math.min(V.el.querySelector('#vHojas').clientWidth - 16, 900) * V.zoom; }
  function construir(irPag) {
    const cont = V.el.querySelector('#vHojas'); V.obs && V.obs.disconnect();
    const w = anchoHoja(), h = w * V.vp1.height / V.vp1.width;
    cont.innerHTML = Array.from({ length: V.n }, (_, i) => `<div class="v-hoja" data-p="${i + 1}" style="width:${w}px;height:${h}px"><span class="v-num">${i + 1}</span></div>`).join('');
    V.obs = new IntersectionObserver((ents) => ents.forEach(en => { if (en.isIntersecting) pintar(en.target); }), { root: cont, rootMargin: '600px 0px' });
    cont.querySelectorAll('.v-hoja').forEach(d => V.obs.observe(d));
    cont.onscroll = () => { const p = paginaVisible(); V.el.querySelector('#vPag').textContent = `Página ${p} de ${V.n}`; };
    irA(irPag);
  }
  async function pintar(div) {
    if (div.dataset.ok) return; div.dataset.ok = '1';
    const yo = V, p = await yo.pdf.getPage(+div.dataset.p); if (V !== yo) return;
    const w = parseFloat(div.style.width), sc = w / p.getViewport({ scale: 1 }).width, dpr = Math.min(window.devicePixelRatio || 1, 2);
    const vp = p.getViewport({ scale: sc * dpr }), c = document.createElement('canvas');
    c.width = vp.width; c.height = vp.height; c.style.width = '100%'; c.style.height = '100%';
    await p.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    div.appendChild(c);
  }
  function paginaVisible() {
    const cont = V.el.querySelector('#vHojas'), top = cont.scrollTop + 40;
    for (const d of cont.children) if (d.offsetTop + d.offsetHeight > top) return +d.dataset.p;
    return 1;
  }
  function irA(p) {
    const cont = V.el.querySelector('#vHojas'), d = cont.querySelector(`[data-p="${p}"]`);
    if (d) cont.scrollTop = d.offsetTop - 8;
    V.el.querySelector('#vPag').textContent = `Página ${p} de ${V.n}`;
  }
  async function textoDe(id, pdf) {
    if (textos[id]) return textos[id];
    const out = [];
    for (let i = 1; i <= pdf.numPages; i++) { const t = await (await pdf.getPage(i)).getTextContent(); out.push(t.items.map(x => x.str).join(' ').replace(/\s+/g, ' ')); }
    return (textos[id] = out);
  }
  async function buscar(q) {
    q = q.trim(); const res = V.el.querySelector('#vRes'); if (!q) return;
    res.classList.remove('oculto'); res.innerHTML = '<div class="spinner" style="margin:20px auto"></div>';
    const yo = V, pags = await textoDe(yo.id, yo.pdf); if (V !== yo) return;
    const nq = norm(q), hits = [];
    pags.forEach((t, i) => {
      const nt = norm(t); let k = nt.indexOf(nq), veces = 0, primera = k;
      while (k >= 0) { veces++; k = nt.indexOf(nq, k + nq.length); }
      if (veces) { const a = Math.max(0, primera - 70), b = Math.min(t.length, primera + nq.length + 110);
        hits.push({ p: i + 1, veces, txt: (a ? '…' : '') + esc(t.slice(a, primera)) + '<mark>' + esc(t.slice(primera, primera + nq.length)) + '</mark>' + esc(t.slice(primera + nq.length, b)) + (b < t.length ? '…' : '') }); }
    });
    res.innerHTML = hits.length
      ? `<div class="mini" style="margin:0 0 8px">${hits.reduce((n, h) => n + h.veces, 0)} coincidencias en ${hits.length} páginas</div>` + hits.map(h => `<button class="tarjeta v-hit" data-v="ir" data-p="${h.p}"><b>Página ${h.p}</b>${h.veces > 1 ? ` <span class="mini">· ${h.veces} veces</span>` : ''}<div>${h.txt}</div></button>`).join('')
      : `<p class="sub">No se encontró «${esc(q)}» en este libro.</p>`;
  }
  window.VisorPDF = { abrir, cerrar, textoDe: async (id) => textoDe(id, await doc(id)) };
})();
