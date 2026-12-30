/* Asistente Electoral SV — versión web. Sin servidor: todo se guarda en este navegador. */
(function () {
  'use strict';
  const $app = document.getElementById('app');
  const D = {};                                   // datos cargados
  const LS = {
    get(k, d) { try { const v = localStorage.getItem('aesv_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('aesv_' + k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem('aesv_' + k); } catch (e) {} },
  };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- Íconos (Material) ----------
  const P = {
    menu: 'M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z',
    luna: 'M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36A5.39 5.39 0 0 1 12 3z',
    sol: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM2 13h2a1 1 0 0 0 0-2H2a1 1 0 0 0 0 2zm18 0h2a1 1 0 0 0 0-2h-2a1 1 0 0 0 0 2zM11 2v2a1 1 0 0 0 2 0V2a1 1 0 0 0-2 0zm0 18v2a1 1 0 0 0 2 0v-2a1 1 0 0 0-2 0zM5.99 4.58a1 1 0 0 0-1.41 1.41l1.06 1.06a1 1 0 0 0 1.41-1.41L5.99 4.58zm12.37 12.37a1 1 0 0 0-1.41 1.41l1.06 1.06a1 1 0 0 0 1.41-1.41l-1.06-1.06zm1.06-10.96a1 1 0 0 0-1.41-1.41l-1.06 1.06a1 1 0 0 0 1.41 1.41l1.06-1.06zM7.05 18.36a1 1 0 0 0-1.41-1.41l-1.06 1.06a1 1 0 0 0 1.41 1.41l1.06-1.06z',
    recargar: 'M17.65 6.35A7.96 7.96 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z',
    libro: 'M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1zm0 13.5c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.15.65-5.5 1.5V8c1.35-.85 3.8-1.5 5.5-1.5 1.2 0 2.4.15 3.5.5v11.5z',
    test: 'M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm-6.99 15c-.7 0-1.26-.56-1.26-1.26 0-.71.56-1.25 1.26-1.25.71 0 1.25.54 1.25 1.25 0 .69-.53 1.26-1.25 1.26zm3.01-7.4c-.76 1.11-1.48 1.46-1.87 2.17-.16.29-.22.48-.22 1.41h-1.82c0-.49-.08-1.29.31-1.98.49-.87 1.42-1.39 1.96-2.16.57-.81.25-2.33-1.37-2.33-1.06 0-1.58.8-1.8 1.48l-1.65-.7C9.01 7.15 10.22 6 11.99 6c1.48 0 2.49.67 3.01 1.52.44.72.7 2.07.02 3.08z',
    paso: 'M14 4l2.29 2.29-2.88 2.88 1.42 1.42 2.88-2.88L20 10V4h-6zm-4 0H4v6l2.29-2.29 4.71 4.7V20h2v-8.41l-5.29-5.3L10 4z',
    video: 'M4 6H2v14a2 2 0 0 0 2 2h14v-2H4V6zm16-4H8a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zm-8 12.5v-9l6 4.5-6 4.5z',
    pregunta: 'M11 18h2v-2h-2v2zm1-16C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-14c-2.21 0-4 1.79-4 4h2c0-1.1.9-2 2-2s2 .9 2 2c0 2-3 1.75-3 5h2c0-2.25 3-2.5 3-5 0-2.21-1.79-4-4-4z',
    escuela: 'M5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82zM12 3 1 9l11 6 9-4.91V17h2V9L12 3z',
    grafica: 'M5 9.2h3V19H5V9.2zM10.6 5h2.8v14h-2.8V5zm5.6 8H19v6h-2.8v-6z',
    ajustes: 'M19.14 12.94a7.07 7.07 0 0 0 .06-.94c0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96a7.03 7.03 0 0 0-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.48.48 0 0 0-.59.22L2.74 8.87a.47.47 0 0 0 .12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.47.47 0 0 0-.12-.61l-2.01-1.58zM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2z',
    buscar: 'M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
    pdf: 'M20 2H8a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zm-8.5 7.5c0 .83-.67 1.5-1.5 1.5H9v2H7.5V7H10c.83 0 1.5.67 1.5 1.5v1zm5 2c0 .83-.67 1.5-1.5 1.5h-2.5V7H15c.83 0 1.5.67 1.5 1.5v3zm4-3H19v1h1.5V11H19v2h-1.5V7h3v1.5zM9 9.5h1v-1H9v1zM4 6H2v14a2 2 0 0 0 2 2h14v-2H4V6zm10 5.5h1v-3h-1v3z',
    cerrar: 'M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
    atras: 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z',
    enviar: 'M2.01 21 23 12 2.01 3 2 10l15 2-15 2z',
    mic: 'M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z',
    stop: 'M6 6h12v12H6z',
    bajar: 'M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z',
    llave: 'M12.65 10A5.99 5.99 0 0 0 7 6a6 6 0 1 0 5.65 8H17v4h4v-4h2v-4H12.65zM7 14a2 2 0 1 1 0-4 2 2 0 0 1 0 4z',
    escudo: 'M12 1 3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z',
    candado: 'M18 8h-1V6A5 5 0 0 0 7 6v2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2zm-6 9a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm3.1-9H8.9V6a3.1 3.1 0 0 1 6.2 0v2z',
    mazo: 'M1 21h12v2H1v-2zM5.24 8.07l2.83-2.83 14.14 14.14-2.83 2.83L5.24 8.07zM12.32 1l5.66 5.66-2.83 2.83-5.66-5.66L12.32 1zM3.83 9.48l5.66 5.66-2.83 2.83L1 12.31l2.83-2.83z',
    check: 'M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
    x: 'M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
    info: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z',
    flecha: 'M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z',
    abajo: 'M16.59 8.59 12 13.17 7.41 8.59 6 10l6 6 6-6z',
    arriba: 'M7.41 15.41 12 10.83l4.59 4.58L18 14l-6-6-6 6z',
    texto: 'M2.5 4v3h5v12h3V7h5V4h-13zm19 5h-9v3h3v7h3v-7h3V9z',
    carrusel: 'M7 19h10V4H7v15zm-5-2h4V6H2v11zM18 6v11h4V6h-4z',
    lista: 'M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z',
    whats: 'M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.04 21.8a9.86 9.86 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37A9.82 9.82 0 0 1 2.18 12C2.18 6.57 6.6 2.15 12.04 2.15a9.8 9.8 0 0 1 9.86 9.86c0 5.43-4.42 9.8-9.86 9.8zM20.43 3.6A11.8 11.8 0 0 0 12.04.1C5.5.1.17 5.42.17 11.97c0 2.09.55 4.14 1.59 5.94L.07 24l6.25-1.64a11.84 11.84 0 0 0 5.72 1.46h.01c6.54 0 11.87-5.33 11.87-11.88 0-3.17-1.24-6.16-3.49-8.4z',
    mail: 'M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z',
    borrar: 'M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
    copiar: 'M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z',
    voz: 'M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02z',
    gente: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z',
    ojo: 'M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17a5 5 0 1 1 0-10 5 5 0 0 1 0 10zm0-8a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
    reloj: 'M6 2v6h.01L6 8.01 10 12l-4 4 .01.01H6V22h12v-5.99h-.01L18 16l-4-4 4-3.99-.01-.01H18V2H6z',
    bombilla: 'M9 21c0 .55.45 1 1 1h4c.55 0 1-.45 1-1v-1H9v1zm3-19C8.14 2 5 5.14 5 9c0 2.38 1.19 4.47 3 5.74V17c0 .55.45 1 1 1h6c.55 0 1-.45 1-1v-2.26c1.81-1.27 3-3.36 3-5.74 0-3.86-3.14-7-7-7z',
    portapapeles: 'M19 3h-4.18C14.4 1.84 13.3 1 12 1s-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm2 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z',
  };
  const ic = (n, extra) => `<svg class="ic${extra ? ' ' + extra : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
  const URNITA = `<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="9" y="14" width="30" height="24" rx="6" fill="var(--primary)"/><rect x="18" y="6" width="12" height="11" rx="2" fill="#fff" stroke="var(--primary)" stroke-width="2"/><rect x="13" y="19" width="22" height="11" rx="4" fill="#fff"/><circle cx="19.5" cy="24.5" r="2.6" fill="#14223D"/><circle cx="28.5" cy="24.5" r="2.6" fill="#14223D"/><rect x="5" y="22" width="4" height="8" rx="2" fill="var(--primary)"/><rect x="39" y="22" width="4" height="8" rx="2" fill="var(--primary)"/><rect x="15" y="38" width="5" height="4" rx="1.5" fill="var(--primary)"/><rect x="28" y="38" width="5" height="4" rx="1.5" fill="var(--primary)"/></svg>`;

  // ---------- Catálogos de la app ----------
  const PORTADAS = {
    codigo_electoral_decreto_413: ['#0A6E7A', 'Código Electoral', 122], constitucion_republica_1983: ['#1D4E89', 'Constitución', 62],
    instructivo_jrv_tse: ['#00707A', 'Instructivo JRV', 61], ley_de_partidos_politicos: ['#5B2C83', 'Ley de Partidos Políticos', 41],
    codigo_penal_delitos_electorales: ['#8E1F2F', 'Código Penal', 131], ley_acceso_informacion_publica: ['#2F5D1E', 'Acceso a la Información', 41],
    ley_sufragio_extranjero_542: ['#8A4B08', 'Voto en el Extranjero', 12], ley_reestructuracion_municipal_763: ['#3B4A8C', 'Reestructuración Municipal', 19],
    disposiciones_candidaturas_no_partidarias: ['#6B3E1F', 'Candidaturas no Partidarias', 8], reglamento_observacion_electoral: ['#14566B', 'Observación Electoral', 12],
    acuerdo_legislativo_reforma_electoral: ['#4A2F6B', 'Reforma Electoral', 6], ciclo_electoral_salvadoreno: ['#0E5A52', 'Ciclo Electoral', 1],
  };
  const COLOR_CARGO = { PRESIDENTE: '#0D47A1', SECRETARIO: '#00695C', VOCAL_1: '#A33A00', VOCAL_2: '#6A1B9A', VOCAL_3: '#2E6B30', VIGILANTE: '#8A4B00', SUPERVISOR: '#4338CA', JEFE_DE_CENTRO: '#991B1B' };
  const PLAYLISTS = [
    { t: 'Capacitación con Urnita', img: 'img/miniatura_playlist_1.png', url: 'https://youtube.com/playlist?list=PLQZGClhm5yY8&si=_x8t8IPOLROHQljv' },
    { t: 'La JRV y sus funciones', img: 'img/miniatura_playlist_2.png', url: 'https://youtube.com/playlist?list=PLNA_zzZUoI8U&si=3lbqwdM40l2ERCjZ' },
    { t: 'Programa Nacional de Formación Electoral 2027', img: 'img/miniatura_playlist_3.png', url: 'https://youtube.com/playlist?list=PLREz8jO0H5U8&si=oudGvkRXXoaeKx1n' },
  ];
  const TEMAS = [
    ['Constitución', 'Base Constitucional', 'libro', 'La Constitución de la República establece en sus artículos 71 al 82 el sufragio como una obligación y derecho de los ciudadanos. Define al voto como libre, directo, igualitario y secreto. Asimismo, el artículo 208 crea al Tribunal Supremo Electoral (TSE) como máxima autoridad electoral jurisdiccional y administrativa.', '¿Qué nos dice la Constitución de El Salvador sobre el sufragio y el Tribunal Supremo Electoral?'],
    ['Código Electoral', 'Cuerpo Normativo Principal', 'mazo', 'Es el cuerpo legal de El Salvador que reglamenta la convocatoria, los procedimientos, infracciones, propaganda y el escrutinio de votos. En sus más de 300 artículos estructura detalladamente las reglas de juego del proceso y asigna facultades sancionatorias en caso de incumplimientos.', '¿Cuáles son las funciones y regulaciones principales del Código Electoral de El Salvador?'],
    ['Juntas Receptoras de Votos', 'Autoridad Temporal en Mesa', 'gente', 'Las JRV son organismos electorales temporales integrados por ciudadanos salvadoreños propuestos por partidos públicos contendientes y ciudadanos sorteados por el TSE. Ejercen la máxima autoridad en la mesa correspondiente durante el proceso de consignación de votos.', 'Explica los roles, requisitos y prohibiciones de los integrantes de las Juntas Receptoras de Votos (JRV).'],
    ['Vigilancia Electoral', 'Garantía de Transparencia', 'ojo', 'Los vigilantes de partidos políticos tienen la función de registrar y auditar el correcto desempeño de las JRV. Tienen derecho a impugnar decisiones, firmar actas, presenciar el escrutinio y poseer copias certificadas del acta preliminar, pero tienen prohibido interferir políticamente con el votante.', '¿Cuáles son los derechos, prohibiciones y roles de los vigilantes de partidos electorales?'],
    ['Apertura', 'Inicio de la Jornada', 'reloj', 'La apertura involucra las actividades de instalación entre las 5:00 AM y las 7:00 AM. Implica contar las papeletas asignadas, revisar que las urnas se encuentren vacías, firmar los documentos oficiales y abrir las puertas a los electores puntualmente.', '¿Cuál es el protocolo legal obligatorio antes de abrir las urnas a las 7:00 AM?'],
    ['Votación', 'Emisión del Sufragio', 'check', 'Procedimiento secuencial de votación: El votante entrega su DUI vigente, el presidente firma la papeleta, el elector acude de forma secreta al estante, marca, dobla la papeleta, la deposita en la urna, firma el padrón electoral y entinta su dedo con nitrato de plata.', '¿Cómo es el flujo ordenado y legal paso a paso para que un salvadoreño emita su voto?'],
    ['Cierre', 'Fin de la Jornada de Voto', 'candado', 'Llegadas las 5:00 PM se cierran los accesos del centro de votación. Se atiende únicamente al personal que ya se encontraba adentro de la fila. Se procede a tachar las casillas sobrantes en el padrón electoral para inhabilitar votos restantes.', '¿Cómo se realiza el cierre ordenado de las votaciones a las 5:00 PM y qué se hace con las papeletas sobrantes?'],
    ['Escrutinio', 'Recuento Oficial', 'portapapeles', 'Inicia inmediatamente tras el cierre de votación. Se abren las urnas, se equiparan papeletas contra padrón electoral firmado, se clasifican los votos (válidos, nulos, impugnados) y se digitaliza el resultado oficial para la posterior transmisión de datos al TSE.', '¿Cuáles son las fases y reglas para realizar de forma correcta el escrutinio en El Salvador?'],
    ['Delitos Electorales', 'Conductas delictivas', 'escudo', 'El Código Penal tipifica delitos contra el sufragio del Art. 291-A al 291-I: la inducción al fraude de voto, compra de votos, alteración de urnas, usurpación de funciones electorales e intimidación armada. Conllevan severas penas de prisión de hasta 15 años.', '¿Cuáles son los delitos electorales estipulados en el Código Penal y cuáles son sus respectivas sanciones?'],
    ['Casos Prácticos', 'Simulación Dinámica', 'bombilla', 'La capacitación didáctica requiere el análisis de situaciones imprevistas: rotura accidental de papeletas, fallas mecánicas en cerraduras de urnas o cortes de fluido eléctrico. Aprender los mecanismos de justificación en actas y reportes al Fiscal Electoral.', 'Dame 3 ejemplos prácticos comunes de incidentes en una JRV y su resolución correcta.'],
  ];
  const TABS = [['biblioteca', 'Biblioteca', 'libro'], ['test', 'Test', 'test'], ['paso', 'Paso a paso', 'paso'], ['videoteca', 'Videoteca', 'video']];
  const EXTRAS = [['capacitacion', 'Capacitación', 'escuela'], ['ajustes', 'Ajustes', 'ajustes']];

  // ---------- Acerca de: créditos (edite aquí nombres y cargos) ----------
  const CREDITOS = {
    version: '1.0',
    equipo: [
      { nombre: 'Rodrigo Peñate', foto: 'img/equipo/rodrigo_penate.jpg', cargo: 'Creador y fundador de la aplicación', destacado: true },
      { nombre: 'Oscar Paredes', foto: 'img/equipo/oscar_paredes.jpg', cargo: 'Coordinador del proyecto', destacado: true },
      { nombre: 'Carlos Mojaras', foto: 'img/equipo/carlos_mojaras.jpg', cargo: 'Co-coordinador' },
      { nombre: 'Eduardo Abrego', foto: 'img/equipo/eduardo_abrego.jpg', cargo: 'Co-coordinador' },
      { nombre: 'Ramón Recinos', foto: 'img/equipo/ramon_recinos.jpg', cargo: 'Co-coordinador' },
    ],
    herramientas: ['Claude Code', 'ChatGPT', 'Gemini', 'Google AI Studio'],
    notaHerramientas: 'y otras herramientas de inteligencia artificial que apoyaron el diseño, la programación y la revisión de contenidos.',
    programacion: ['Python', 'JavaScript', 'HTML', 'CSS', 'Kotlin'],
  };
  // Estadísticas anónimas (js/estadisticas.js); si no está configurado Firebase no hace nada.
  const EST = window.Estadisticas || { activo: () => false, sumar() {}, enviar() {}, registrarClave() {}, rolPanel: () => '', refrescarUbicacion() {} };
  const extras = () => EST.rolPanel() ? [...EXTRAS, ['panel', 'Panel', 'grafica']] : EXTRAS;
  const VERSION_AVISO = 2;
  const iniciales = (n) => n.replace(/[\[\]]/g, '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';

  // ---------- Estado ----------
  const S = {
    tema: LS.get('tema', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
    fs: LS.get('fs', 1), vistaLib: LS.get('vistaLib', 'carrusel'),
    tab: 'biblioteca', cajon: false, chatAbierto: false,
    chat: LS.get('historial', []).slice(-2), consultando: false,
    libQ: '', libCat: 'Todos',
    cargo: LS.get('cargo', 'PRESIDENTE'), pasoModo: 'mio', hechas: LS.get('hechas', {}), abiertas: {}, elegirCargo: false,
    capAbierto: -1, modal: null,
  };
  // ---------- Instalación (PWA) ----------
  const INST = { evento: null, instalada: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, progreso: null };
  const esIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); INST.evento = e; if (document.querySelector('.shell')) render(); });
  window.addEventListener('appinstalled', () => { INST.instalada = true; INST.evento = null; LS.set('bannerInstalar', 'no'); if (document.querySelector('.shell')) render(); toast('App instalada'); });
  const puedeInstalar = () => !INST.instalada && (INST.evento || esIOS);
  async function instalar() {
    if (INST.evento) { INST.evento.prompt(); const r = await INST.evento.userChoice; if (r.outcome === 'accepted') INST.evento = null; render(); }
    else if (esIOS) { S.modal = modalInstalarIOS; rerenderModal(); }
  }
  function modalInstalarIOS() {
    return `<div class="velo" data-a="cerrarModal"></div><div class="tarjeta" style="position:fixed;z-index:60;left:50%;top:50%;transform:translate(-50%,-50%);width:min(400px,92vw);padding:20px">
      <h3 style="margin:0 0 10px">Instalar en iPhone o iPad</h3>
      <div class="paso-n"><i>1</i><span>Abra esta página en <b>Safari</b>.</span></div>
      <div class="paso-n"><i>2</i><span>Toque el botón <b>Compartir</b> (el cuadro con la flecha hacia arriba).</span></div>
      <div class="paso-n"><i>3</i><span>Elija <b>Agregar a pantalla de inicio</b> y luego <b>Agregar</b>.</span></div>
      <button class="btn btn-p btn-full" style="margin-top:12px" data-a="cerrarModal">Entendido</button></div>`;
  }
  function descargarLibros() {
    if (!navigator.serviceWorker || !navigator.serviceWorker.controller) { toast('Vuelva a abrir la página e inténtelo de nuevo.'); return; }
    INST.progreso = 0; rerenderContenido();
    navigator.serviceWorker.controller.postMessage({ tipo: 'descargarLibros', ids: D.libros.map(l => l.id) });
  }
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data && e.data.tipo === 'progresoLibros') {
      INST.progreso = e.data.hechos / e.data.total;
      if (INST.progreso >= 1) { LS.set('librosOffline', true); INST.progreso = null; toast('Libros guardados para usar sin internet'); }
      if (S.tab === 'ajustes') rerenderContenido();
    }
  });
  const htmlBannerUbic = () => (EST.activo() && S.tab !== 'panel' && !LS.get('ubicPreg', false) && 'geolocation' in navigator) ? `<div class="tarjeta banner-inst banner-ubic"><span class="aviso-ic" style="background:var(--info);color:var(--primary)">${ic('info')}</span><div class="t"><b>¿Nos ayuda a saber en qué departamento se usa la app?</b><small>Solo se guarda el departamento, nunca su ubicación exacta.</small></div><button class="btn btn-p" data-a="ubicSi">Permitir</button><button class="ib" data-a="ubicNo" aria-label="Ahora no">${ic('cerrar')}</button></div>` : '';
  const htmlBannerInstalar = () => (puedeInstalar() && LS.get('bannerInstalar', 'si') !== 'no') ? `<div class="tarjeta banner-inst"><img src="img/iconos/icono-192.png" alt=""><div class="t"><b>Instale la app</b><small>Ábrala desde su pantalla de inicio y úsela sin internet.</small></div><button class="btn btn-p" data-a="instalar">Instalar</button><button class="ib" data-a="cerrarBanner" aria-label="Cerrar">${ic('cerrar')}</button></div>` : '';

  const aplicarTema = () => { document.documentElement.dataset.theme = S.tema; document.documentElement.style.setProperty('--fs', S.fs); };
  aplicarTema();

  // ---------- Carga de datos ----------
  async function cargarDatos() {
    const nombres = ['banco_conocimientos', 'banco_codigo_electoral', 'banco_constitucion', 'sinonimos_globales', 'preguntas', 'pasos', 'libros', 'casos', 'aviso'];
    const r = await Promise.all(nombres.map(n => fetch('data/' + n + '.json').then(x => x.json())));
    nombres.forEach((n, i) => { D[n] = r[i]; });
    const [bpr, spr, cal] = await Promise.all([PreguntasRespuestas.ARCHIVO_BANCO, PreguntasRespuestas.ARCHIVO_SINONIMOS, 'data/caliche_sv.json'].map(u => fetch(u).then(x => x.json())));
    // Lenguaje cotidiano: frases de apoyo sobre copias en memoria (los archivos oficiales no cambian).
    Caliche.cargar(cal);
    const ref = Caliche.reforzar(D.banco_conocimientos, D.sinonimos_globales);
    MotorElectoral.cargar({ situaciones: ref.banco, codigo: D.banco_codigo_electoral, constitucion: D.banco_constitucion, sinonimos: ref.sinonimos });
    // Segunda opinión por similitud de palabras, sumada a los puntos de coincidencia del motor.
    MotorElectoral.usarSimilitud(Similitud.crear(MotorElectoral.situaciones(), [...ref.sinonimos.conceptos, ...spr.conceptos]));
    // Preguntas y respuestas: después de los bancos, comparando con las situaciones ya cargadas.
    PreguntasRespuestas.cargar(bpr, spr, MotorElectoral.situaciones().map(s => ({ titulo: s.titulo, descripcion: s.descripcion, claves: [...s.keywords, ...s.sinonimos] })));
  }

  // ---------- Activación (igual que la app: SHA-256 del código en mayúsculas) ----------
  async function sha256(t) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  }
  function pantallaLogin(msg) {
    $app.innerHTML = `<div class="pantalla-centro">
      <button class="tema-flot" data-a="tema" aria-label="Cambiar tema">${ic(S.tema === 'dark' ? 'sol' : 'luna')}</button>
      <div class="logo-circ"><img src="img/isotipo_02.png" alt=""></div>
      <div class="login-tit">Asistente Electoral SV</div><div class="login-sub">Activación de acceso</div>
      <form class="tarjeta login-card" id="fLogin">
        <div class="mini" style="font-size:.86em">Ingresa tu código de activación único para habilitar la aplicación en este equipo.</div>
        <label class="campo">${ic('llave')}<input id="codigo" autocomplete="off" placeholder="Código de activación" maxlength="128"></label>
        <button class="btn btn-p btn-full" id="bAct" disabled>${ic('escudo')} Activar acceso</button>
        ${msg ? `<div class="error">${esc(msg)}</div>` : ''}
        <p class="mini" style="margin:14px 0 0">${ic('candado', '')} Validación local cifrada sin conexión a internet</p>
      </form></div>`;
    const inp = document.getElementById('codigo'), b = document.getElementById('bAct');
    inp.addEventListener('input', () => { b.disabled = !inp.value.trim(); });
    document.getElementById('fLogin').addEventListener('submit', async (e) => {
      e.preventDefault(); b.disabled = true;
      const norm = inp.value.trim().toUpperCase();
      if (!norm || norm.length > 128) return pantallaLogin('Código no válido.');
      if (!D.claves) D.claves = new Set(await fetch('data/claves.json').then(x => x.json()));
      const h = await sha256(norm);
      if (D.claves.has(h)) { LS.set('activado', true); EST.registrarClave(h); siguiente(); return; }
      // ¿Es un código de administrador o coordinador? (necesita internet)
      try {
        if (!EST.activo()) return pantallaLogin(/^(ADM|CRD)-/.test(norm) ? 'Este es un código de administración o coordinación, pero el panel aún no está activado en este sitio (falta conectar Firebase). Avise al ingeniero.' : 'El código no es válido. Revísalo e inténtalo de nuevo.');
        const rol = await EST.accesoPanel(norm);
        if (rol) { LS.set('activado', true); S.tab = 'panel'; siguiente(); return; }
        pantallaLogin('El código no es válido. Revísalo e inténtalo de nuevo.');
      } catch (err) { pantallaLogin(err.sinInternet ? 'El código no es válido. Si es un código de administrador o coordinador, conéctese a internet.' : 'No se pudo comprobar el código. Revise su conexión e inténtelo de nuevo.'); }
    });
  }
  function pantallaAviso() {
    $app.innerHTML = `<div class="aviso">
      <div class="aviso-cab"><div class="aviso-ic">${ic('mazo')}</div><div><small>AVISO OBLIGATORIO</small><h1>Antes de continuar</h1></div></div>
      <div class="tarjeta aviso-txt">${esc(D.aviso.aviso)}</div>
      <div class="aviso-acc"><button class="btn btn-p" data-a="aceptar">${ic('check')} ACEPTAR Y CONTINUAR</button>
      <button class="btn btn-r" data-a="rechazar">${ic('x')} RECHAZAR</button></div></div>`;
  }
  function pantallaIntro() {
    $app.innerHTML = `<div class="intro"><img src="img/logo_full_color_02.png" alt="Asistente Electoral SV"><div class="barra"><i id="bi"></i></div></div>`;
    let p = 0; const t = setInterval(() => { p += 5; const el = document.getElementById('bi'); if (el) el.style.width = p + '%'; if (p >= 100) { clearInterval(t); LS.set('introVista', true); siguiente(); } }, 300);
  }
  function siguiente() {
    if (!LS.get('activado', false)) return pantallaLogin();
    if (!LS.get('aviso', false) || LS.get('avisoVersion', 1) < VERSION_AVISO) return pantallaAviso();
    if (!LS.get('introVista', false)) return pantallaIntro();
    if (!siguiente.contada) { siguiente.contada = true; EST.sumar('visitas'); EST.refrescarUbicacion(); }
    render();
  }

  // ---------- Estructura ----------
  function render() {
    const navItems = (cls) => [...TABS, ...extras()].map(([id, n, i], k) => (k === TABS.length ? '<div class="sep"></div>' : '') +
      `<button class="item-nav ${cls || ''} ${S.tab === id ? 'on' : ''}" data-tab="${id}">${ic(i)}<span>${n}</span></button>`).join('');
    const chatHTML = htmlChat();
    const itemInstalar = puedeInstalar() ? `<button class="item-nav" data-a="instalar">${ic('bajar')}<span>Instalar app</span></button>` : '';
    $app.innerHTML = `<div class="shell">
      <nav class="rail"><div class="marca"><img src="img/isotipo_02.png" alt=""><div><b>Asistente Electoral</b><small>El Salvador · Apoyo electoral</small></div></div>${navItems()}${itemInstalar}</nav>
      <div class="centro">
        <header class="topbar">
          <button class="ib menu" data-a="cajon" aria-label="Menú">${ic('menu')}</button>
          <div class="titulo"><b>Asistente Electoral</b><small>El Salvador · Apoyo electoral</small></div>
          <button class="ib" data-a="tema" aria-label="Cambiar tema">${ic(S.tema === 'dark' ? 'sol' : 'luna')}</button>
          <button class="ib" data-a="recargar" aria-label="Volver al inicio">${ic('recargar')}</button>
          <span class="ib"><img src="img/isotipo_02.png" alt=""></span>
        </header>
        <div class="scroll" id="scroll"><main class="contenido" id="contenido">${htmlBannerInstalar()}${htmlBannerUbic()}${htmlTab()}</main></div>
      </div>
      <aside class="panel-chat" id="panelChat">${chatHTML}</aside>
      <nav class="bottomnav">${TABS.map(([id, n, i]) => `<button data-tab="${id}" data-testid="nav_item_${id}" class="${S.tab === id ? 'on' : ''}"><span class="pill">${ic(i)}</span>${n}</button>`).join('')}</nav>
      <button class="fab" data-a="chat" aria-label="Abrir asistente">${URNITA}</button>
    </div>
    ${S.cajon ? `<div class="velo" data-a="cajon"></div>` : ''}
    <div class="cajon ${S.cajon ? 'abierto' : ''}"><div class="cajon-cab"><img src="img/isotipo_02.png" alt=""><div><b>Asistente Electoral SV</b><div class="mini">Apoyo para la jornada electoral</div></div></div>${navItems()}${itemInstalar}<button class="item-nav cajon-acerca" data-a="acercaDe">${ic('info')}<span>Acerca de</span></button></div>
    ${S.chatAbierto ? `<div class="chat-modal" id="chatModal">${chatHTML}</div>` : ''}
    <div id="modal">${S.modal ? S.modal() : ''}</div>`;
    despuesDeRender();
  }
  function rerenderContenido() { const c = document.getElementById('contenido'); if (c) { c.innerHTML = htmlBannerInstalar() + htmlBannerUbic() + htmlTab(); despuesDeRender(); } }
  function rerenderModal() { const m = document.getElementById('modal'); if (m) m.innerHTML = S.modal ? S.modal() : ''; }
  function rerenderChat() {
    const h = htmlChat();
    const pc = document.getElementById('panelChat'); if (pc) pc.innerHTML = h;
    const cm = document.getElementById('chatModal'); if (cm) cm.innerHTML = h;
    document.querySelectorAll('.mensajes').forEach(m => { m.scrollTop = 0; });
  }
  function despuesDeRender() {
    const pr = document.getElementById('panelRaiz'); if (pr && window.Panel) Panel.montar(pr);
    document.querySelectorAll('.mensajes').forEach(m => { m.scrollTop = 0; });
    const car = document.getElementById('carrusel');
    if (car) car.addEventListener('scroll', () => {
      const w = car.firstElementChild ? car.firstElementChild.getBoundingClientRect().width + 14 : 1;
      const i = Math.round(car.scrollLeft / w); const c = document.getElementById('contadorLib');
      if (c) c.textContent = (i + 1) + ' / ' + car.children.length;
      document.querySelectorAll('.puntos i').forEach((p, k) => p.classList.toggle('on', k === i));
    }, { passive: true });
  }
  function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2200); }

  function htmlTab() {
    switch (S.tab) {
      case 'biblioteca': return htmlBiblioteca();
      case 'test': return htmlTest();
      case 'paso': return htmlPaso();
      case 'videoteca': return htmlVideoteca();
      case 'capacitacion': return htmlCapacitacion();
      case 'ajustes': return htmlAjustes();
      case 'panel': return EST.rolPanel() && window.Panel ? '<div id="panelRaiz"></div>' : htmlBiblioteca();
    }
    return '';
  }

  // ---------- Biblioteca ----------
  function librosFiltrados() {
    const q = S.libQ.trim().toLowerCase();
    return D.libros.filter(l => (S.libCat === 'Todos' || l.cat === S.libCat) && (!q || (l.titulo + ' ' + l.resumen + ' ' + l.cat).toLowerCase().includes(q)));
  }
  function htmlBiblioteca() {
    if (S.vistaLib === 'carrusel') {
      const ls = D.libros;
      return `<span class="contador" id="contadorLib">1 / ${ls.length}</span><div class="h1">Biblioteca</div><p class="sub">Desliza para ver cada libro</p>
      <div class="carrusel" id="carrusel">${ls.map(l => { const p = PORTADAS[l.id] || ['#0C7A85', l.titulo, 1]; return `
        <div class="tarjeta libro-c"><div class="portada" style="background:${p[0]}"><span class="pag">PDF · ${p[2]} página${p[2] === 1 ? '' : 's'}</span>${ic('libro')}<b>${esc(p[1])}</b></div>
        <div class="cuerpo"><h3>${esc(l.titulo)}</h3><span class="etq">${esc(l.cat)}</span>
        <div style="display:grid;gap:10px;margin-top:14px"><button class="btn btn-p" data-a="pdf" data-id="${l.id}">${ic('pdf')} Abrir PDF</button>
        <button class="btn btn-o" data-a="buscarLibro" data-id="${l.id}">${ic('buscar')} Buscar en el libro</button></div></div></div>`; }).join('')}</div>
      <div class="puntos">${ls.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>`;
    }
    const cats = ['Todos', ...new Set(D.libros.map(l => l.cat))];
    const ls = librosFiltrados();
    return `<div class="h1">Biblioteca</div><p class="sub">Elige el documento que quieres abrir o en el que quieres buscar.</p>
      <label class="buscador">${ic('buscar')}<input id="libQ" placeholder="Buscar documento…" value="${esc(S.libQ)}"></label>
      <div class="chips">${cats.map(c => `<button class="chip ${S.libCat === c ? 'on' : ''}" data-a="libCat" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <div class="lista-libros">${ls.map(l => { const p = PORTADAS[l.id] || ['#0C7A85', '', 1]; return `<div class="tarjeta libro">
        <div class="libro-top"><div class="portada-mini" style="background:${p[0]}">PDF</div><div><h3>${esc(l.titulo)}</h3>
        <div class="meta">${esc(l.autoridad)} · ${p[2]} página${p[2] === 1 ? '' : 's'}</div><span class="etq">${esc(l.cat)}</span></div></div>
        <div class="acciones"><button class="btn btn-p" data-a="pdf" data-id="${l.id}">${ic('pdf')} Abrir PDF</button>
        <button class="btn btn-o" data-a="buscarLibro" data-id="${l.id}">${ic('buscar')} Buscar en el</button></div></div>`; }).join('') || '<p class="sub">No hay documentos con ese nombre.</p>'}</div>`;
  }
  // ---------- Test ----------
  function htmlTest() {
    return `<div class="h1">Test</div><p class="sub">Ponga a prueba lo que sabe antes de la elección.</p>
      <div class="test-hz"><div class="hero"><div style="display:flex;gap:14px;align-items:center"><span class="aviso-ic" style="background:rgba(255,255,255,.12);color:#fff">${ic('portapapeles')}</span><div><small>EXAMEN ELECTORAL</small><h2>25 preguntas</h2></div></div>
        <div>Se abre en pantalla completa: una pregunta a la vez y su nota al final.</div>
        <div class="tags"><span>Una a la vez</span><span>Nota al final</span><span>Con su fuente</span></div>
        <button class="btn" data-a="examen">Comenzar examen ${ic('flecha')}</button></div>
      <div><h3 style="margin:18px 0 12px">Otras formas de practicar</h3><div class="grid2">
        <button class="tarjeta mini-card" data-a="estudio"><div class="ic-c">${ic('libro')}</div><b>Modo estudio</b><span>Las ${D.preguntas.length} preguntas con su respuesta.</span></button>
        <button class="tarjeta mini-card" data-a="casos"><div class="ic-c">${ic('bombilla')}</div><b>Casos y soluciones</b><span>Las ${D.casos.length} situaciones más comunes.</span></button></div></div></div>`;
  }
  let EX = null;
  function nuevoExamen() {
    const a = [...D.preguntas]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    EX = { qs: a.slice(0, 25), i: 0, r: [], fin: false };
    S.modal = modalExamen; rerenderModal();
  }
  function modalExamen() {
    if (EX.fin) {
      const ok = EX.qs.filter((q, i) => EX.r[i] === q.ok).length;
      return `<div class="completa"><div class="completa-cab"><button class="ib" data-a="cerrarModal">${ic('cerrar')}</button><div class="titulo"><b>Resultado</b><small>Examen Electoral</small></div><span style="width:42px"></span></div>
      <div class="completa-cuerpo"><div class="ancho"><div class="tarjeta nota"><div class="num">${ok} / 25</div><div>${ok >= 20 ? '¡Excelente! Está listo para la jornada.' : ok >= 15 ? 'Buen trabajo. Repase los temas que falló.' : 'Siga practicando con el Modo estudio.'}</div></div>
      <h3>Repaso</h3>${EX.qs.map((q, i) => `<div class="tarjeta repaso"><b class="${EX.r[i] === q.ok ? 'ok' : 'mal'}">${EX.r[i] === q.ok ? '✓' : '✗'} ${i + 1}.</b> ${esc(q.q)}<div style="margin-top:6px"><b>Respuesta:</b> ${esc(q.ops[q.ok])}</div><div class="mini" style="margin-top:4px">${esc(q.exp)}</div><div class="mini" style="margin-top:4px">Fuente: ${esc(q.ref)}</div></div>`).join('')}</div></div>
      <div class="completa-pie"><div class="ancho"><button class="btn btn-p btn-full" data-a="examen">Repetir examen</button></div></div></div>`;
    }
    const q = EX.qs[EX.i], sel = EX.r[EX.i];
    return `<div class="completa"><div class="completa-cab"><button class="ib" data-a="cerrarModal">${ic('cerrar')}</button><div class="titulo"><b>Examen Electoral</b><small>Pregunta ${EX.i + 1} de 25</small></div><span style="width:42px"></span></div>
      <div class="progreso"><i style="width:${(EX.i + 1) * 4}%"></i></div>
      <div class="completa-cuerpo"><div class="ancho"><span class="etq">${esc(q.cat)}</span><div class="pregunta">${esc(q.q)}</div>
      ${q.ctx ? `<div class="tarjeta ctx">${ic('info')}<span>${esc(q.ctx)}</span></div>` : ''}
      ${q.ops.map((o, k) => `<button class="opcion ${sel === k ? 'sel' : ''}" data-a="resp" data-k="${k}"><span class="letra">${'ABCD'[k]}</span>${esc(o)}</button>`).join('')}</div></div>
      <div class="completa-pie"><div class="ancho"><button class="btn btn-p btn-full" data-a="sigEx" ${sel == null ? 'disabled' : ''}>${EX.i === 24 ? 'Ver mi nota' : 'Siguiente'} ${ic('flecha')}</button></div></div></div>`;
  }
  let ES = { q: '', cat: 'Todas', todas: false, vis: {} };
  const grupoDe = (c) => ['Miembros de la JRV', 'Código Electoral', 'Procesos Electorales', 'Situaciones en Centro de Voto', 'Ley Seca y Reglamentos', 'Calificación de Votos'].includes(c) ? c : 'Generales';
  function modalEstudio() {
    const grupos = ['Todas', 'Generales', 'Miembros de la JRV', 'Código Electoral', 'Procesos Electorales', 'Situaciones en Centro de Voto', 'Ley Seca y Reglamentos', 'Calificación de Votos'];
    const cuenta = (g) => g === 'Todas' ? D.preguntas.length : D.preguntas.filter(p => grupoDe(p.cat) === g).length;
    const q = ES.q.toLowerCase();
    const ls = D.preguntas.map((p, i) => [p, i]).filter(([p]) => (ES.cat === 'Todas' || grupoDe(p.cat) === ES.cat) && (!q || (p.q + ' ' + p.ops.join(' ') + ' ' + p.exp).toLowerCase().includes(q)));
    return `<div class="completa"><div class="completa-cab"><button class="ib" data-a="cerrarModal">${ic('cerrar')}</button><div class="titulo"><b>Modo estudio</b><small>${D.preguntas.length} preguntas con su respuesta</small></div><span style="width:42px"></span></div>
      <div class="completa-cuerpo"><div class="ancho"><label class="buscador">${ic('buscar')}<input id="estQ" placeholder="Buscar: DUI, escrutinio, vigilante…" value="${esc(ES.q)}"></label>
      <div class="chips">${grupos.map(g => `<button class="chip ${ES.cat === g ? 'on' : ''}" data-a="estCat" data-v="${esc(g)}">${esc(g)}&nbsp;<b>${cuenta(g)}</b></button>`).join('')}</div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin:8px 0 12px"><span class="mini">${ls.length} preguntas</span><button style="display:flex;gap:10px;align-items:center" data-a="estTodas"><span class="mini">Ver todas las respuestas</span><span class="switch ${ES.todas ? 'on' : ''}"></span></button></div>
      <div id="listaEst">${ls.map(([p, i]) => { const v = ES.todas || ES.vis[i]; return `<div class="tarjeta estudio-q"><span class="pill-n">Pregunta ${i + 1}</span><span class="etq">${esc(p.cat)}</span>
        <div style="font-weight:700;margin:10px 0">${esc(p.q)}</div>${p.ops.map((o, k) => `<div class="opcion ${v && k === p.ok ? 'ok' : ''}" style="padding:9px 12px;margin-bottom:6px"><span class="letra">${'ABCD'[k]}</span>${esc(o)}</div>`).join('')}
        ${v ? `<div class="respuesta-ok"><b>Respuesta: ${esc(p.ops[p.ok])}</b><div>${esc(p.exp)}</div><div class="mini" style="margin-top:4px">Fuente: ${esc(p.ref)}</div></div>` : `<button class="btn btn-o btn-full" style="height:40px;border-radius:20px" data-a="verResp" data-i="${i}">Ver respuesta</button>`}</div>`; }).join('')}</div></div></div></div>`;
  }
  let CA = 0;
  function modalCasos() {
    const s = MotorElectoral.findById(D.casos[CA]);
    if (!s) return '';
    return `<div class="completa"><div class="completa-cab"><button class="ib" data-a="cerrarModal">${ic('atras')}</button><div class="titulo"><b>Casos y soluciones</b><small>Caso ${CA + 1} de ${D.casos.length}</small></div><span style="width:42px"></span></div>
      <div class="completa-cuerpo"><div class="ancho"><div style="display:flex;gap:10px;align-items:center"><span class="aviso-ic" style="width:34px;height:34px;border-radius:10px">${ic('portapapeles')}</span><b style="color:var(--primary);font-size:.85em">${esc(s.id)} · ${esc(s.categoria)}</b></div>
      <h2 style="margin:12px 0 6px">${esc(s.titulo)}</h2><p class="sub">${esc(s.descripcion || s.r.situacion)}</p>
      <div class="caja-ok"><h4>✓ Qué hacer</h4>${s.r.procedimiento.map((p, i) => `<div class="paso-n"><i>${i + 1}</i><span>${esc(p.replace(/^\d+\.\s*/, ''))}</span></div>`).join('')}</div>
      ${s.r.noHacer.length ? `<div class="caja-mal"><h4>✗ Qué no hacer</h4>${s.r.noHacer.map(p => `<div class="vineta no">${esc(p)}</div>`).join('')}</div>` : ''}
      ${s.r.fundDet.length ? `<div class="base">Fundamento: ${s.r.fundDet.map(f => esc(f.ley + ' ' + f.articulo)).join(' · ')}</div>` : ''}</div></div>
      <div class="completa-pie"><div class="ancho grid2"><button class="btn btn-o" data-a="caso" data-d="-1" ${CA === 0 ? 'disabled' : ''}>${ic('atras')} Anterior</button><button class="btn btn-p" data-a="caso" data-d="1" ${CA === D.casos.length - 1 ? 'disabled' : ''}>Siguiente ${ic('flecha')}</button></div></div></div>`;
  }

  // ---------- Paso a paso ----------
  function htmlPaso() {
    const c = D.pasos.cargos.find(x => x.id === S.cargo) || D.pasos.cargos[0];
    const etapas = S.pasoModo === 'mio' ? c.etapas : D.pasos.jornada;
    const clave = (S.pasoModo === 'mio' ? c.id : 'JORNADA');
    const total = c.etapas.reduce((n, e) => n + e.tareas.length, 0);
    const listas = c.etapas.reduce((n, e) => n + e.tareas.filter((_, k) => S.hechas[c.id + '|' + e.id + '|' + k]).length, 0);
    const pct = total ? Math.round(listas * 100 / total) : 0;
    const lado = `<div class="cargo-card" style="background:${COLOR_CARGO[c.id]}"><button class="cambiar" data-a="cambiarCargo">Cambiar</button><small>SU CARGO</small><h2>${esc(c.titulo)}</h2><div style="font-size:.85em;opacity:.9;margin:-8px 0 10px">${esc(c.frase)}</div>
        <div style="display:flex;justify-content:space-between;font-size:.82em"><span>${listas} de ${total} tareas listas</span><span>${pct} %</span></div><div class="bar"><i style="width:${pct}%"></i></div></div>
      <div class="seg"><button class="${S.pasoModo === 'mio' ? 'on' : ''}" data-a="pasoModo" data-v="mio">Mi cargo</button><button class="${S.pasoModo === 'todo' ? 'on' : ''}" data-a="pasoModo" data-v="todo">Toda la jornada</button></div>`;
    const lista = etapas.map((e, i) => {
      const hechasE = e.tareas.filter((_, k) => S.hechas[clave + '|' + e.id + '|' + k]).length;
      const abierta = S.abiertas[clave + e.id] ?? (i === 0);
      return `<div class="etapa"><div class="linea"><b class="${hechasE === e.tareas.length && e.tareas.length ? 'hecha' : ''}">${hechasE === e.tareas.length && e.tareas.length ? '✓' : i + 1}</b><i></i></div>
        <div class="tarjeta etapa-card"><div class="hora">${esc(e.hora)}</div><h3 data-a="etapa" data-k="${clave + e.id}">${esc(e.nombre)} ${ic(abierta ? 'arriba' : 'abajo')}</h3>
        <div class="mini">${hechasE === e.tareas.length && e.tareas.length ? 'Completa' : 'Pendiente'} · ${e.tareas.length} tareas</div>
        ${abierta ? `<p style="font-size:.88em;margin:8px 0">${esc(e.resumen)}</p>${e.tareas.map((t, k) => { const id = clave + '|' + e.id + '|' + k; return `<div class="tarea ${S.hechas[id] ? 'hecha' : ''}" data-a="tarea" data-id="${esc(id)}"><span class="chk">${S.hechas[id] ? '✓' : ''}</span><div><b>${esc(t.t)}</b><small>${esc(t.d)}</small></div></div>`; }).join('')}
        ${e.base ? `<div class="base">📘 ${esc(e.base)}</div>` : ''}${e.aviso ? `<div class="alerta">⚠️ ${esc(e.aviso)}</div>` : ''}` : ''}</div></div>`;
    }).join('');
    return `<div class="paso-hz"><div class="lado">${lado}</div><div>${lista}</div></div>`;
  }
  function modalCargos() {
    return `<div class="velo" data-a="cerrarModal"></div><div class="tarjeta" style="position:fixed;z-index:60;left:50%;top:50%;transform:translate(-50%,-50%);width:min(420px,92vw);padding:18px;max-height:85vh;overflow:auto">
      <h3 style="margin:0 0 12px">Elija su cargo</h3><div class="lista-cargos">${D.pasos.cargos.map(c => `<button data-a="cargo" data-v="${c.id}"><i style="background:${COLOR_CARGO[c.id]}"></i><div><b>${esc(c.titulo)}</b><div class="mini">${esc(c.frase)}</div></div></button>`).join('')}</div></div>`;
  }

  // ---------- Videoteca, Capacitación, Ajustes ----------
  function htmlVideoteca() {
    return `<div class="h1" style="margin-bottom:14px">Capacitaciones Electorales</div><div class="videos">${PLAYLISTS.map(p => `<a class="video" href="${p.url}" target="_blank" rel="noopener" aria-label="${esc(p.t)}"><img src="${p.img}" alt="${esc(p.t)}"></a>`).join('')}</div>`;
  }
  function htmlCapacitacion() {
    return `<div class="etq-sup">MÓDULO DE CAPACITACIÓN</div><div class="h1">Guías Temáticas Didácticas</div><p class="sub">Estudie paso a paso regulaciones y bases jurídicas del TSE de forma sencilla.</p>
      <div class="grid-cap">${TEMAS.map((t, i) => `<div class="tarjeta acordeon"><button data-a="cap" data-i="${i}"><span class="ic-c">${ic(t[2])}</span><span class="t"><b>${esc(t[0])}</b><small>${esc(t[1])}</small></span>${ic(S.capAbierto === i ? 'arriba' : 'abajo')}</button>
        ${S.capAbierto === i ? `<div class="det"><p style="margin-top:0">${esc(t[3])}</p><button class="btn btn-o btn-full" data-a="preguntarTema" data-i="${i}">${URNITA.replace('<svg', '<svg style="width:22px;height:22px"')} Consultar en el asistente sobre este tema</button></div>` : ''}</div>`).join('')}</div>`;
  }
  function htmlAjustes() {
    const oscuro = S.tema === 'dark';
    const pr = INST.progreso;
    const tarjetaApp = `<div class="tarjeta ajuste"><div class="ajuste-cab"><span class="aviso-ic" style="background:var(--info);color:var(--primary)">${ic('bajar')}</span><div><b>App en este equipo</b><small>${INST.instalada ? 'La app ya está instalada' : 'Instálela para abrirla como una aplicación'}</small></div></div>
        ${puedeInstalar() ? `<button class="btn btn-p btn-full" data-a="instalar">${ic('bajar')} Instalar la app</button>` : (INST.instalada ? '' : '<p class="mini" style="margin:0 0 8px">Para instalarla use Chrome o Edge (Android y PC) o Safari (iPhone): menú del navegador → «Instalar app» o «Agregar a pantalla de inicio».</p>')}
        <div class="fila" style="margin-top:12px"><span class="t">Libros sin internet<small>${pr != null ? 'Descargando… ' + Math.round(pr * 100) + ' %' : LS.get('librosOffline', false) ? 'Los 12 libros están guardados en este equipo' : 'Guarda los 12 PDF (unos 60 MB) para leerlos sin conexión'}</small></span>
        ${pr != null ? '' : `<button class="btn btn-o" style="height:38px" data-a="descargarLibros">${LS.get('librosOffline', false) ? 'Actualizar' : 'Descargar'}</button>`}</div>
        ${pr != null ? `<div class="progreso" style="margin:6px 0 0"><i style="width:${Math.round(pr * 100)}%"></i></div>` : ''}</div>`;
    return `<div class="etq-sup">AJUSTES Y SISTEMA</div><div class="h1" style="margin-bottom:14px">Ajustes</div><div class="grid-aj">${tarjetaApp}
      <div class="tarjeta ajuste"><div class="ajuste-cab"><span class="ic-c aviso-ic" style="background:var(--info);color:var(--primary)">${ic(oscuro ? 'luna' : 'sol')}</span><div style="flex:1"><b>Tema de la aplicación</b><small>${oscuro ? 'Modo oscuro activo' : 'Modo claro activo'}</small></div>
        <button data-a="tema" aria-label="Cambiar tema" class="switch ${oscuro ? 'on' : ''}"></button></div></div>
      <div class="tarjeta ajuste"><div class="ajuste-cab"><span class="aviso-ic" style="background:var(--info);color:var(--primary)">${ic('texto')}</span><div><b>Tamaño del texto</b><small>Ajusta la legibilidad en toda la aplicación</small></div></div>
        <div class="opc3">${[[0.9, 'Pequeño'], [1, 'Mediano'], [1.15, 'Grande']].map(([v, n]) => `<button class="${S.fs === v ? 'on' : ''}" data-a="fs" data-v="${v}"><b style="font-size:${v}em">A</b><br>${n}</button>`).join('')}</div></div>
      <div class="tarjeta ajuste"><div class="ajuste-cab"><div><b>Vista de la Biblioteca</b><small>Cómo se muestran los libros</small></div></div>
        <div class="opc2"><button class="${S.vistaLib === 'carrusel' ? 'on' : ''}" data-a="vistaLib" data-v="carrusel">${ic('carrusel')}<br><b>Carrusel</b><small>Predeterminado. Un libro grande a la vez; desliza de lado sin fin</small></button>
        <button class="${S.vistaLib === 'lista' ? 'on' : ''}" data-a="vistaLib" data-v="lista">${ic('lista')}<br><b>Lista</b><small>Todos los libros uno debajo del otro, con buscador y filtros</small></button></div></div>
      <div class="tarjeta ajuste"><div class="ajuste-cab"><span class="aviso-ic" style="background:var(--info);color:var(--primary)">${ic('mic')}</span><div><b>Voz</b><small>Dictar consultas con el micrófono</small></div></div>
        <p class="mini" style="margin:0">En la web, el dictado usa el reconocimiento de voz del navegador (Chrome o Edge). Si su navegador no lo ofrece, el botón del micrófono no aparece.</p></div>
      <div class="tarjeta ajuste"><div class="ajuste-cab"><span class="aviso-ic" style="background:var(--info);color:var(--primary)">${ic('mazo')}</span><div><b>Información legal y privacidad</b><small>Aviso que aceptó al entrar</small></div></div>
        <button class="btn btn-o btn-full" data-a="verAviso">Ver aviso legal</button></div>
      ${EST.activo() ? (EST.rolPanel() ? `<div class="tarjeta ajuste"><div class="ajuste-cab"><span class="aviso-ic" style="background:var(--info);color:var(--primary)">${ic('grafica')}</span><div><b>Panel de ${EST.rolPanel() === 'admin' ? 'administración' : 'coordinación'}</b><small>Tablero de uso de la app${EST.rolPanel() === 'admin' ? ' y códigos' : ''}</small></div></div>
        <button class="btn btn-p btn-full" data-a="abrirPanel">${ic('grafica')} Abrir panel</button></div>`
      : `<div class="tarjeta ajuste"><div class="ajuste-cab"><span class="aviso-ic" style="background:var(--info);color:var(--primary)">${ic('candado')}</span><div><b>Acceso para coordinación</b><small>Solo para administradores y coordinadores</small></div></div>
        <form class="pv-acceso" data-form="accesoPanel" autocomplete="off"><label class="campo">${ic('llave')}<input name="codigo" autocomplete="off" placeholder="Código del panel" maxlength="128"></label><button class="btn btn-o">Entrar</button></form></div>`) : ''}
      <div class="tarjeta ajuste"><div class="ajuste-cab"><span class="aviso-ic" style="background:var(--info);color:var(--primary)">${ic('info')}</span><div><b>Acerca de</b><small>Versión ${CREDITOS.version} · Equipo creador y herramientas</small></div></div>
        <button class="btn btn-o btn-full" data-a="acercaDe">${ic('gente')} Ver créditos</button></div>
      <div class="tarjeta ajuste"><div class="ajuste-cab"><div><b>Contacto</b><small>Escríbanos si tiene dudas o sugerencias</small></div></div>
        <a class="fila" href="https://wa.me/50374018574" target="_blank" rel="noopener"><span style="color:#25D366">${ic('whats')}</span><span class="t">WhatsApp<small>+503 7401 8574</small></span>${ic('flecha')}</a>
        <a class="fila" href="mailto:ai.proyectoelectorial@gmail.com"><span style="color:#EA4335">${ic('mail')}</span><span class="t">Correo electrónico<small>ai.proyectoelectorial@gmail.com</small></span>${ic('flecha')}</a></div>
      <div class="tarjeta ajuste"><div class="ajuste-cab"><span class="aviso-ic" style="background:var(--errbg);color:var(--err)">${ic('borrar')}</span><div><b>Gestión de datos</b><small>Sus consultas se guardan solo en este navegador</small></div></div>
        <button class="btn btn-r btn-full" data-a="borrarHistorial">Borrar historial de consultas</button></div></div>`;
  }
  let FOTO = null;
  function verFoto(k) {
    cerrarFoto(); const f = CREDITOS.equipo[k]; if (!f) return; FOTO = k;
    const d = document.createElement('div'); d.className = 'cred-zoom'; d.dataset.a = 'cerrarFoto';
    d.innerHTML = `<figure><img src="${f.foto}" alt="Foto de ${esc(f.nombre)}"><figcaption><b>${esc(f.nombre)}</b><small>${esc(f.cargo)}</small></figcaption></figure>`;
    document.body.appendChild(d);
  }
  function cerrarFoto() { FOTO = null; document.querySelectorAll('.cred-zoom').forEach((x) => x.remove()); }
  function modalAcercaDe() {
    const av = (p, k) => p.foto
      ? `<button class="cred-av cred-foto" data-a="verFoto" data-i="${k}" aria-label="Ver foto de ${esc(p.nombre)}"><img src="${p.foto}" alt="" loading="lazy" onerror="this.remove()"><i>${esc(iniciales(p.nombre))}</i></button>`
      : `<span class="cred-av">${esc(iniciales(p.nombre))}</span>`;
    const persona = (p, cls, k) => `<div class="cred-p ${cls || ''}">${av(p, k)}<span><b>${esc(p.nombre)}</b><small>${esc(p.cargo)}</small></span></div>`;

    return `<div class="completa"><div class="completa-cab"><button class="ib" data-a="cerrarModal" aria-label="Volver">${ic('atras')}</button><div class="titulo"><b>Acerca de</b></div><span style="width:42px"></span></div>
      <div class="completa-cuerpo"><div class="ancho cred">
        <div class="tarjeta cred-cab"><img src="img/isotipo_02.png" alt=""><b>Asistente Electoral SV</b><small>Versión ${esc(CREDITOS.version)} · El Salvador</small>
          <p>Herramienta de apoyo para la jornada electoral: consulta de leyes, procedimientos de la JRV, test y material de capacitación.</p></div>
        <div class="etq-sup">EQUIPO CREADOR</div>
        <div class="tarjeta cred-lista">${CREDITOS.equipo.map((p, k) => persona(p, p.destacado ? 'jefe' : '', k)).join('')}</div>
        <div class="etq-sup">HERRAMIENTAS UTILIZADAS</div>
        <div class="tarjeta cred-her"><div class="cred-sub">Inteligencia artificial</div><div class="cred-chips">${CREDITOS.herramientas.map((h) => `<span class="chip">${esc(h)}</span>`).join('')}</div><p class="mini">${esc(CREDITOS.notaHerramientas)}</p>
          <div class="cred-sub">Programación</div><div class="cred-chips">${CREDITOS.programacion.map((h) => `<span class="chip">${esc(h)}</span>`).join('')}</div></div>
        <p class="mini cred-pie">© ${new Date().getFullYear()} Asistente Electoral SV. Información de apoyo; no sustituye a las leyes ni a las instrucciones oficiales del TSE.</p>
      </div></div></div>`;
  }
  function modalAviso() {
    return `<div class="completa"><div class="completa-cab"><button class="ib" data-a="cerrarModal">${ic('atras')}</button><div class="titulo"><b>Aviso legal</b></div><span style="width:42px"></span></div>
      <div class="completa-cuerpo"><div class="ancho tarjeta aviso-txt">${esc(D.aviso.aviso)}</div></div></div>`;
  }

  // ---------- Asistente (chat) ----------
  const SECCIONES = { 'SITUACIÓN DETECTADA': ['📌 SITUACIÓN DETECTADA', ''], '¿QUÉ HACER?': ['📋 ¿QUÉ HACER? — PROCEDIMIENTO', ''], '¿QUÉ NO HACER?': ['🚫 ¿QUÉ NO HACER? — ACCIONES PROHIBIDAS', 'no'], '¿QUIÉN PUEDE?': ['✅ ¿QUIÉN PUEDE?', ''], '¿QUIÉN NO PUEDE?': ['⛔ ¿QUIÉN NO PUEDE?', 'no'], '¿QUIÉN INTERVIENE?': ['👥 ¿QUIÉN INTERVIENE?', ''], 'CONDICIONES': ['📎 CONDICIONES', ''], 'FUNDAMENTO LEGAL': ['⚖️ FUNDAMENTO LEGAL', ''], 'ADVERTENCIA': ['⚠️ ADVERTENCIA', 'adv'], 'FUENTES': ['📚 FUENTES', ''] };
  const negrita = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  function htmlRespuesta(m) {
    const t = m.text;
    if (m.ley) {
      const lineas = t.split('\n'); let h = `<div class="tema-box"><small>${esc(lineas[0])}</small></div>`; let cur = null; const arts = [];
      for (const l of lineas.slice(1)) { if (/^(Código Electoral|Constitución) · Art\./.test(l)) { cur = { cab: l, lin: [] }; arts.push(cur); } else if (cur) cur.lin.push(l); }
      const pie = arts.length ? arts[arts.length - 1].lin.filter(x => x.trim()).pop() : '';
      for (const a of arts) {
        let lin = a.lin.filter(x => x !== pie || a !== arts[arts.length - 1]); while (lin.length && !lin[lin.length - 1].trim()) lin.pop();
        const ar = m.ley.find(x => a.cab.includes('Art. ' + x.n)) || {};
        h += `<div class="art"><b>${esc(a.cab)}</b>${ar.titulo ? `<div class="tit">${esc(ar.titulo)}</div>` : ''}${ar.cap ? `<div class="cap">${esc(ar.cap)}</div>` : ''}<p>${esc(ar.texto || lin.join('\n'))}</p>
          ${ar.pag ? `<button class="mini" style="color:var(--primary);text-decoration:underline;padding:4px 0" data-a="pdf" data-id="${ar.doc}" data-p="${ar.pag}">Ver en el PDF · pág. ${ar.pag}</button>` : ''}</div>`;
      }
      return h + `<div class="pie-r">${esc(pie)}</div>`;
    }
    const bloques = t.split('\n'); let h = '', sec = null, i = 0;
    const primera = bloques[0] || '';
    if (/Coincidencia encontrada/.test(primera)) h += `<div class="badge alta">✅ Coincidencia encontrada</div>`, i = 1;
    else if (/Coincidencia probable/.test(primera)) h += `<div class="badge media">ℹ️ Coincidencia probable</div>`, i = 1;
    else if (/^⚠️ No se encontró/.test(primera)) h += `<div class="badge baja">⚠️ Sin coincidencia en el banco de conocimiento</div>`;
    for (; i < bloques.length; i++) {
      const l = bloques[i];
      if (!l.trim()) continue;
      if (l.startsWith('Tema: ')) { h += `<div class="tema-box"><small>TEMA / SITUACIÓN</small><b>${esc(l.slice(6))}</b></div>`; continue; }
      if (SECCIONES[l.trim()]) { sec = l.trim(); const [n, c] = SECCIONES[sec]; h += `<div class="sec ${c}">${n}</div>`; continue; }
      let mm;
      if (sec === '¿QUÉ HACER?' && (mm = l.match(/^(\d+)\. (.*)$/))) { h += `<div class="num-paso"><i>${mm[1]}</i><span>${negrita(mm[2])}</span></div>`; continue; }
      if (/^[-•] /.test(l)) { h += `<div class="vineta ${sec === '¿QUÉ NO HACER?' || sec === '¿QUIÉN NO PUEDE?' ? 'no' : ''}"><span>${negrita(l.slice(2))}</span></div>`; continue; }
      if ((mm = l.match(/^(\d+)\. \*\*(.*)\*\*$/))) { h += `<button class="chips-sug" style="display:block;width:100%;text-align:left;margin:8px 0 2px" data-a="sug" data-v="${esc(mm[2])}"><b>${mm[1]}. ${esc(mm[2])}</b></button>`; continue; }
      if (l === 'Esta respuesta proviene exclusivamente del banco oficial de situaciones JSON.') { h += `<div class="pie-r">${esc(l)}</div>`; continue; }
      h += `<div class="m-txt">${negrita(l.replace(/^\s+/, ''))}</div>`;
    }
    if (m.pdf) h += `<button class="btn btn-o btn-full" style="margin-top:12px;height:40px" data-a="pdf" data-id="${m.pdf}" data-p="${m.pag}">${ic('pdf')} Ver fuente en el PDF (pág. ${m.pag})</button>`;
    if (m.prRel && m.prRel.length) h += `<div class="chips-sug"><span class="mini">Preguntas relacionadas</span>${m.prRel.map(s => `<button data-a="sug" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div>`;
    if (m.sug && m.sug.length) h += `<div class="chips-sug"><span class="mini">¿Quisiste decir…?</span>${m.sug.map(s => `<button data-a="sug" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div>`;
    return h;
  }
  // ---------- Preguntas y respuestas ----------
  function htmlTarjetaPR(p, sug) {
    return `<div class="tpr"><b class="tpr-q">${esc(p.pregunta)}</b>
      ${p.orientacionPractica ? '<span class="etq tpr-op">Orientación práctica</span>' : ''}
      <div class="tpr-r">${esc(p.respuesta)}</div>
      ${p.tengaCuidado ? `<div class="tpr-box cuidado"><b>Tenga cuidado:</b> ${esc(p.tengaCuidado)}</div>` : ''}
      ${p.paraPrecisar ? `<div class="tpr-box precisar"><b>Para precisar:</b> ${esc(p.paraPrecisar)}</div>` : ''}
      ${PreguntasRespuestas.agrupar(p).map(([ley, l]) => `<div class="tpr-ley"><small>${esc(ley)}</small><div>${l.map(a => `<button class="tpr-art" data-a="pdf" data-id="${esc(a.pdfDocId)}" data-p="${a.pagina}">${esc(a.mostrar)}</button>`).join('')}</div></div>`).join('')}
      ${sug && sug.length ? `<div class="chips-sug"><span class="mini">Preguntas relacionadas</span>${sug.map(s => `<button data-a="sug" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div>` : ''}</div>`;
  }
  // «¿No era lo que buscaba?»: abre WhatsApp con la consulta y lo que respondió el asistente, para mejorar el banco.
  const WHATSAPP = '50374018574';
  function htmlNoEra(m) {
    if (!m.consulta || /Ámbito de Consulta/.test(m.text)) return '';
    let tema = 'Sin coincidencia en el banco';
    if (m.preguntaRespuesta) { const p = PreguntasRespuestas.porId(m.preguntaRespuesta); tema = 'Pregunta ' + (p ? p.numero + ': ' + p.pregunta : m.preguntaRespuesta); }
    else if (m.ley) tema = 'Artículos ' + m.ley.map(a => a.n).join(', ');
    else { const t = (m.text.match(/^Tema: (.*)$/m) || [])[1]; if (t) tema = t; else if (m.opciones) tema = 'Varias opciones: ' + m.opciones.join(' / '); }
    const msg = 'Hola, el Asistente Electoral no respondió lo que buscaba.\n\nMi consulta: «' + m.consulta + '»\nRespuesta que recibí: ' + tema + '\n\nLo que yo quería saber: ';
    return `<a class="no-era" href="https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${ic('whats')}<span><b>¿No era lo que buscaba?</b><small>Envíenos su consulta por WhatsApp y la agregamos al asistente.</small></span></a>`;
  }
  // Bocina: un toque lee la respuesta, otro toque la detiene (el ícono cambia a «detener» mientras lee).
  let leyendo = false, turnoLectura = 0;
  function marcarBocina() {
    document.querySelectorAll('[data-a="leer"]').forEach(b => { b.innerHTML = ic(leyendo ? 'stop' : 'voz'); b.setAttribute('aria-label', leyendo ? 'Detener lectura' : 'Escuchar'); });
  }
  function leer(texto) {
    if (!('speechSynthesis' in window)) return;
    const turno = ++turnoLectura; speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(texto.replace(/[*✅ℹ️⚠️📌💡]/g, '')); u.lang = 'es-ES';
    // al cancelar, la lectura anterior también avisa que terminó: solo cuenta la lectura actual
    u.onend = u.onerror = () => { if (turno === turnoLectura && leyendo) { leyendo = false; marcarBocina(); } };
    leyendo = true; marcarBocina(); speechSynthesis.speak(u);
  }
  function detenerLectura() { leyendo = false; turnoLectura++; if ('speechSynthesis' in window) speechSynthesis.cancel(); marcarBocina(); }
  function htmlChat() {
    const vacio = !S.chat.length && !S.consultando;
    return `<div class="chat"><div class="chat-cab"><span class="av">${URNITA}</span><div class="t"><b>Asistente Electoral</b><br><small>Consulta situaciones de la JRV</small></div>
      <button class="ib" data-a="nuevaConsulta" aria-label="Nueva consulta">${ic('recargar')}</button><button class="ib cerrar-chat" data-a="chat" aria-label="Cerrar">${ic('cerrar')}</button></div>
      <div class="mensajes">${vacio ? `<div class="vacio">${URNITA.replace('<svg', '<svg style="width:72px;height:72px"')}<p>Escriba su consulta sobre la jornada electoral, un artículo del Código Electoral o de la Constitución.</p>
        <div class="sug">${['un votante llegó sin DUI', 'vigilante con un arma', 'art 113 del código electoral', 'constitución sobre el voto'].map(s => `<button data-a="sug" data-v="${s}">${s}</button>`).join('')}</div></div>` : ''}
      ${S.chat.map(m => m.de === 'yo' ? `<div class="m-user">${ic('info')}<span>${esc(m.text)}</span></div>` :
        `<div class="tarjeta m-bot"><div class="m-bot-cab">${ic('mazo')}<span>ORIENTACIÓN LEGAL ELECTORAL</span><button class="ib" style="width:34px;height:34px" data-a="leer" data-i="${S.chat.indexOf(m)}" aria-label="${leyendo ? 'Detener lectura' : 'Escuchar'}">${ic(leyendo ? 'stop' : 'voz')}</button><button class="ib" style="width:34px;height:34px" data-a="copiar" data-i="${S.chat.indexOf(m)}" aria-label="Copiar">${ic('copiar')}</button></div>${m.preguntaRespuesta && PreguntasRespuestas.porId(m.preguntaRespuesta) ? htmlTarjetaPR(PreguntasRespuestas.porId(m.preguntaRespuesta), m.sug) : htmlRespuesta(m)}${htmlNoEra(m)}</div>`).join('')}
      ${S.consultando ? `<div class="consultando"><div class="spinner" style="margin:0 auto 14px"></div>Consultando información…<small>Consultando leyes y normativa electoral salvadoreña…</small></div>` : ''}</div>
      <form class="entrada" data-form="chat" autocomplete="off"><textarea class="campo-chat" name="q" rows="1" placeholder="Escribe tu consulta…" autocomplete="off" autocorrect="on" spellcheck="true" enterkeyhint="send" aria-label="Escribe tu consulta" maxlength="500">${esc(borrador)}</textarea>
        ${('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) ? `<button type="button" class="redondo ${grabando ? 'grabando' : ''}" data-a="mic" aria-label="Dictar">${ic(grabando ? 'stop' : 'mic')}</button>` : ''}
        <button class="redondo env" aria-label="Enviar">${ic('enviar')}</button></form></div>`;
  }
  function preguntar(q) {
    q = q.trim(); if (!q || S.consultando) return;
    if (/^[1-3]$/.test(q)) { const ult = [...S.chat].reverse().find(m => m.de === 'bot' && m.opciones); if (ult && ult.opciones[+q - 1]) q = ult.opciones[+q - 1]; }
    // Cada consulta empieza con el chat limpio: solo se muestra la pregunta nueva y su respuesta.
    if (leyendo) detenerLectura();
    S.chat = [{ de: 'yo', text: q }]; S.consultando = true; rerenderChat(); EST.sumar('consultas');
    setTimeout(() => {
      const m = responder(q);
      m.consulta = q; S.chat = [S.chat[0], m]; S.consultando = false;
      LS.set('historial', S.chat); rerenderChat();
    }, 350);
  }
  /** Orden: a) pregunta exacta  b) Código Electoral / Constitución  c) Preguntas y respuestas  d) motor de situaciones.
      La consulta se traduce del caliche (q2) para buscar; los artículos se buscan con el texto original. */
  function responder(q) {
    const PRR = PreguntasRespuestas, q2 = Caliche.traducir(q);
    let pr = PRR.exacta(q) || PRR.exacta(q2), rel = null, r = null;
    if (!pr) {
      const ley = MotorElectoral.preguntar(q);
      // Si la consulta es el título exacto de una situación, manda la situación y no la búsqueda por tema de la ley.
      const esTitulo = ley.ley && ley.ley.kind !== 'NUM' && MotorElectoral.situaciones().some(s => Similitud.limpia(s.titulo) === Similitud.limpia(q));
      if (ley.ley && !esTitulo) r = ley;
      else {
        r = MotorElectoral.preguntar(q2, { sinLey: true });
        // Temas que no son electorales no pasan al banco de preguntas.
        if (!(r.resultado && r.resultado.offTopic)) { const b = PRR.buscar(q2); if (b) { pr = b.pregunta; rel = b.relacionadas; r = null; } }
      }
    }
    if (pr) {
      if (!rel) rel = (PRR.buscar(q2) || {}).relacionadas || [];
      const a0 = pr.articulos[0];
      return { de: 'bot', text: PRR.textoPlano(pr), sug: rel.slice(0, 3).map(x => x.pregunta), pdf: a0 ? a0.pdfDocId : null, pag: a0 ? a0.pagina : 1, preguntaRespuesta: pr.id };
    }
    const m = { de: 'bot', text: r.ley ? r.text : r.text.split('"' + q2 + '"').join('"' + q + '"'), sug: r.suggestions, pdf: r.pdfDocId, pag: r.pdfPage };
    if (r.ley) { m.ley = r.ley.articles.map(a => ({ n: a.numero, titulo: a.titulo, cap: a.capitulo, texto: a.textoLegible, doc: a.pdfDocId, pag: a.paginaPdf })); m.pdf = null; return m; }
    if (r.resultado.ambiguous) m.opciones = r.resultado.options.map(o => o.titulo);
    if (!r.resultado.top) m.pdf = null;
    if (r.resultado.top) {
      // Apoyo al banco actual: preguntas parecidas que citan la misma página de ley que la situación.
      const top = r.resultado.top, pags = new Set(top.r.fuentesDoc.map(f => f.pdfDocId + '@' + f.pagina));
      m.prRel = PRR.relacionadas([top.titulo, q2], 50, 0.3).filter(x => x.articulos.some(a => pags.has(a.pdfDocId + '@' + a.pagina))).slice(0, 3).map(x => x.pregunta);
    } else if (!r.resultado.offTopic) {
      // Sin coincidencia: se ofrecen las preguntas del banco que más se parecen, para que la persona elija.
      m.prRel = PRR.relacionadas([q2], 3, 0.3).map(x => x.pregunta);
    }
    return m;
  }
  // Dictado por voz: el texto aparece en el cuadro mientras la persona habla y se queda ahí para revisarlo y enviarlo.
  let grabando = false, rec = null, borrador = '';
  const ponerTexto = (t) => { borrador = t; document.querySelectorAll('.campo-chat').forEach(i => { i.value = t; i.style.height = ''; i.style.height = Math.min(i.scrollHeight, 110) + 'px'; }); };
  const ERRORES_MIC = {
    'not-allowed': 'Permita el uso del micrófono para este sitio en el navegador.',
    'service-not-allowed': 'Permita el uso del micrófono para este sitio en el navegador.',
    'audio-capture': 'No se encontró un micrófono en este equipo.',
    'no-speech': 'No se escuchó nada. Toque el micrófono y hable cerca del teléfono.',
    'network': 'El dictado por voz necesita internet.',
  };
  function microfono(idioma) {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!R) { toast('Este navegador no permite dictar. Use Chrome.'); return; }
    if (grabando && rec) { rec.stop(); return; }
    const antes = borrador ? borrador.trim() + ' ' : '';
    rec = new R(); rec.lang = idioma || 'es-SV'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
    rec.onresult = (e) => { let t = ''; for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; ponerTexto((antes + t).slice(0, 500)); };
    rec.onerror = (e) => {
      grabando = false;
      if (e.error === 'language-not-supported' && rec.lang !== 'es-US') { rec.onend = null; microfono('es-US'); return; }
      if (e.error !== 'aborted') toast(ERRORES_MIC[e.error] || 'No se pudo usar el micrófono.');
    };
    rec.onend = () => {
      grabando = false; rerenderChat();
      const i = document.querySelector(esPC() ? '#panelChat .campo-chat' : '#chatModal .campo-chat') || document.querySelector('.campo-chat');
      if (i && borrador) { i.style.height = Math.min(i.scrollHeight, 110) + 'px'; i.focus(); i.setSelectionRange(borrador.length, borrador.length); }
    };
    try { rec.start(); grabando = true; rerenderChat(); } catch (err) { grabando = false; toast('No se pudo usar el micrófono.'); }
  }
  const esPC = () => matchMedia('(min-width: 1200px)').matches;
  function abrirChat(con) {
    if (esPC()) { if (con) preguntar(con); const i = document.querySelector('#panelChat .campo-chat'); if (i) i.focus(); return; }
    EST.sumar('asistente'); S.chatAbierto = true; render(); if (con) preguntar(con);
  }

  // ---------- Eventos ----------
  document.addEventListener('click', (e) => {
    const tab = e.target.closest('[data-tab]');
    if (tab) { EST.sumar(tab.dataset.tab); S.tab = tab.dataset.tab; S.cajon = false; render(); const sc = document.getElementById('scroll'); if (sc) sc.scrollTop = 0; window.scrollTo(0, 0); return; }
    const enl = e.target.closest('a.video, a.no-era'); if (enl) EST.sumar(enl.classList.contains('video') ? 'youtube' : 'whatsapp');
    const el = e.target.closest('[data-a]'); if (!el) return;
    const a = el.dataset.a, v = el.dataset.v;
    switch (a) {
      case 'tema': S.tema = S.tema === 'dark' ? 'light' : 'dark'; LS.set('tema', S.tema); aplicarTema(); if (document.querySelector('.shell')) render(); else siguiente(); break;
      case 'aceptar': LS.set('aviso', true); LS.set('avisoVersion', VERSION_AVISO); siguiente(); break;
      case 'rechazar': $app.innerHTML = `<div class="pantalla-centro"><div class="tarjeta login-card"><h3>Consentimiento Requerido</h3><p class="sub">Para utilizar Asistente Electoral SV es necesario aceptar los Términos y Condiciones y la Política de Privacidad.</p><button class="btn btn-p btn-full" data-a="volverAviso">Volver al aviso</button></div></div>`; break;
      case 'volverAviso': pantallaAviso(); break;
      case 'cajon': S.cajon = !S.cajon; render(); break;
      case 'recargar': S.tab = 'biblioteca'; render(); break;
      case 'chat': if (leyendo) detenerLectura(); if (S.chatAbierto) { S.chatAbierto = false; render(); } else abrirChat(); break;
      case 'nuevaConsulta': if (leyendo) detenerLectura(); S.chat = []; LS.set('historial', []); rerenderChat(); break;
      case 'sug': preguntar(v); break;
      case 'mic': microfono(); break; // sin idioma: usa es-SV
      case 'copiar': { const m = S.chat[+el.dataset.i]; if (m && navigator.clipboard) navigator.clipboard.writeText(m.text).then(() => toast('Respuesta copiada')); break; }
      case 'leer': { if (leyendo) detenerLectura(); else { const m = S.chat[+el.dataset.i]; if (m) leer(m.text); } break; }
      case 'libCat': S.libCat = v; rerenderContenido(); break;
      case 'buscarLibro': { EST.sumar('buscar'); const l = D.libros.find(x => x.id === el.dataset.id); VisorPDF.abrir(l.id, l.titulo, 1, '', true); break; }
      case 'pdf': { EST.sumar('pdf'); const l = D.libros.find(x => x.id === el.dataset.id) || { titulo: (PORTADAS[el.dataset.id] || ['', 'Documento'])[1] }; VisorPDF.abrir(el.dataset.id, l.titulo, +(el.dataset.p || 1)); break; }
      case 'instalar': instalar(); break;
      case 'ubicSi': LS.set('ubicPreg', true); rerenderContenido(); EST.pedirUbicacion().then(ok => toast(ok ? 'Gracias. Solo se guardó el departamento.' : 'No se activó la ubicación.')); break;
      case 'ubicNo': LS.set('ubicPreg', true); rerenderContenido(); break;
      case 'abrirPanel': S.tab = 'panel'; render(); break;
      case 'cerrarBanner': LS.set('bannerInstalar', 'no'); rerenderContenido(); break;
      case 'descargarLibros': descargarLibros(); break;
      case 'cerrarModal': cerrarFoto(); S.modal = null; rerenderModal(); break;
      case 'examen': nuevoExamen(); break;
      case 'resp': EX.r[EX.i] = +el.dataset.k; rerenderModal(); break;
      case 'sigEx': if (EX.i < 24) EX.i++; else { EX.fin = true; EST.sumar('examen'); } rerenderModal(); break;
      case 'estudio': ES = { q: '', cat: 'Todas', todas: false, vis: {} }; S.modal = modalEstudio; rerenderModal(); break;
      case 'estCat': ES.cat = v; rerenderModal(); break;
      case 'estTodas': ES.todas = !ES.todas; rerenderModal(); break;
      case 'verResp': ES.vis[+el.dataset.i] = true; rerenderModal(); break;
      case 'casos': CA = 0; S.modal = modalCasos; rerenderModal(); break;
      case 'caso': CA = Math.max(0, Math.min(D.casos.length - 1, CA + +el.dataset.d)); rerenderModal(); document.querySelector('.completa-cuerpo').scrollTop = 0; break;
      case 'cambiarCargo': S.modal = modalCargos; rerenderModal(); break;
      case 'cargo': S.cargo = v; LS.set('cargo', v); S.modal = null; rerenderModal(); rerenderContenido(); break;
      case 'pasoModo': S.pasoModo = v; rerenderContenido(); break;
      case 'etapa': { const k = el.dataset.k; const i0 = (S.pasoModo === 'mio' ? (D.pasos.cargos.find(x => x.id === S.cargo) || {}).etapas : D.pasos.jornada) || []; const first = i0[0] && ((S.pasoModo === 'mio' ? S.cargo : 'JORNADA') + i0[0].id) === k; S.abiertas[k] = !(S.abiertas[k] ?? first); rerenderContenido(); break; }
      case 'tarea': { const id = el.dataset.id; if (S.hechas[id]) delete S.hechas[id]; else S.hechas[id] = true; LS.set('hechas', S.hechas); rerenderContenido(); break; }
      case 'cap': S.capAbierto = S.capAbierto === +el.dataset.i ? -1 : +el.dataset.i; rerenderContenido(); break;
      case 'preguntarTema': abrirChat(TEMAS[+el.dataset.i][4]); break;
      case 'fs': S.fs = +v; LS.set('fs', S.fs); aplicarTema(); rerenderContenido(); break;
      case 'vistaLib': S.vistaLib = v; LS.set('vistaLib', v); rerenderContenido(); break;
      case 'verAviso': S.modal = modalAviso; rerenderModal(); break;
      case 'acercaDe': S.cajon = false; cerrarFoto(); S.modal = modalAcercaDe; render(); break;
      case 'verFoto': verFoto(+el.dataset.i); break;
      case 'cerrarFoto': cerrarFoto(); break;
      case 'borrarHistorial': if (confirm('¿Borrar el historial de consultas de este navegador?')) { S.chat = []; LS.set('historial', []); rerenderChat(); toast('Historial borrado'); } break;
    }
  });
  document.addEventListener('submit', async (e) => {
    const f = e.target;
    if (f.dataset.form === 'accesoPanel') {
      e.preventDefault(); const codigo = f.codigo.value.trim().toUpperCase(); if (!codigo) return;
      const b = f.querySelector('button'); b.disabled = true;
      if (!EST.activo()) { toast('El panel aún no está activado en este sitio (falta conectar Firebase).'); return; }
      try { const rol = await EST.accesoPanel(codigo); if (rol) { S.tab = 'panel'; render(); toast(rol === 'admin' ? 'Bienvenido, administrador' : 'Bienvenido, coordinador'); } else { toast('El código no es válido para el panel.'); b.disabled = false; } }
      catch (err) { toast(err.sinInternet ? 'Necesita internet para entrar al panel.' : 'No se pudo conectar. Intente de nuevo.'); b.disabled = false; }
      return;
    }
    if (f.dataset.form === 'chat') { e.preventDefault(); if (grabando && rec) rec.abort(); const i = f.querySelector('.campo-chat'); const q = i.value; i.value = ''; i.style.height = ''; borrador = ''; preguntar(q); }
  });
  document.addEventListener('input', (e) => {
    if (e.target.id === 'libQ') { S.libQ = e.target.value; const pos = e.target.selectionStart; rerenderContenido(); const n = document.getElementById('libQ'); n.focus(); n.setSelectionRange(pos, pos); }
    if (e.target.id === 'estQ') { ES.q = e.target.value; const pos = e.target.selectionStart; rerenderModal(); const n = document.getElementById('estQ'); n.focus(); n.setSelectionRange(pos, pos); }
  });
  // Cuadro del chat: es un textarea (no un campo de formulario) para que Chrome no muestre su barra de autocompletar.
  document.addEventListener('keydown', (e) => {
    if (e.target.classList && e.target.classList.contains('campo-chat') && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); e.target.form.requestSubmit(); }
  });
  document.addEventListener('input', (e) => {
    if (e.target.classList && e.target.classList.contains('campo-chat')) { borrador = e.target.value; e.target.style.height = ''; e.target.style.height = Math.min(e.target.scrollHeight, 110) + 'px'; }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (FOTO != null) { cerrarFoto(); } else if (S.modal) { S.modal = null; rerenderModal(); } else if (S.chatAbierto) { S.chatAbierto = false; render(); } else if (S.cajon) { S.cajon = false; render(); } } });

  if ('serviceWorker' in navigator && location.protocol !== 'file:') window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  window.addEventListener('aesv-panel-salir', () => { if (window.Panel) Panel.reiniciar(); S.tab = 'ajustes'; render(); toast('Sesión del panel cerrada'); });
  cargarDatos().then(siguiente).catch(() => { $app.innerHTML = '<div class="pantalla-centro"><p>No se pudieron cargar los datos. Abra el sitio desde un servidor web (no con doble clic al archivo).</p></div>'; });
})();
