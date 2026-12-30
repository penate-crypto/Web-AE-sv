// Crea o actualiza los accesos del panel (administradores y coordinadores).
//
// Uso (en la computadora del ingeniero, NO en el sitio web):
//   1. npm install firebase-admin        (una sola vez, dentro de esta carpeta)
//   2. Descargue la llave de servicio: consola de Firebase → Configuración del proyecto →
//      Cuentas de servicio → «Generar nueva clave privada». Guárdela FUERA del repositorio.
//   3. Haga una copia de accesos_ejemplo.csv con los códigos reales (tampoco la suba a GitHub).
//   4. node crear_accesos.mjs ruta/a/accesos.csv ruta/a/llave-servicio.json
//
// Cada fila del CSV: codigo,rol,nombre   (rol = admin o coordinador)
// - El mismo código se puede usar en todos los equipos que se quiera.
// - Volver a correr el script con el mismo código actualiza su rol o nombre.
// - Para quitar un acceso: ponga «quitar» en la columna rol y corra el script.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import admin from 'firebase-admin';

const [csv, llave] = process.argv.slice(2);
if (!csv) { console.error('Uso: node crear_accesos.mjs accesos.csv llave-servicio.json'); process.exit(1); }

const DOMINIO = 'panel.aesv.app';    // debe ser igual al de js/estadisticas.js
const correo = (codigo) => 'p' + createHash('sha256').update('aesv-panel:' + codigo).digest('hex').slice(0, 24) + '@' + DOMINIO;

if (process.env.FIREBASE_AUTH_EMULATOR_HOST) admin.initializeApp({ projectId: process.env.GCLOUD_PROJECT || 'demo-aesv' });
else {
  if (!llave) { console.error('Falta la llave de servicio (archivo .json).'); process.exit(1); }
  const cuenta = JSON.parse(readFileSync(llave, 'utf8'));
  admin.initializeApp({ credential: admin.credential.cert(cuenta), projectId: cuenta.project_id });
}
const auth = admin.auth();

const filas = readFileSync(csv, 'utf8').split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'));
if (/^codigo\s*,/i.test(filas[0] || '')) filas.shift();

let ok = 0, errores = 0;
for (const fila of filas) {
  const [codigoCrudo, rolCrudo, ...resto] = fila.split(',');
  const codigo = (codigoCrudo || '').trim().toUpperCase();     // la app usa el código en mayúsculas
  const rol = (rolCrudo || '').trim().toLowerCase();
  const nombre = resto.join(',').trim();
  const email = correo(codigo);
  try {
    if (codigo.length < 8) throw new Error('el código debe tener al menos 8 caracteres');
    if (rol === 'quitar') {
      const u = await auth.getUserByEmail(email).catch(() => null);
      if (u) await auth.deleteUser(u.uid);
      console.log(`  quitado     ${nombre || '(sin nombre)'}`); ok++; continue;
    }
    if (!['admin', 'coordinador'].includes(rol)) throw new Error('el rol debe ser admin, coordinador o quitar');
    let u = await auth.getUserByEmail(email).catch(() => null);
    if (u) u = await auth.updateUser(u.uid, { password: codigo, displayName: nombre || null, disabled: false });
    else u = await auth.createUser({ email, password: codigo, displayName: nombre || undefined });
    await auth.setCustomUserClaims(u.uid, { rol });
    console.log(`  listo       ${rol.padEnd(12)} ${nombre || '(sin nombre)'}`); ok++;
  } catch (e) {
    console.log(`  ERROR       ${nombre || codigo.slice(0, 3) + '…'}: ${e.message}`); errores++;
  }
}
console.log(`\n${ok} accesos procesados, ${errores} con error.`);
process.exit(errores ? 1 : 0);
