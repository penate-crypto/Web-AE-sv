/* Asistente Electoral SV — panel de administradores y coordinadores.
   Tablero (los dos roles) y Códigos (solo administradores). Gráficas en SVG, sin librerías. */
(function () {
  'use strict';
  const E = window.Estadisticas;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (n) => Number(n || 0).toLocaleString('es-SV');
  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const deISO = (s) => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
  const lunes = (s) => { const d = deISO(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d); };
  const hace = (dias) => iso(new Date(Date.now() - dias * 864e5));

  const SECCIONES = [
    ['consultas', 'Consultas al asistente'], ['asistente', 'Aperturas del asistente'], ['biblioteca', 'Biblioteca'], ['pdf', 'Libros PDF abiertos'],
    ['buscar', 'Búsquedas en libros'], ['test', 'Test'], ['examen', 'Exámenes terminados'], ['paso', 'Paso a paso'],
    ['videoteca', 'Videoteca'], ['youtube', 'Salidas a YouTube'], ['capacitacion', 'Capacitación'], ['ajustes', 'Ajustes'], ['whatsapp', '«¿No era lo que buscaba?»'],
  ];
  const PLATAFORMAS = [['android', 'Android'], ['ios', 'iPhone / iPad'], ['pc', 'Computadora']];
  const RANGOS = [[7, '7 días'], [30, '30 días'], [90, '90 días'], [0, 'Todo']];

  let R = null;                                   // raíz montada
  const P = { pest: 'tablero', rango: 30, barras: 'semana', datos: null, cargando: false, error: '', rol: '', filtro: 'todos', q: '', limite: 60 };

  // ---------- Datos ----------
  async function cargar() {
    P.cargando = true; P.error = ''; pintar();
    try {
      const s = await E.sesionPanel();
      if (!s) { P.error = 'sesion'; P.cargando = false; return pintar(); }
      P.rol = s.rol;
      if (s.demo) {
        const [deptos, claves] = await Promise.all([E.cargarDeptos(), fetch('data/claves.json').then(r => r.json())]);
        P.datos = { ...datosDemo(deptos, claves), deptos, claves, cuando: new Date(), demo: true };
        P.cargando = false; return pintar();
      }
      const [disp, uso, deptos] = await Promise.all([E.consultar(s, 'dispositivos'), E.consultar(s, 'uso', ['fecha', 'GREATER_THAN_OR_EQUAL', hace(400)]), E.cargarDeptos()]);
      const datos = { disp, uso, deptos, cuando: new Date() };
      if (s.rol === 'admin') {
        const [canjes, claves] = await Promise.all([E.consultar(s, 'canjes'), fetch('data/claves.json').then(r => r.json())]);
        datos.canjes = canjes; datos.claves = claves;
      }
      P.datos = datos;
    } catch (e) {
      P.error = e.status === 403 || e.status === 401 ? 'permiso' : (navigator.onLine ? 'red' : 'sin-internet');
    }
    P.cargando = false; pintar();
  }

  // Datos de EJEMPLO (inventados) para el modo demostración. Siempre los mismos, para que se puedan comparar.
  function datosDemo(deptos, claves) {
    let s = 20261; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const pick = (pares) => { let x = rnd() * pares.reduce((n, p) => n + p[1], 0); for (const [v, w] of pares) { if ((x -= w) < 0) return v; } return pares[0][0]; };
    const peso = { 'San Salvador': 30, 'La Libertad': 14, 'Santa Ana': 10, 'San Miguel': 9, 'Sonsonate': 6, 'Usulután': 5 };
    const DEP = [...deptos.map(d => [d.n, peso[d.n] || 3]), ['', 12], ['FUERA', 2]];
    const disp = [], uso = [], canjes = [];
    for (let i = 0; i < 240; i++) {
      const uid = 'demo' + i, d = pick(DEP), plat = pick([['android', 72], ['ios', 18], ['pc', 10]]);
      const inicio = Math.floor(Math.pow(rnd(), 0.7) * 95), depto = d === 'FUERA' ? '' : d, pais = d === 'FUERA' ? 'otro' : d ? 'SV' : '';
      let ultimo = hace(inicio);
      for (let k = inicio; k >= 0; k--) {
        if (rnd() >= 0.16 + (k < 10 ? 0.4 * rnd() : 0)) continue;
        const c = (m) => Math.floor(rnd() * m); ultimo = hace(k);
        uso.push({ uid, fecha: hace(k), depto, plataforma: plat, visitas: 1 + c(3), consultas: c(9), asistente: c(4), biblioteca: c(4), pdf: c(3), buscar: c(2), test: c(3), examen: c(2), paso: c(4), videoteca: c(2), youtube: c(2), capacitacion: c(2), ajustes: c(2), whatsapp: rnd() < .08 ? 1 : 0 });
      }
      disp.push({ id: uid, plataforma: plat, instalada: rnd() < 0.6, depto, pais, version: '1.0', creado: hace(inicio), ultimo });
      if (rnd() < 0.9) canjes.push({ id: uid, clave: claves[Math.floor(rnd() * Math.min(claves.length, 350))], fecha: hace(inicio) });
    }
    return { disp, uso, canjes };
  }

  function resumen() {
    const { disp, uso } = P.datos;
    const desde = P.rango ? hace(P.rango - 1) : '0000';
    const enRango = uso.filter(u => u.fecha >= desde);
    const tot = {}; SECCIONES.forEach(([k]) => { tot[k] = 0; }); tot.visitas = 0;
    const activos = new Set(), porDepto = {}, uidDepto = {};
    enRango.forEach(u => {
      tot.visitas += u.visitas || 0; SECCIONES.forEach(([k]) => { tot[k] += u[k] || 0; });
      activos.add(u.uid); uidDepto[u.uid] = u.depto || uidDepto[u.uid] || '';
    });
    const mapaDisp = Object.fromEntries(disp.map(d => [d.id, d]));
    activos.forEach(uid => { const d = (mapaDisp[uid] && mapaDisp[uid].pais === 'otro') ? '__fuera' : (uidDepto[uid] || (mapaDisp[uid] && mapaDisp[uid].depto) || '__sin'); porDepto[d] = (porDepto[d] || 0) + 1; });
    const plat = {}; disp.forEach(d => { if (!P.rango || d.ultimo >= desde) plat[d.plataforma] = (plat[d.plataforma] || 0) + 1; });
    // Consultas por semana (12) o por mes (12), siempre hasta hoy
    const serie = [];
    if (P.barras === 'semana') {
      const l0 = deISO(lunes(iso(new Date())));
      for (let i = 11; i >= 0; i--) { const d = new Date(l0); d.setDate(d.getDate() - 7 * i); serie.push({ k: iso(d), et: d.getDate() + ' ' + MESES[d.getMonth()], v: 0 }); }
      const idx = Object.fromEntries(serie.map((x, i) => [x.k, i]));
      uso.forEach(u => { const i = idx[lunes(u.fecha)]; if (i != null) serie[i].v += u.consultas || 0; });
    } else {
      const h = new Date();
      for (let i = 11; i >= 0; i--) { const d = new Date(h.getFullYear(), h.getMonth() - i, 1); serie.push({ k: iso(d).slice(0, 7), et: MESES[d.getMonth()] + (d.getMonth() === 0 || i === 11 ? ' ' + String(d.getFullYear()).slice(2) : ''), v: 0 }); }
      const idx = Object.fromEntries(serie.map((x, i) => [x.k, i]));
      uso.forEach(u => { const i = idx[u.fecha.slice(0, 7)]; if (i != null) serie[i].v += u.consultas || 0; });
    }
    const semana = uso.filter(u => u.fecha >= hace(6)).reduce((n, u) => n + (u.consultas || 0), 0);
    const mes = uso.filter(u => u.fecha >= hace(29)).reduce((n, u) => n + (u.consultas || 0), 0);
    return {
      equipos: disp.length, instaladas: disp.filter(d => d.instalada).length, nuevos: disp.filter(d => d.creado >= desde).length,
      activos: activos.size, tot, porDepto, plat, serie, semana, mes,
    };
  }

  // ---------- Gráficas ----------
  const ancho = () => Math.max(280, Math.min(((R && R.clientWidth) || 640) - 30, 1000));
  const fechaCorta = (f) => { if (!f) return ''; const d = deISO(f); return d.getDate() + ' ' + MESES[d.getMonth()] + ' ' + d.getFullYear(); };
  function barrasVerticales(serie, titulo) {
    const W = ancho(), H = 220, iz = 40, ab = 28, ar = 12, de = 8;
    const max = Math.max(1, ...serie.map(s => s.v)), paso = Math.pow(10, Math.floor(Math.log10(max)));
    const tope = Math.ceil(max / paso) * paso || 1;
    const bw = (W - iz - de) / serie.length, g = 2;
    const y = (v) => H - ab - (H - ab - ar) * v / tope;
    const lineas = [0, .5, 1].map(f => `<line x1="${iz}" x2="${W - de}" y1="${y(tope * f)}" y2="${y(tope * f)}" class="pv-grid"/><text x="${iz - 6}" y="${y(tope * f) + 4}" class="pv-eje" text-anchor="end">${num(Math.round(tope * f))}</text>`).join('');
    const barras = serie.map((s, i) => {
      const x = iz + i * bw + g, w = bw - 2 * g, h = H - ab - y(s.v), r = Math.min(4, w / 2, h);
      const camino = h <= 0 ? '' : `M${x},${H - ab} V${y(s.v) + r} Q${x},${y(s.v)} ${x + r},${y(s.v)} H${x + w - r} Q${x + w},${y(s.v)} ${x + w},${y(s.v) + r} V${H - ab} Z`;
      return `<g class="pv-hit" data-tip="${esc(s.et)}: ${num(s.v)} consultas"><rect x="${iz + i * bw}" y="${ar}" width="${bw}" height="${H - ab - ar}" fill="transparent"/>${camino ? `<path d="${camino}" class="pv-barra"/>` : ''}
        ${(W >= 560 || i % 2 === serie.length % 2) ? `<text x="${x + w / 2}" y="${H - 9}" class="pv-eje" text-anchor="middle">${esc(s.et)}</text>` : ''}</g>`;
    }).join('');
    return `<svg viewBox="0 0 ${W} ${H}" class="pv-svg" role="img" aria-label="${esc(titulo)}">${lineas}${barras}<line x1="${iz}" x2="${W - de}" y1="${H - ab}" y2="${H - ab}" class="pv-base"/></svg>`;
  }
  function barrasHorizontales(filas) {
    const max = Math.max(1, ...filas.map(f => f[2]));
    return `<div class="pv-hbar">${filas.map(([k, n, v]) => `<div class="pv-hfila" data-tip="${esc(n)}: ${num(v)}"><span class="pv-hnom">${esc(n)}</span>
      <span class="pv-hpista"><i style="width:${(v / max * 100).toFixed(1)}%"></i></span><b>${num(v)}</b></div>`).join('')}</div>`;
  }
  function dona(partes) {
    const total = partes.reduce((n, p) => n + p.v, 0);
    if (!total) return '<p class="pv-vacio">Todavía no hay equipos en este período.</p>';
    const R0 = 70, r0 = 44, C = 90; let a = -Math.PI / 2;
    const arcos = partes.filter(p => p.v).map(p => {
      const ang = p.v / total * Math.PI * 2, a2 = a + ang, grande = ang > Math.PI ? 1 : 0;
      const pt = (rad, t) => `${(C + rad * Math.cos(t)).toFixed(2)},${(C + rad * Math.sin(t)).toFixed(2)}`;
      const d = ang >= Math.PI * 2 - 1e-6
        ? `M${C},${C - R0} A${R0},${R0} 0 1 1 ${C - .01},${C - R0} L${C - .01},${C - r0} A${r0},${r0} 0 1 0 ${C},${C - r0} Z`
        : `M${pt(R0, a)} A${R0},${R0} 0 ${grande} 1 ${pt(R0, a2)} L${pt(r0, a2)} A${r0},${r0} 0 ${grande} 0 ${pt(r0, a)} Z`;
      a = a2;
      return `<path d="${d}" class="pv-seg ${p.cls}" data-tip="${esc(p.n)}: ${num(p.v)} (${Math.round(p.v / total * 100)} %)"/>`;
    }).join('');
    return `<div class="pv-dona"><svg viewBox="0 0 180 180" role="img" aria-label="Equipos por tipo">${arcos}<text x="90" y="88" text-anchor="middle" class="pv-dtot">${num(total)}</text><text x="90" y="106" text-anchor="middle" class="pv-eje">equipos</text></svg>
      <ul class="pv-leyenda">${partes.map(p => `<li><i class="${p.cls}"></i>${esc(p.n)}<b>${num(p.v)}</b><small>${Math.round(p.v / total * 100)} %</small></li>`).join('')}</ul></div>`;
  }
  function mapa(deptos, porDepto) {
    const lon0 = -90.15, lon1 = -87.65, lat0 = 13.1, lat1 = 14.47, k = Math.cos(13.75 * Math.PI / 180);
    const W = Math.min(ancho(), 760), H = Math.round(W * (lat1 - lat0) / ((lon1 - lon0) * k));
    const X = (lo) => ((lo - lon0) / (lon1 - lon0) * W).toFixed(1), Y = (la) => ((lat1 - la) / (lat1 - lat0) * H).toFixed(1);
    const max = Math.max(1, ...deptos.map(d => porDepto[d.n] || 0));
    const formas = deptos.map(d => `<path d="${d.p.map(a => 'M' + a.map(([lo, la]) => X(lo) + ',' + Y(la)).join('L') + 'Z').join('')}" class="pv-depto" data-tip="${esc(d.n)}: ${num(porDepto[d.n] || 0)} equipos activos"/>`).join('');
    const puntos = deptos.filter(d => porDepto[d.n]).map(d => {
      const v = porDepto[d.n], r = (W < 500 ? 7 : 8) + (W < 500 ? 11 : 16) * Math.sqrt(v / max);
      return `<g data-tip="${esc(d.n)}: ${num(v)} equipos activos"><circle cx="${X(d.c[0])}" cy="${Y(d.c[1])}" r="${r.toFixed(1)}" class="pv-punto"/><text x="${X(d.c[0])}" y="${(+Y(d.c[1]) + 4).toFixed(1)}" text-anchor="middle" class="pv-pnum">${v > 999 ? Math.round(v / 1000) + 'k' : v}</text></g>`;
    }).join('');
    return `<svg viewBox="0 0 ${W} ${H}" class="pv-svg pv-mapa" role="img" aria-label="Equipos activos por departamento">${formas}${puntos}</svg>`;
  }

  // ---------- Vistas ----------
  function htmlTablero() {
    const r = resumen();
    const tile = (n, v, sub) => `<div class="tarjeta pv-tile"><small>${esc(n)}</small><b>${num(v)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</div>`;
    const etRango = P.rango ? 'últimos ' + P.rango + ' días' : 'desde el inicio';
    const sec = SECCIONES.map(([k, n]) => [k, n, r.tot[k]]).sort((a, b) => b[2] - a[2]);
    const sinUbic = r.porDepto.__sin || 0, fuera = r.porDepto.__fuera || 0;
    const filasDep = r.datosDep = P.datos.deptos.map(d => [d.n, r.porDepto[d.n] || 0]).sort((a, b) => b[1] - a[1]);
    const plat = PLATAFORMAS.map(([k, n], i) => ({ n, v: r.plat[k] || 0, cls: 'pv-c' + (i + 1) }));
    const otros = Object.entries(r.plat).filter(([k]) => !PLATAFORMAS.some(p => p[0] === k)).reduce((n, [, v]) => n + v, 0);
    if (otros) plat.push({ n: 'Otros', v: otros, cls: 'pv-c0' });
    return `
      <div class="pv-filtros"><div class="seg pv-seg">${RANGOS.map(([d, n]) => `<button class="${P.rango === d ? 'on' : ''}" data-p="rango" data-v="${d}">${n}</button>`).join('')}</div>
        <button class="btn btn-o pv-recargar" data-p="recargar">Actualizar</button></div>
      <p class="mini pv-nota">Datos de ${etRango}. Actualizado a las ${P.datos.cuando.toLocaleTimeString('es-SV', { hour: '2-digit', minute: '2-digit', hour12: false })}. Los equipos sin internet envían sus datos cuando se conectan.</p>
      <div class="pv-tiles">
        ${tile('Equipos registrados', r.equipos, num(r.nuevos) + ' nuevos en el período')}
        ${tile('App instalada', r.instaladas, r.equipos ? Math.round(r.instaladas / r.equipos * 100) + ' % de los equipos' : '')}
        ${tile('Equipos activos', r.activos, etRango)}
        ${tile('Visitas', r.tot.visitas, 'veces que se abrió la app')}
        ${tile('Consultas esta semana', r.semana, 'últimos 7 días')}
        ${tile('Consultas este mes', r.mes, 'últimos 30 días')}
      </div>
      <div class="pv-grid2">
        <section class="tarjeta pv-caja pv-ancha"><div class="pv-cab"><h3>Consultas al asistente</h3>
          <div class="seg pv-seg pv-mini"><button class="${P.barras === 'semana' ? 'on' : ''}" data-p="barras" data-v="semana">Por semana</button><button class="${P.barras === 'mes' ? 'on' : ''}" data-p="barras" data-v="mes">Por mes</button></div></div>
          ${barrasVerticales(r.serie, 'Consultas por ' + P.barras)}
          <details class="pv-tabla"><summary>Ver como tabla</summary><table><tr><th>${P.barras === 'semana' ? 'Semana del' : 'Mes'}</th><th>Consultas</th></tr>${r.serie.map(s => `<tr><td>${esc(s.et)}</td><td>${num(s.v)}</td></tr>`).join('')}</table></details></section>
        <section class="tarjeta pv-caja"><div class="pv-cab"><h3>Toques por sección</h3></div>${barrasHorizontales(sec)}</section>
        <section class="tarjeta pv-caja"><div class="pv-cab"><h3>Tipo de equipo</h3></div>${dona(plat)}</section>
        <section class="tarjeta pv-caja pv-ancha"><div class="pv-cab"><h3>¿Desde dónde se usa?</h3><small class="mini">Equipos activos por departamento</small></div>
          ${mapa(P.datos.deptos, r.porDepto)}
          <p class="mini pv-nota">Sin ubicación (no dieron permiso): <b>${num(sinUbic)}</b> · Fuera de El Salvador: <b>${num(fuera)}</b>. La app solo envía el departamento, nunca la ubicación exacta.</p>
          <details class="pv-tabla"><summary>Ver como tabla</summary><table><tr><th>Departamento</th><th>Equipos activos</th></tr>${filasDep.map(([n, v]) => `<tr><td>${esc(n)}</td><td>${num(v)}</td></tr>`).join('')}<tr><td>Sin ubicación</td><td>${num(sinUbic)}</td></tr><tr><td>Fuera de El Salvador</td><td>${num(fuera)}</td></tr></table></details></section>
      </div>`;
  }

  function filasCodigos() {
    const { claves, canjes } = P.datos;
    const por = {};
    canjes.forEach(c => { const x = por[c.clave] || (por[c.clave] = { equipos: 0, fecha: c.fecha }); x.equipos++; if (c.fecha < x.fecha) x.fecha = c.fecha; });
    return claves.map((h, i) => ({ n: i + 1, h, ...(por[h] || { equipos: 0, fecha: '' }) }));
  }
  function htmlCodigos() {
    const todas = filasCodigos();
    const canj = todas.filter(f => f.equipos).length;
    const q = P.q.trim().replace(/^#/, '').toLowerCase();
    let ls = todas.filter(f => P.filtro === 'todos' || (P.filtro === 'canjeados' ? f.equipos : !f.equipos));
    if (q) ls = ls.filter(f => /^\d{1,5}$/.test(q) ? String(f.n) === q : f.h.startsWith(q));
    const compartidos = todas.filter(f => f.equipos > 1).length;
    return `
      <div class="pv-tiles pv-tiles3">
        <div class="tarjeta pv-tile"><small>Códigos en total</small><b>${num(todas.length)}</b></div>
        <div class="tarjeta pv-tile"><small>Canjeados</small><b>${num(canj)}</b><span>${todas.length ? Math.round(canj / todas.length * 100) : 0} %</span></div>
        <div class="tarjeta pv-tile"><small>Libres</small><b>${num(todas.length - canj)}</b><span>se pueden entregar</span></div>
      </div>
      ${compartidos ? `<div class="tarjeta pv-aviso">${num(compartidos)} código(s) se activaron en más de un equipo. Puede ser la misma persona con dos equipos, o un código compartido.</div>` : ''}
      <div class="pv-filtros"><div class="seg pv-seg">${[['todos', 'Todos'], ['canjeados', 'Canjeados'], ['libres', 'Libres']].map(([k, n]) => `<button class="${P.filtro === k ? 'on' : ''}" data-p="filtro" data-v="${k}">${n}</button>`).join('')}</div>
        <button class="btn btn-o pv-recargar" data-p="csv">Descargar lista</button></div>
      <form class="tarjeta pv-comprobar" data-form="comprobar"><b>Comprobar un código</b><small class="mini">Escriba el código completo para ver si ya fue canjeado. No se guarda.</small>
        <div class="pv-acceso"><label class="campo"><input name="codigo" autocomplete="off" placeholder="Código de activación" maxlength="128"></label><button class="btn btn-p">Comprobar</button></div>
        ${P.comp ? `<div class="pv-comp ${P.comp.cls}">${esc(P.comp.txt)}</div>` : ''}</form>
      <label class="buscador pv-buscar"><input id="pvQ" placeholder="Buscar por número (ej. 25) o por la huella (6 letras o más)" value="${esc(P.q)}"></label>
      <p class="mini pv-nota">${num(ls.length)} códigos. Cada código aparece con su número de orden en la lista de códigos y el inicio de su huella cifrada; los códigos nunca se muestran completos. Un código cuenta como canjeado cuando el equipo que lo activó se conecta a internet.</p>
      <div class="tarjeta pv-lista">${ls.slice(0, P.limite).map(f => `<div class="pv-cod"><span class="pv-cnum">#${f.n}</span><code>${f.h.slice(0, 10)}…</code>
        ${f.equipos ? `<span class="pv-est si">Canjeado</span><small>${f.equipos > 1 ? f.equipos + ' equipos · ' : ''}desde ${esc(fechaCorta(f.fecha))}</small>` : '<span class="pv-est no">Libre</span><small></small>'}</div>`).join('') || '<p class="pv-vacio">No hay códigos con ese filtro.</p>'}</div>
      ${ls.length > P.limite ? `<button class="btn btn-o btn-full" data-p="mas">Ver ${Math.min(60, ls.length - P.limite)} más</button>` : ''}`;
  }
  function descargarCSV() {
    const filas = [['numero', 'huella', 'estado', 'equipos', 'primer_canje'], ...filasCodigos().map(f => [f.n, f.h, f.equipos ? 'canjeado' : 'libre', f.equipos, f.fecha])];
    const b = new Blob(['\ufeff' + filas.map(f => f.join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'codigos_asistente_electoral.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  function htmlError() {
    const msg = {
      sesion: 'Su sesión del panel terminó. Ingrese de nuevo su código de administrador o coordinador.',
      permiso: 'Este código ya no tiene acceso al panel. Ingrese otro código o consulte con el administrador.',
      red: 'No se pudo conectar con la base de datos. Intente de nuevo en unos minutos.',
      'sin-internet': 'El panel necesita internet. Conéctese y toque «Actualizar».',
    }[P.error];
    const pideCodigo = P.error === 'sesion' || P.error === 'permiso';
    return `<div class="tarjeta pv-caja pv-errorcaja"><p>${esc(msg)}</p>
      ${pideCodigo ? `<form class="pv-acceso" data-form="panel"><label class="campo"><input name="codigo" autocomplete="off" placeholder="Código del panel" maxlength="128"></label><button class="btn btn-p">Entrar</button></form><p class="mini" id="pvMsg"></p>` : `<button class="btn btn-p" data-p="recargar">Actualizar</button>`}</div>`;
  }

  function pintar() {
    if (!R || !R.isConnected) return;
    const esAdmin = P.rol === 'admin' || E.rolPanel() === 'admin';
    if (!esAdmin && P.pest === 'codigos') P.pest = 'tablero';
    const rolTxt = (P.rol || E.rolPanel()) === 'admin' ? 'Administrador' : 'Coordinador';
    R.innerHTML = `<div class="etq-sup">PANEL · ${rolTxt.toUpperCase()}</div><div class="pv-top"><div class="h1">Panel</div>
        <button class="pv-salir" data-p="salir">Cerrar sesión del panel</button></div>
      ${P.datos && P.datos.demo ? '<div class="tarjeta pv-aviso pv-demo"><b>Modo demostración.</b> Los números, el mapa y los canjes son DATOS DE EJEMPLO inventados, solo para ver cómo se verá el panel. Los datos reales aparecerán cuando se conecte Firebase.</div>' : ''}
      ${esAdmin ? `<div class="seg pv-pest"><button class="${P.pest === 'tablero' ? 'on' : ''}" data-p="pest" data-v="tablero">Tablero</button><button class="${P.pest === 'codigos' ? 'on' : ''}" data-p="pest" data-v="codigos">Códigos</button></div>` : ''}
      ${P.error ? htmlError() : P.cargando || !P.datos ? '<div class="pv-cargando"><div class="spinner"></div><p class="mini">Cargando datos…</p></div>' : P.pest === 'codigos' ? htmlCodigos() : htmlTablero()}`;
  }

  // ---------- Eventos ----------
  let tip = null;
  function mostrarTip(el, x, y) {
    if (!tip) { tip = document.createElement('div'); tip.className = 'pv-tip'; document.body.appendChild(tip); }
    tip.textContent = el.dataset.tip; tip.style.display = 'block';
    const w = tip.offsetWidth; tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, x - w / 2)) + 'px'; tip.style.top = Math.max(8, y - 44) + 'px';
  }
  const ocultarTip = () => { if (tip) tip.style.display = 'none'; };
  function enlazar(raiz) {
    raiz.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-p]');
      const t = e.target.closest('[data-tip]');
      if (t && !b) { const r = t.getBoundingClientRect(); mostrarTip(t, e.clientX || r.left + r.width / 2, e.clientY || r.top); return; }
      if (!b) return;
      const a = b.dataset.p, v = b.dataset.v;
      if (a === 'rango') { P.rango = +v; pintar(); }
      else if (a === 'barras') { P.barras = v; pintar(); }
      else if (a === 'pest') { P.comp = null; P.pest = v; P.limite = 60; pintar(); }
      else if (a === 'filtro') { P.filtro = v; P.limite = 60; pintar(); }
      else if (a === 'mas') { P.limite += 60; pintar(); }
      else if (a === 'csv') descargarCSV();
      else if (a === 'recargar') cargar();
      else if (a === 'salir') { E.salirPanel(); P.datos = null; window.dispatchEvent(new CustomEvent('aesv-panel-salir')); }
    });
    raiz.addEventListener('pointermove', (e) => { const t = e.target.closest('[data-tip]'); if (t && e.pointerType === 'mouse') mostrarTip(t, e.clientX, e.clientY); else if (e.pointerType === 'mouse') ocultarTip(); });
    raiz.addEventListener('pointerleave', ocultarTip);
    raiz.addEventListener('input', (e) => {
      if (e.target.id !== 'pvQ') return;
      P.q = e.target.value; P.limite = 60;
      const pos = e.target.selectionStart; pintar();
      const n = document.getElementById('pvQ'); if (n) { n.focus(); n.setSelectionRange(pos, pos); }
    });
    raiz.addEventListener('submit', async (e) => {
      if (e.target.dataset.form === 'comprobar') {
        e.preventDefault();
        const c = e.target.codigo.value.trim().toUpperCase(); if (!c) return;
        const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(c));
        const h = [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
        const f = filasCodigos().find(x => x.h === h);
        P.comp = !f ? { cls: 'mal', txt: 'Ese código no está en la lista de códigos de la app.' }
          : f.equipos ? { cls: 'si', txt: `Código #${f.n}: CANJEADO${f.equipos > 1 ? ' en ' + f.equipos + ' equipos' : ''}, desde el ${fechaCorta(f.fecha)}.` }
          : { cls: 'no', txt: `Código #${f.n}: LIBRE. Todavía no se ha activado en ningún equipo conectado a internet.` };
        pintar(); return;
      }
      if (e.target.dataset.form !== 'panel') return;
      e.preventDefault();
      const codigo = e.target.codigo.value.trim().toUpperCase(), m = document.getElementById('pvMsg');
      if (!codigo) return;
      try {
        const rol = await E.accesoPanel(codigo);
        if (rol) { P.rol = rol; P.error = ''; cargar(); } else if (m) m.textContent = 'El código no es válido para el panel.';
      } catch (err) { if (m) m.textContent = err.sinInternet ? 'Necesita internet para entrar al panel.' : 'No se pudo conectar. Intente de nuevo.'; }
    });
  }
  document.addEventListener('scroll', ocultarTip, true);
  let anchoPrevio = 0, tRes = null;
  window.addEventListener('resize', () => { clearTimeout(tRes); tRes = setTimeout(() => { if (R && R.isConnected && P.datos && Math.abs(R.clientWidth - anchoPrevio) > 40) { anchoPrevio = R.clientWidth; pintar(); } }, 250); });

  window.Panel = {
    montar(el) {
      const nuevo = R !== el; R = el;
      if (nuevo) enlazar(el);
      if (!P.datos && !P.cargando) cargar(); else pintar();
    },
    reiniciar() { P.datos = null; P.error = ''; P.pest = 'tablero'; },
  };
})();
