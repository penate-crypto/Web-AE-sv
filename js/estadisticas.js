/* Asistente Electoral SV — estadísticas anónimas y conexión con Firebase.
   - Sin internet: solo suma contadores en este navegador.
   - Con internet: envía los totales del día a Firestore (una cuenta anónima por equipo).
   - Nunca envía el texto de las consultas, nombres, teléfonos ni la ubicación exacta:
     del GPS solo se calcula el departamento, aquí mismo, y las coordenadas se descartan.
   Usa la API REST de Firebase (sin librerías externas). */
(function () {
  'use strict';
  const CFG = window.AESV_FIREBASE || {};
  const activo = () => !!(CFG.apiKey && CFG.projectId);
  const EMU = CFG.emulador || null;          // solo para pruebas locales
  const AUTH = (EMU ? EMU.auth + '/' : 'https://') + 'identitytoolkit.googleapis.com/v1';
  const TOKEN = (EMU ? EMU.auth + '/' : 'https://') + 'securetoken.googleapis.com/v1/token';
  const FS = () => (EMU ? EMU.firestore : 'https://firestore.googleapis.com') + '/v1/projects/' + CFG.projectId + '/databases/(default)/documents';
  const VERSION_APP = '1.0';
  const DOMINIO_PANEL = 'panel.aesv.app';    // correo interno de las cuentas del panel (no recibe correos)

  const ls = {
    get(k, d) { try { const v = localStorage.getItem('aesv_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('aesv_' + k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem('aesv_' + k); } catch (e) {} },
  };
  const hoy = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  async function sha256(t) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  }

  // ---------- Firebase por REST ----------
  async function post(url, body, form) {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json' },
      body: form ? new URLSearchParams(body) : JSON.stringify(body),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error((j.error && j.error.message) || ('HTTP ' + r.status)); e.status = r.status; throw e; }
    return j;
  }
  function guardarSesion(clave, j) {
    const s = {
      idToken: j.idToken || j.id_token, refreshToken: j.refreshToken || j.refresh_token, uid: j.localId || j.user_id,
      exp: Date.now() + (+(j.expiresIn || j.expires_in) || 3600) * 1000 - 60000,
    };
    ls.set(clave, s); return s;
  }
  async function sesion(clave) {
    const s = ls.get(clave, null);
    if (!s || !s.refreshToken) return null;
    if (Date.now() < s.exp) return s;
    const j = await post(TOKEN + '?key=' + CFG.apiKey, { grant_type: 'refresh_token', refresh_token: s.refreshToken }, true);
    return guardarSesion(clave, j);
  }
  async function anonimo() {
    let s = null;
    try { s = await sesion('fbAnon'); } catch (e) { if (e.status >= 400 && e.status < 500) ls.del('fbAnon'); else throw e; }
    if (s) return s;
    return guardarSesion('fbAnon', await post(AUTH + '/accounts:signUp?key=' + CFG.apiKey, { returnSecureToken: true }));
  }
  function datosToken(idToken) {
    try {
      const p = idToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(decodeURIComponent(escape(atob(p + '==='.slice((p.length + 3) % 4)))));
    } catch (e) { return {}; }
  }
  const enc = (v) => typeof v === 'boolean' ? { booleanValue: v } : Number.isInteger(v) ? { integerValue: String(v) } : typeof v === 'number' ? { doubleValue: v } : { stringValue: String(v) };
  const dec = (f) => {
    const o = {};
    for (const k in f || {}) {
      const x = f[k];
      o[k] = 'integerValue' in x ? +x.integerValue : 'doubleValue' in x ? x.doubleValue : 'booleanValue' in x ? x.booleanValue : 'stringValue' in x ? x.stringValue : null;
    }
    return o;
  };
  async function escribir(s, ruta, datos) {
    const r = await fetch(FS() + '/' + ruta, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + s.idToken },
      body: JSON.stringify({ fields: Object.fromEntries(Object.entries(datos).map(([k, v]) => [k, enc(v)])) }),
    });
    if (!r.ok) { const e = new Error('No se pudo guardar (' + r.status + ')'); e.status = r.status; throw e; }
  }
  async function consultar(s, coleccion, filtro) {
    const q = { structuredQuery: { from: [{ collectionId: coleccion }] } };
    if (filtro) q.structuredQuery.where = { fieldFilter: { field: { fieldPath: filtro[0] }, op: filtro[1], value: enc(filtro[2]) } };
    const r = await fetch(FS() + ':runQuery', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + s.idToken }, body: JSON.stringify(q),
    });
    if (!r.ok) { const e = new Error('Consulta rechazada (' + r.status + ')'); e.status = r.status; throw e; }
    return (await r.json()).filter(x => x.document).map(x => ({ id: x.document.name.split('/').pop(), ...dec(x.document.fields) }));
  }

  // ---------- Perfil del equipo (sin datos personales) ----------
  const ua = navigator.userAgent;
  const plataforma = /android/i.test(ua) ? 'android'
    : (/iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) ? 'ios'
    : /windows|macintosh|linux|cros/i.test(ua) ? 'pc' : 'otro';
  const instalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const perfil = () => ({ plataforma, instalada: instalada(), depto: ls.get('depto', ''), pais: ls.get('pais', ''), version: VERSION_APP });

  // ---------- Contadores del día ----------
  const CONTADORES = ['visitas', 'consultas', 'asistente', 'biblioteca', 'pdf', 'buscar', 'test', 'examen', 'paso', 'videoteca', 'youtube', 'capacitacion', 'ajustes', 'whatsapp'];
  let temporizador = null;
  function sumar(c, n) {
    if (!CONTADORES.includes(c)) return;
    if (!ls.get('estCreado', '')) ls.set('estCreado', hoy());
    const f = hoy(), dias = ls.get('estDias', {});
    dias[f] = dias[f] || {}; dias[f][c] = Math.min(100000, (dias[f][c] || 0) + (n || 1));
    // Guarda solo los últimos 60 días
    const lim = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10);
    Object.keys(dias).forEach(k => { if (k < lim) delete dias[k]; });
    ls.set('estDias', dias);
    const sucios = ls.get('estSucio', []); if (!sucios.includes(f)) { sucios.push(f); ls.set('estSucio', sucios); }
    clearTimeout(temporizador); temporizador = setTimeout(enviar, 5000);
  }
  function registrarClave(hash) { ls.set('claveHash', hash); ls.set('claveFecha', hoy()); ls.del('canjeEnviado'); }

  let enviando = false;
  async function enviar() {
    if (!activo() || enviando || !navigator.onLine) return;
    enviando = true;
    try {
      const s = await anonimo(), p = perfil(), f = hoy();
      const firma = JSON.stringify(p) + f;
      if (ls.get('estFirma', '') !== firma) {
        await escribir(s, 'dispositivos/' + s.uid, { ...p, creado: ls.get('estCreado', f), ultimo: f });
        ls.set('estFirma', firma);
      }
      const clave = ls.get('claveHash', '');
      if (clave && !ls.get('canjeEnviado', false)) {
        await escribir(s, 'canjes/' + s.uid, { clave, fecha: ls.get('claveFecha', f) });
        ls.set('canjeEnviado', true);
      }
      for (const dia of ls.get('estSucio', [])) {
        const datos = ls.get('estDias', {})[dia];
        if (datos) {
          const foto = JSON.stringify(datos);
          await escribir(s, 'uso/' + s.uid + '_' + dia, { uid: s.uid, fecha: dia, depto: p.depto, plataforma: p.plataforma, ...datos });
          if (JSON.stringify(ls.get('estDias', {})[dia]) !== foto) continue;   // cambió mientras se enviaba: queda pendiente
        }
        ls.set('estSucio', ls.get('estSucio', []).filter(x => x !== dia));
      }
    } catch (e) { /* sin conexión o Firebase no disponible: se reintenta más tarde */ }
    finally { enviando = false; }
  }
  window.addEventListener('online', () => setTimeout(enviar, 1500));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') enviar(); });

  // ---------- Ubicación: solo el departamento ----------
  let DEPTOS = null;
  const cargarDeptos = async () => DEPTOS || (DEPTOS = (await fetch('data/departamentos_sv.json').then(r => r.json())).departamentos);
  function dentro(x, y, anillo) {
    let si = false;
    for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
      const [xi, yi] = anillo[i], [xj, yj] = anillo[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) si = !si;
    }
    return si;
  }
  async function departamentoDe(lon, lat) {
    const ds = await cargarDeptos();
    const d = ds.find(d => d.p.some(a => dentro(lon, lat, a)));
    if (d) return { depto: d.n, pais: 'SV' };
    // En la costa o en la frontera el mapa simplificado puede quedar corto: el más cercano si está muy cerca del país
    if (lon > -90.3 && lon < -87.5 && lat > 12.9 && lat < 14.6) {
      const c = ds.map(d => [d, (d.c[0] - lon) ** 2 + (d.c[1] - lat) ** 2]).sort((a, b) => a[1] - b[1])[0][0];
      return { depto: c.n, pais: 'SV' };
    }
    return { depto: '', pais: 'otro' };
  }
  function pedirUbicacion() {
    return new Promise((ok) => {
      if (!navigator.geolocation) return ok(false);
      navigator.geolocation.getCurrentPosition(async (pos) => {
        const r = await departamentoDe(pos.coords.longitude, pos.coords.latitude);   // las coordenadas no se guardan
        ls.set('depto', r.depto); ls.set('pais', r.pais); ls.set('ubicFecha', hoy()); ls.set('ubicPermiso', 'si');
        enviar(); ok(true);
      }, () => { ls.set('ubicPermiso', 'no'); ok(false); }, { enableHighAccuracy: false, timeout: 20000, maximumAge: 7 * 864e5 });
    });
  }
  // Si ya dio permiso, se actualiza el departamento una vez al mes sin preguntar
  async function refrescarUbicacion() {
    if (ls.get('ubicPermiso', '') !== 'si' || !navigator.permissions) return;
    const viejo = ls.get('ubicFecha', '') < new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
    try { const p = await navigator.permissions.query({ name: 'geolocation' }); if (p.state === 'granted' && viejo) pedirUbicacion(); } catch (e) {}
  }

  // ---------- Acceso de administradores y coordinadores ----------
  // El código se convierte en una cuenta de Firebase: correo interno derivado del código y el código como contraseña.
  // El rol (admin o coordinador) lo pone el script de herramientas/accesos y no se puede cambiar desde la app.
  const correoPanel = async (codigo) => 'p' + (await sha256('aesv-panel:' + codigo)).slice(0, 24) + '@' + DOMINIO_PANEL;
  // Modo demostración: sin Firebase conectado, los códigos de data/roles_demo.json abren el panel con datos de ejemplo.
  async function accesoDemo(codigo) {
    try {
      const r = (await fetch('data/roles_demo.json').then(x => x.json())).roles || {};
      const rol = r[await sha256('aesv-rol:' + codigo)];
      if (rol === 'admin' || rol === 'coordinador') { ls.set('panelRol', rol); ls.set('panelDemo', true); return rol; }
    } catch (e) {}
    return null;
  }
  const esDemo = () => !activo() && ls.get('panelDemo', false) === true;
  async function accesoPanel(codigo) {
    if (!activo()) return accesoDemo(codigo);
    if (!navigator.onLine) { const e = new Error('sin-internet'); e.sinInternet = true; throw e; }
    let s;
    try {
      s = guardarSesion('fbPanel', await post(AUTH + '/accounts:signInWithPassword?key=' + CFG.apiKey, { email: await correoPanel(codigo), password: codigo, returnSecureToken: true }));
    } catch (e) { if (e.status === 400) return null; throw e; }
    const rol = datosToken(s.idToken).rol;
    if (rol === 'admin' || rol === 'coordinador') { ls.set('panelRol', rol); return rol; }
    salirPanel(); return null;
  }
  async function sesionPanel() {
    if (esDemo()) return { demo: true, rol: ls.get('panelRol', '') };
    if (ls.get('panelDemo', false)) { salirPanel(); return null; }
    const s = await sesion('fbPanel');
    if (!s) return null;
    const rol = datosToken(s.idToken).rol;
    return rol === 'admin' || rol === 'coordinador' ? { ...s, rol } : null;
  }
  function salirPanel() { ls.del('fbPanel'); ls.del('panelRol'); ls.del('panelDemo'); }

  window.Estadisticas = {
    activo, sumar, enviar, registrarClave, pedirUbicacion, refrescarUbicacion, departamentoDe,
    accesoPanel, sesionPanel, salirPanel, rolPanel: () => (activo() && ls.get('panelDemo', false)) ? '' : ls.get('panelRol', ''), esDemo,
    consultar, cargarDeptos, correoPanel, CONTADORES,
  };
})();
