/* SofaClub360 · Appsis360 · GpM1978 */
(function () {
'use strict';
const VERSION = '1.6.1', FECHA = '02/01/2027';
const API = 'https://tvfcohlmputcscmqyllw.supabase.co', CLAVE_PUB = 'sb_publishable_QvPHDQ6dEvkTzUUj3Rru7Q_FiFBjKiL'; // clave pública
const WEB = 'https://sofaclub360.appsis360.com/', EJ = window.EJEMPLO360;
const $ = s => document.querySelector(s), app = $('#app');

/* ---------- Plantillas: todo lo que se inserta se escapa, salvo lo creado con h ---------- */
class Crudo { constructor(s) { this.s = s; } }
const esc = s => String(s).replace(/[&<>"'`]/g, c => '&#' + c.charCodeAt(0) + ';');
const val = v => v == null || v === false || v === true ? '' : v instanceof Crudo ? v.s : Array.isArray(v) ? v.map(val).join('') : esc(v);
const h = (t, ...v) => new Crudo(t.reduce((a, x, i) => a + x + (i < v.length ? val(v[i]) : ''), ''));
const crudo = s => new Crudo(s); // solo para dibujos propios

/* ---------- Guardado en el dispositivo ---------- */
const lee = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const pon = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { podarFichas(0); try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (x) { toast('No queda espacio en este dispositivo para guardar los cambios.'); return false; } } };
const VACIO = { nombre: '', personas: [], titulos: [], opiniones: [] };
let E = null;
function cargar() {
  E = Object.assign({ listas: [], actual: null, ranking: null, recorrido: false, promoNo: false, nombre: '', no: [], avisos: {} }, lee('sc360:estado', {}));
  if (!Array.isArray(E.no)) E.no = [];
  E.avisos = Object.assign({ on: false, nuevas: true, semana: true, fechas: true, firma: '', recs: [], rec: null, no: false }, E.avisos); if (!Array.isArray(E.avisos.recs)) E.avisos.recs = [];
  E.listas = (Array.isArray(E.listas) ? E.listas : []).filter(l => l && typeof l.codigo === 'string');
  for (const l of E.listas) { l.cola = Array.isArray(l.cola) ? l.cola : []; l.base = Object.assign({}, VACIO, lee('sc360:l:' + l.codigo, {})); }
}
const guardar = () => pon('sc360:estado', Object.assign({}, E, { listas: E.listas.map(l => { const c = Object.assign({}, l); delete c.base; delete c.vista; return c; }) }));
const guardarBase = l => pon('sc360:l:' + l.codigo, l.base);
try { Object.keys(localStorage).forEach(k => { if (k.startsWith('sc360:f:')) localStorage.removeItem(k); }); } catch (e) {} // fichas de versiones anteriores, sin edad ni países
function podarFichas(max) {
  const ks = Object.keys(localStorage).filter(k => k.startsWith('sc360:g:'));
  if (ks.length <= max) return;
  ks.map(k => [k, lee(k, {}).t || 0]).sort((a, b) => a[1] - b[1]).slice(0, ks.length - max).forEach(x => localStorage.removeItem(x[0]));
}
const nuevoId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');
const hoy = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

/* ---------- Datos de una lista: lo del servidor más los cambios que aún no han salido ---------- */
function aplicar(b, o) {
  const poner = (x, campos) => campos.forEach(c => { if (c in o) { if (o[c] == null) delete x[c]; else x[c] = o[c]; } });
  if (o.op === 'lista.nombre') b.nombre = o.nombre;
  else if (o.op === 'persona.poner') { let p = b.personas.find(x => x.id === o.id); if (!p) b.personas.push(p = { id: o.id, color: 0 }); poner(p, ['nombre', 'color']); }
  else if (o.op === 'persona.quitar') { b.personas = b.personas.filter(x => x.id !== o.id); b.opiniones = b.opiniones.filter(x => x.persona !== o.id); }
  else if (o.op === 'titulo.poner') { let t = b.titulos.find(x => x.id === o.id); if (!t) b.titulos.unshift(t = { id: o.id, estado: 'pendiente', creado: new Date().toISOString() }); poner(t, ['tipo', 'tmdb', 'titulo', 'anio', 'cartel', 'arte', 'duracion', 'temporadas', 'estado', 'recomienda', 'anadio']); }
  else if (o.op === 'titulo.quitar') { b.titulos = b.titulos.filter(x => x.id !== o.id); b.opiniones = b.opiniones.filter(x => x.titulo !== o.id); }
  else if (o.op === 'opinion.poner') { let p = b.opiniones.find(x => x.titulo === o.titulo && x.persona === o.persona); if (!p) b.opiniones.push(p = { titulo: o.titulo, persona: o.persona, visto: false, caps: {} }); poner(p, ['visto', 'fecha', 'donde', 'plataforma', 'nota', 'comentario', 'caps']); p.cambiado = new Date().toISOString(); }
  else if (o.op === 'opinion.quitar') b.opiniones = b.opiniones.filter(x => !(x.titulo === o.titulo && x.persona === o.persona));
}
function D(l) {
  if (!l.vista) { const b = JSON.parse(JSON.stringify(l.base)); l.cola.forEach(o => aplicar(b, o)); b.op = new Map(b.opiniones.map(o => [o.titulo + '|' + o.persona, o])); l.vista = b; }
  return l.vista;
}
const L = () => E.listas.find(l => l.codigo === E.actual) || E.listas[0] || null;
const yo = l => D(l).personas.find(p => p.id === l.persona);
const opi = (l, t, p) => D(l).op.get(t + '|' + p);
const tit = (l, id) => D(l).titulos.find(t => t.id === id);
function cambiar(l, ...ops) {
  if (l.ejemplo) { ops.forEach(o => aplicar(l.base, o)); guardarBase(l); } else { l.cola.push(...ops); guardar(); }
  l.vista = null;
  if (!l.ejemplo) { sinc(l); avisosCambio(); }
}

/* ---------- Servidor ---------- */
const corre = new Map(); // listas que se están sincronizando
let enLinea = navigator.onLine !== false;
async function pedir(url, cuerpo) {
  const c = new AbortController(), r = setTimeout(() => c.abort(), 15000);
  try {
    const res = await fetch(API + url, { method: 'POST', headers: { apikey: CLAVE_PUB, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo), signal: c.signal, credentials: 'omit' });
    const j = await res.json().catch(() => null);
    marcaLinea(true);
    return j && typeof j === 'object' && (res.ok || j.error) ? j : { error: 'servidor' };
  } catch (e) { marcaLinea(false); return { error: 'red' }; } finally { clearTimeout(r); }
}
function marcaLinea(si) { if (enLinea !== si) { enLinea = si; const a = $('#linea'); if (a) a.hidden = si; } }
const rpc = (f, a) => pedir('/rest/v1/rpc/' + f, a);
const MENSAJES = { red: 'No hay conexión. Inténtalo en un momento.', servidor: 'El servidor no responde. Inténtalo en un momento.', tope: 'Has hecho muchos cambios seguidos. Espera un rato y vuelve a probar.', ritmo: 'Hay mucha gente usando la app. Prueba en unos minutos.', lleno: 'Ahora mismo no se puede guardar más. Prueba más tarde.', enlace: 'Ese enlace no funciona. Pide que te lo vuelvan a enviar.', no_valido: 'Revisa los datos: hay algo que no se puede guardar.', tmdb: 'La búsqueda no responde. Prueba en un momento o apúntala a mano.', no_existe: 'No se ha encontrado.' };
const mensaje = e => MENSAJES[e] || MENSAJES.servidor;

async function sinc(l) {
  if (!l || l.ejemplo || l.perdida) return;
  if (corre.has(l.codigo)) { corre.set(l.codigo, true); return; }
  corre.set(l.codigo, false);
  let cambio = false;
  try {
    while (l.cola.length && !(l.espera > Date.now())) {
      const lote = l.cola.slice(0, 50), r = await rpc('sc360_cambiar', { p_codigo: l.codigo, p_clave: l.clave, p_ops: lote });
      if (r.error === 'enlace') { l.perdida = true; cambio = true; break; }
      if (r.error === 'no_valido') { l.cola.splice(0, lote.length); cambio = true; toast(mensaje('no_valido')); continue; }
      if (r.error) { if (r.error !== 'red') { l.espera = Date.now() + 60000; toast(mensaje(r.error) + ' Tus cambios no se pierden.'); } break; }
      l.cola.splice(0, lote.length); delete l.espera;
      let mal = '';
      (r.res || []).forEach((x, i) => {
        if (x === 'ok') aplicar(l.base, lote[i]);
        else if (String(x).startsWith('duplicado:')) { const de = lote[i].id, a = x.slice(10); for (const o of l.cola.concat(lote.slice(i + 1))) { if (o.titulo === de) o.titulo = a; if (o.id === de) o.id = a; } mal = 'Ese título ya estaba en la lista.'; }
        else if (x === 'lleno' || x === 'tope') mal = x === 'tope' ? 'La lista ha llegado a su máximo.' : mensaje('lleno');
        else if (x === 'no_valido') mal = mensaje('no_valido');
      });
      if (mal) toast(mal);
      guardarBase(l); cambio = true;
    }
    if (!l.perdida) {
      const d = await rpc('sc360_leer', { p_codigo: l.codigo, p_clave: l.clave, p_rev: l.rev || 0 });
      if (d.error === 'enlace') { l.perdida = true; cambio = true; }
      else if (!d.error && !d.igual) { l.rev = d.rev; l.base = { nombre: d.nombre, personas: d.personas || [], titulos: d.titulos || [], opiniones: d.opiniones || [] }; l.nombre = d.nombre; guardarBase(l); cambio = true; }
    }
  } finally {
    const otra = corre.get(l.codigo); corre.delete(l.codigo);
    if (E.listas.includes(l)) { guardar(); if (cambio) { l.vista = null; refrescar(); } if (otra) sinc(l); }
  }
}
let toque = Date.now(), ultimo = 0;
['pointerdown', 'keydown'].forEach(t => addEventListener(t, () => { toque = Date.now(); }, { passive: true }));
setInterval(() => { if (document.visibilityState !== 'visible') return; const cada = Date.now() - toque < 120000 ? 5000 : 20000; if (Date.now() - ultimo >= cada) { ultimo = Date.now(); sinc(L()); } }, 1000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') E.listas.forEach(sinc); });
addEventListener('online', () => E.listas.forEach(sinc));
addEventListener('storage', e => { if (e.key && e.key.startsWith('sc360:') && !e.key.startsWith('sc360:g:') && !corre.size) { cargar(); refrescar(); } });

/* ---------- Fichas de TMDB, guardadas un día en el dispositivo ---------- */
const pidiendo = new Set();
const fichaDe = (tipo, id) => (lee('sc360:g:' + tipo + ':' + id, null) || {}).d;
function traer(l, clave, cuerpo, alLlegar) { // devuelve lo guardado y, si es viejo, lo pide
  if (l.ejemplo) return null;
  const k = 'sc360:g:' + clave, g = lee(k, null);
  if ((!g || Date.now() - g.t > 864e5) && !pidiendo.has(k) && !l.perdida) {
    pidiendo.add(k);
    pedir('/functions/v1/sc360-tmdb', Object.assign({ codigo: l.codigo, clave: l.clave }, cuerpo)).then(d => {
      setTimeout(() => pidiendo.delete(k), d.error ? 30000 : 0);
      if (!d.error) { podarFichas(250); pon(k, { d, t: Date.now() }); if (alLlegar) alLlegar(); else refrescar(); }
    });
  }
  return g && g.d;
}
const ficha = (l, t) => !t.tmdb ? null : l.ejemplo ? EJ.ficha(t.tipo, t.tmdb) : traer(l, t.tipo + ':' + t.tmdb, { accion: 'ficha', tipo: t.tipo, id: t.tmdb });
const temporada = (l, t, n) => !t.tmdb ? null : l.ejemplo ? EJ.temporada(t.tmdb, n) : traer(l, 't:' + t.tmdb + ':' + n, { accion: 'temporada', id: t.tmdb, n });
const salidas = f => ((f && f.temporadas) || []).filter(s => s.caps > 0 && s.fecha && s.fecha <= hoy());

const parecidas = (l, x) => l.ejemplo ? EJ.parecidas(x.tipo, x.tmdb) : traer(l, 'p:' + x.tipo + ':' + x.tmdb, { accion: 'parecidas', tipo: x.tipo, id: x.tmdb });
const porFiltro = f => ({ tipo: f.tipo || 'todo', gen: f.gen || '', pais: f.pais || '', edad: f.edad === '' || f.edad == null ? null : Number(f.edad) });
const novedades = (l, que, f = {}) => l.ejemplo ? EJ.novedades(que) : traer(l, 'n:' + que + (cuantos(f) ? ':' + JSON.stringify(porFiltro(f)) : ''), Object.assign({ accion: 'novedades', que }, porFiltro(f)));

/* ---------- Filtros: un solo botón y una ventana, para la lista, la búsqueda y Descubrir ---------- */
// [clave, nombre, géneros de película en TMDB, géneros de serie]
const GEN = [['accion', 'Acción y aventura', [28, 12], [10759]], ['animacion', 'Animación', [16], [16]], ['comedia', 'Comedia', [35], [35]], ['crimen', 'Crimen', [80], [80]], ['documental', 'Documental', [99], [99]], ['drama', 'Drama', [18], [18]], ['familia', 'Familiar e infantil', [10751], [10751, 10762]], ['fantasia', 'Fantasía y ciencia ficción', [14, 878], [10765]], ['historia', 'Historia y guerra', [36, 10752], [10768]], ['musica', 'Música (solo pelis)', [10402], []], ['oeste', 'Oeste', [37], [37]], ['romance', 'Romance (solo pelis)', [10749], []], ['suspense', 'Suspense y misterio', [53, 9648], [9648]], ['terror', 'Terror (solo pelis)', [27], []]];
const PAISES = ['ES', 'DE', 'AR', 'AU', 'BE', 'BR', 'CA', 'CL', 'CN', 'CO', 'KR', 'DK', 'US', 'FR', 'IN', 'IE', 'IT', 'JP', 'MX', 'NO', 'PL', 'PT', 'GB', 'SE', 'TR'];
let nomPais = c => c; try { const d = new Intl.DisplayNames(['es'], { type: 'region' }); nomPais = c => d.of(c); } catch (e) { /* navegador antiguo: se queda el código */ }
const EDADES = [['0', 'Todos los públicos'], ['7', 'Hasta 7 años'], ['12', 'Hasta 12 años'], ['16', 'Hasta 16 años']];
const TIPOS = [['serie', 'Series'], ['peli', 'Películas']];
const CAMPOS = { lista: ['tipo', 'gen', 'edad', 'pais', 'plat', 'actor'], buscar: ['tipo', 'gen', 'edad', 'pais', 'actor'], descubrir: ['tipo', 'gen', 'edad', 'pais'], noche: ['gen', 'edad', 'pais', 'plat'] };
const FI = { lista: {}, buscar: {}, descubrir: {}, noche: {} }; // se olvidan al cerrar la app
const cuantos = f => Object.keys(f).filter(k => f[k]).length;
const llano = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
function pasa(x, f) { // x: título con los datos de TMDB
  const g = f.gen && GEN.find(y => y[0] === f.gen);
  return (!f.tipo || x.tipo === f.tipo) && (!g || (x.g || []).some(n => g[x.tipo === 'peli' ? 2 : 3].includes(n))) && (!f.pais || (x.paises || []).includes(f.pais))
    && (!f.edad || (typeof x.edad === 'number' && x.edad <= Number(f.edad))) && (!f.plat || PLAT(x).includes(f.plat)) && (!f.actor || !x.reparto || x.reparto.some(a => llano(a).includes(llano(f.actor))));
}
const textoFiltro = f => [f.tipo && TIPOS.find(x => x[0] === f.tipo)[1], f.gen && GEN.find(x => x[0] === f.gen)[1].replace(/ \(.*/, ''), f.edad && EDADES.find(x => x[0] === f.edad)[1].toLowerCase(), f.pais && nomPais(f.pais), f.plat, f.actor && 'Con ' + f.actor].filter(Boolean).join(', ');
const btnFiltro = d => h`<button type="button" class="ico fb" data-a="filtro" data-v="${d}" aria-label="Filtros${cuantos(FI[d]) ? ': ' + textoFiltro(FI[d]) : ''}">${I.filtro}${cuantos(FI[d]) ? h`<i>${cuantos(FI[d])}</i>` : ''}</button>`;
const resumen = d => cuantos(FI[d]) ? h`<p class="nota peq rf">${textoFiltro(FI[d])}. <button class="txt" data-a="sinfiltro" data-v="${d}">Quitar filtros</button></p>` : '';
const conFicha = (l, t) => Object.assign({}, l.ejemplo ? EJ.ficha(t.tipo, t.tmdb) : fichaDe(t.tipo, t.tmdb), { tipo: t.tipo });
function filtrar(d) {
  const f = FI[d], l = L(), sel = (id, nom, todo, ops) => h`<div class="campo"><label for="f-${id}">${nom}</label><select id="f-${id}" name="${id}"><option value="">${todo}</option>${ops.map(o => h`<option value="${o[0]}" ${f[id] === o[0] ? h`selected` : ''}>${o[1]}</option>`)}</select></div>`;
  const plats = d === 'lista' || d === 'noche' ? [...new Set(D(l).titulos.filter(t => t.tmdb && (d === 'lista' || t.estado === 'pendiente')).flatMap(t => PLAT(conFicha(l, t))))].sort().map(p => [p, p]) : [];
  const piezas = { tipo: () => sel('tipo', 'Qué', 'Todo', TIPOS), gen: () => sel('gen', 'Temática', 'Todas', GEN), edad: () => sel('edad', 'Edad', 'Cualquiera', EDADES), pais: () => sel('pais', 'País', 'Todos', PAISES.map(c => [c, nomPais(c)]).sort((a, b) => a[0] === 'ES' ? -1 : b[0] === 'ES' ? 1 : a[1].localeCompare(b[1]))), plat: () => plats.length ? sel('plat', 'Plataforma', 'Todas', plats) : '', actor: () => h`<div class="campo ${plats.length ? '' : 'todo'}"><label for="f-actor">Actor o actriz</label><input id="f-actor" name="actor" type="text" maxlength="60" autocomplete="off" enterkeyhint="done" value="${f.actor || ''}"></div>` };
  const v = $('#dlg'); v.innerHTML = h`<form method="dialog" class="ff"><h2 tabindex="-1" autofocus>Filtros</h2><div class="duo">${CAMPOS[d].map(c => piezas[c]())}</div><p class="min">La edad es la oficial de España o, si falta, la de Alemania. Los títulos sin edad no salen al filtrar por ella.</p><div class="dos"><button class="btn s" value="quitar">Quitar</button><button class="btn" value="si">Ver</button></div></form>`.s;
  const form = v.querySelector('form'); form.querySelector('#f-actor') && form.querySelector('#f-actor').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); v.close('si'); } });
  v.returnValue = 'no'; v.oncancel = () => { v.returnValue = 'no'; };
  v.onclose = () => { if (v.returnValue === 'si') CAMPOS[d].forEach(c => { const e = form.elements[c]; f[c] = e ? e.value.trim() : ''; }); else if (v.returnValue === 'quitar') FI[d] = {}; else return; trasFiltro(d); };
  v.showModal();
}
function trasFiltro(d) { probadas.clear(); if (d === 'buscar' && (Q.todos || Q.q.length > 1 || cuantos(FI.buscar))) buscar(); else { if (d === 'noche') { N.salidas = []; sorteo(); } pintar(); } }
// Al filtrar la lista hacen falta los datos de todos sus títulos: se piden los que falten, de cuatro en cuatro
const probadas = new Set();
const filtrando = () => (P.v === 'lista' || P.v === 'noche') && cuantos(FI[P.v]) > 0;
const sinDatos = (l, e) => l.ejemplo ? [] : D(l).titulos.filter(t => t.tmdb && t.estado === e && !fichaDe(t.tipo, t.tmdb));
function pedirFaltan() {
  const l = L(); if (!l || l.ejemplo || !filtrando()) return;
  sinDatos(l, P.v === 'lista' && P.tab || 'pendiente').filter(t => !probadas.has(clave(t))).forEach(t => { probadas.add(clave(t)); colaDonde.push(clave(t)); }); sigueDonde();
}
// ¿Pendiente, Viendo o Vista? Un toque y a seguir
function colocar(r) {
  const v = $('#dlg'); v.innerHTML = h`<form method="dialog" class="ff"><h2>${r.titulo}</h2><div class="campo"><label for="rec">¿Quién la recomendó? (opcional)</label><input id="rec" name="rec" type="text" maxlength="60" autocomplete="off"></div><button class="btn" value="pendiente" autofocus>Pendiente</button><button class="btn s" value="viendo">La estoy viendo</button><button class="btn s" value="vista">Ya la he visto</button><button class="txt" value="no">Cancelar</button></form>`.s;
  const form = v.querySelector('form'); form.rec.addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
  v.returnValue = 'no'; v.oncancel = () => { v.returnValue = 'no'; };
  v.onclose = () => {
    const e = v.returnValue, l = L(); if (!ESTADOS.some(x => x[0] === e) || D(l).titulos.some(t => t.tipo === r.tipo && t.tmdb === r.tmdb)) return;
    const o = alta(l, r, e, form.rec.value.trim()); cambiar(l, o); completar(l, o);
    if (e === 'vista') { const P0 = P; P = { v: 'opinar', id: o.id }; borradorOpinion(); const b = B; P = P0; ir('opinar', { id: o.id, de: 1 }); B = b; pintar(true); } else { toast('Apuntada en ' + ESTADOS.find(x => x[0] === e)[1]); pintar(); }
  };
  v.showModal(); if (!L().ejemplo) ficha(L(), r);
}

/* ---------- Propuestas: se calculan en el dispositivo con tus notas. Al servidor solo se le piden títulos parecidos ---------- */
const clave = x => x.tipo + ':' + x.tmdb;
const latino = s => /[A-Za-zÀ-ÿ0-9]/.test(s || '');
function misListas() { const r = E.listas.filter(l => !l.ejemplo && !l.perdida); return r.length ? r : E.listas; }
function propuestas(l) {
  const tengo = new Set(E.no), notas = new Map();
  (l.ejemplo ? [l] : misListas()).forEach(m => D(m).titulos.forEach(t => {
    if (!t.tmdb) return; tengo.add(clave(t)); const o = opi(m, t.id, m.persona); if (!o) return;
    const peso = o.nota === 5 ? 2 : o.nota === 4 ? 1.3 : o.nota && o.nota < 3 ? -1 : !o.nota && t.estado === 'viendo' && ultimoCap(o) ? 1 : 0;
    if (peso) notas.set(clave(t), { t, peso, cuando: String(o.cambiado || '') });
  }));
  const sem = [...notas.values()], buenas = sem.filter(x => x.peso > 0).sort((a, b) => b.peso - a.peso || b.cuando.localeCompare(a.cuando)).slice(0, 6), malas = sem.filter(x => x.peso < 0).sort((a, b) => b.cuando.localeCompare(a.cuando)).slice(0, 3);
  const mal = new Set(), m = new Map(); let falta = 0;
  malas.forEach(x => { const d = parecidas(l, x.t); if (!d) falta++; else d.resultados.slice(0, 10).forEach(r => mal.add(clave(r))); });
  buenas.forEach(x => { const d = parecidas(l, x.t); if (!d) { falta++; return; } d.resultados.forEach((r, i) => {
    const k = clave(r); if (tengo.has(k) || !latino(r.titulo)) return;
    const a = m.get(k) || { r, p: 0, por: x.t, mejor: 0 }, v = x.peso * (1 - i / 30); a.p += v; if (v > a.mejor) { a.mejor = v; a.por = x.t; } m.set(k, a);
  }); });
  const lista = [...m.values()].map(a => { a.p += a.r.media ? (a.r.media - 6.5) * .25 : -.3; if (mal.has(clave(a.r))) a.p -= 1.5; return a; }).filter(a => a.p > 0).sort((a, b) => b.p - a.p).slice(0, 15);
  return { lista, falta, hay: buenas.length };
}

/* ---------- Capítulos: [1,2,5] o, para tramos largos, [0,desde,hasta] ---------- */
function abrir(a) { const r = []; for (let i = 0; i < (a || []).length; i++) { if (a[i] === 0 && i + 2 < a.length) { for (let x = a[i + 1]; x <= a[i + 2] && r.length < 3000; x++) r.push(x); i += 2; } else if (a[i] > 0) r.push(a[i]); } return [...new Set(r)].sort((x, y) => x - y); }
function cerrar(a) { const r = []; let i = 0; while (i < a.length) { let j = i; while (j + 1 < a.length && a[j + 1] === a[j] + 1) j++; if (j - i >= 3) r.push(0, a[i], a[j]); else for (let x = i; x <= j; x++) r.push(a[x]); i = j + 1; } return r; }
const vistos = (o, n) => abrir(o && o.caps && o.caps[n]);
function ultimoCap(o) { const ts = Object.keys((o && o.caps) || {}).map(Number).filter(n => vistos(o, n).length); if (!ts.length) return null; const t = Math.max(...ts); return { t, c: Math.max(...vistos(o, t)) }; }

/* ---------- Dibujos ---------- */
const svg = (d, v = 24, n = v) => crudo(`<svg width="${n}" height="${n}" viewBox="0 0 ${v} ${v}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`);
const I = { casa: svg('<path d="M4 11.500L12 4.500l8 7M6.500 10v9.500h11V10M10.300 19.500v-5h3.400v5"/>'), filtro: svg('<path d="M4 6h16M7 12h10M10 18h4"/>'), play: crudo('<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="1" y="2" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.800"/><path d="M6.500 4.700v4.600L10.300 7z" fill="currentColor"/><path d="M5 14.600h6" stroke="currentColor" stroke-width="1.800" stroke-linecap="round"/></svg>'), colores: crudo('<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.200"><path d="M12 3.500a8.500 8.500 0 1 0 0 17c1.800 0 2-1.300 1.300-2.300-.8-1.300 0-2.700 1.700-2.700h2.300c2 0 3.200-1.400 3.200-3.300C20.500 7.200 16.700 3.500 12 3.500z"/><g fill="currentColor" stroke="none"><circle cx="8" cy="10.500" r="1.400"/><circle cx="12" cy="7.800" r="1.400"/><circle cx="16" cy="10.300" r="1.400"/><circle cx="8.300" cy="14.800" r="1.400"/></g></svg>'), atras: svg('<path d="M15 5l-7 7 7 7"/>'), abajo: svg('<path d="M5 8l5 5 5-5"/>', 20), ok: svg('<path d="M3 8.500l3.500 3.500L13 5"/>', 16), luna: crudo('<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><path d="M20 4a11.500 11.500 0 1 0 6 16A10 10 0 0 1 20 4z" fill="#ffcc00"/></svg>'), compartir: svg('<path d="M12 15V4M8 7.500L12 3.500l4 4M6 12v7h12v-7"/>'), instalar: svg('<path d="M12 4v11M8 11.500l4 4 4-4M5 19.500h14"/>'), brillo: crudo('<svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><path d="M11 4l2.200 6.800L20 13l-6.800 2.200L11 22l-2.200-6.800L2 13l6.800-2.200z" class="s2"/><path d="M20.500 2l1 3 3 1-3 1-1 3-1-3-3-1 3-1z" fill="#ffcc00" stroke="#8f1d46" stroke-width=".8"/></svg>'), aviso: svg('<path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 22h4"/>') };
const PE = 'M12 2.500l2.900 6.100 6.600.900-4.800 4.600 1.200 6.600L12 17.500l-5.900 3.200 1.200-6.600L2.500 9.500l6.600-.900z';
const estrella = si => crudo(`<svg viewBox="0 0 24 24" aria-hidden="true"><path class="${si ? 'si' : 'no'}" d="${PE}"/></svg>`);
const estrellas = (n, c = '') => h`<span class="est ${c}" role="img" aria-label="${n} de 5">${[1, 2, 3, 4, 5].map(i => estrella(i <= n))}</span>`;
const inicial = s => (Array.from(String(s || '?').trim())[0] || '?').toUpperCase();
const col = p => 'c' + (Number.isInteger(p && p.color) && p.color >= 0 && p.color < 12 ? p.color : 0);
const coj = (p, c = '') => h`<span class="coj ${c} ${col(p)}" aria-hidden="true">${inicial(p.nombre)}</span>`;
let QUIEN = null; // cojín tocado: la lista enseña solo lo de esa persona
function sofa(ps, huecos = 0, desc = '', toca = false) {
  const n = Math.min(6, ps.length + huecos), lado = n > 4 ? 40 : 48, paso = n > 4 ? 45 : 63, x0 = 175 - paso * (n - 1) / 2, giro = [-6, 4, -3, 6, -4, 5];
  const c = Array.from({ length: n }, (_, i) => {
    const x = x0 + i * paso, mas = i === 5 && ps.length > 6, p = ps[i], r = crudo(`x="${x - lado / 2}" y="${86 - lado}" width="${lado}" height="${lado}" rx="13"`);
    if (!p && toca) return h`<g transform="rotate(${giro[i]} ${x} 62)" class="coji" role="button" tabindex="0" data-a="${L().ejemplo ? 'noejemplo' : 'ir'}" data-v="compartir" aria-label="Invitar a alguien"><rect ${r} fill="#fff" fill-opacity="0" stroke="#fff" stroke-width="2.500" stroke-dasharray="5 5"/></g>`;
    const on = mas ? ps.slice(5).some(y => y.id === QUIEN) : p && p.id === QUIEN;
    return h`<g transform="rotate(${giro[i]} ${x} 62)" ${toca && p ? h`class="coji ${on ? 'on' : QUIEN ? 'off' : ''}" role="button" tabindex="0" data-a="quien" data-v="${mas ? '+' : p.id}" aria-pressed="${on ? 'true' : 'false'}" aria-label="${mas ? 'Ver lo de otra persona' : 'Ver solo lo de ' + p.nombre}"` : ''}>${p ? h`<rect ${r} class="${mas ? 'c11' : col(p)}"/><text x="${x}" y="${93 - lado / 2}" text-anchor="middle" font-weight="700" font-size="20" fill="#002b66">${mas ? '+' + (ps.length - 5) : inicial(p.nombre)}</text>` : h`<rect ${r} fill="none" stroke="#fff" stroke-width="2.500" stroke-dasharray="5 5"/>`}</g>`;
  });
  return h`<svg class="sofa" viewBox="0 0 350 128" ${desc ? h`role="${toca ? 'group' : 'img'}" aria-label="${desc}"` : h`aria-hidden="true"`}><rect x="34" y="14" width="282" height="90" rx="26" class="s1"/>${c}<rect x="30" y="84" width="290" height="36" rx="12" class="s2"/><rect x="8" y="50" width="38" height="72" rx="18" class="s3"/><rect x="304" y="50" width="38" height="72" rx="18" class="s3"/><path d="M26 120h10v8H26zM314 120h10v8h-10z" fill="#ffcc00"/></svg>`;
}
const CARTEL = /^\/[A-Za-z0-9]{10,40}\.(jpg|png)$/;
function cartel(t, c = '') {
  const letras = String(t.titulo || '?').split(/\s+/).slice(0, 2).map(inicial).join(''), k = Array.from(String(t.titulo || '')).reduce((a, x) => a + x.codePointAt(0), 0) % 12;
  if (t.arte && Object.hasOwn(EJ.arte, t.arte)) return h`<span class="car ${c}"><svg viewBox="0 0 62 92" aria-hidden="true">${crudo(EJ.arte[t.arte])}</svg></span>`;
  if (CARTEL.test(t.cartel || '')) return h`<span class="car ${c} c${k}" data-l="${letras}"><img src="https://image.tmdb.org/t/p/${c === 'xg' ? 'w342' : 'w185'}${t.cartel}" alt="" loading="lazy" decoding="async"></span>`;
  return h`<span class="car ${c} c${k}" aria-hidden="true">${letras}</span>`;
}
document.addEventListener('error', e => { const i = e.target; if (i.tagName === 'IMG' && i.parentNode && i.parentNode.dataset && i.parentNode.dataset.l) i.parentNode.textContent = i.parentNode.dataset.l; }, true);

/* ---------- Textos ---------- */
const juntar = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1];
const corta = s => s.length < 300 ? s : s.slice(0, s.lastIndexOf(' ', 299)).replace(/[\s.,;:…]+$/, '') + '…'; // TMDB llega recortado a 300 letras
const NOMBRE_PLAT = { 'Amazon Prime Video': 'Prime Video', 'Disney Plus': 'Disney+', 'Movistar Plus+ Ficción Total': 'Movistar Plus+', 'Movistar Plus': 'Movistar Plus+', 'Apple TV Plus': 'Apple TV+' };
const PLAT = f => [...new Set(((f && f.plataformas) || []).map(p => String(p).trim()).filter(p => p && !/ with Ads$| Channel$/i.test(p)).map(p => Object.hasOwn(NOMBRE_PLAT, p) ? NOMBRE_PLAT[p] : p))]; // sin variantes de la misma plataforma
// Dónde se ve, en una línea. Si aún no se sabe, deja el hueco y se pide al aparecer en pantalla
const edadTxt = f => !f || typeof f.edad !== 'number' ? '' : f.edad ? '+' + f.edad : 'Todos';
const sello = f => edadTxt(f) ? h`<i class="ed" title="Edad recomendada"><span class="oc">Edad recomendada: </span>${edadTxt(f)}</i>` : '';
function textoDonde(f) { return h`${sello(f)}${sitioTxt(f)}`; }
function sitioTxt(f) { const p = PLAT(f); return p.length ? h`${I.play}<span>${p.length > 3 ? p.slice(0, 3).join(', ') + ' y ' + (p.length - 3) + ' más' : juntar(p)}</span>` : f.alquiler ? h`${I.play}<span>Solo alquiler o compra</span>` : f.alquiler === false ? h`<span class="no">Ahora no está en plataformas</span>` : ''; }
function dondeVer(l, x) { if (!x.tmdb) return ''; const f = Array.isArray(x.plataformas) ? x : l.ejemplo ? EJ.ficha(x.tipo, x.tmdb) : fichaDe(x.tipo, x.tmdb); return f ? h`<span class="dv">${textoDonde(f)}</span>` : h`<span class="dv" data-w="${clave(x)}"></span>`; }
const ojo = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; ojo.unobserve(e.target); colaDonde.push(e.target.dataset.w); sigueDonde(); }), { rootMargin: '200px' }) : null;
const colaDonde = []; let enDonde = 0;
function sigueDonde() { // de cuatro en cuatro
  const l = L(); if (!l || l.ejemplo) { colaDonde.length = 0; return; }
  while (enDonde < 4 && colaDonde.length) {
    const k = colaDonde.shift(), [tipo, id] = k.split(':'), pinta = () => { const f = fichaDe(tipo, id); if (f) app.querySelectorAll('[data-w="' + k + '"]').forEach(e => { e.innerHTML = val(textoDonde(f)); }); };
    if (fichaDe(tipo, id)) { pinta(); continue; }
    enDonde++; let hecho = false; const fin = () => { if (!hecho) { hecho = true; enDonde--; sigueDonde(); if (!enDonde && !colaDonde.length && filtrando() && !$('#dlg').open) pintar(); } };
    traer(l, k, { accion: 'ficha', tipo, id: Number(id) }, () => { pinta(); fin(); }); setTimeout(fin, 4000);
  }
}
const coma = n => String(Math.round(n * 10) / 10).replace('.', ',');
const dur = m => m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 + ' min' : '') : m + ' min';
const fechaTxt = f => { const d = new Date(f + 'T12:00:00'); return isNaN(d) ? '' : d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }); };
const DONDE = { plataforma: 'en plataforma', cine: 'en el cine', tele: 'en la tele', otro: '' };
const meta = t => [t.tipo === 'serie' ? 'Serie' : 'Película', t.tipo === 'serie' ? (t.temporadas ? t.temporadas + (t.temporadas === 1 ? ' temporada' : ' temporadas') : '') : (t.duracion ? dur(t.duracion) : ''), t.anio].filter(Boolean).join(', ');
const media = (l, t) => { const n = D(l).personas.map(p => (opi(l, t.id, p.id) || {}).nota).filter(Boolean); return n.length ? n.reduce((a, b) => a + b, 0) / n.length : 0; };
const quienes = (l, t) => D(l).personas.filter(p => (opi(l, t.id, p.id) || {}).visto);
const ESTADOS = [['pendiente', 'Pendiente'], ['viendo', 'Viendo'], ['vista', 'Vista']];

/* ---------- Avisos y ventanas ---------- */
let tt; function toast(s) { const t = $('#toast'); t.textContent = s; clearTimeout(tt); tt = setTimeout(() => { t.textContent = ''; }, 3000); }
function confirmar(titulo, texto, si) {
  return new Promise(ok => {
    const d = $('#dlg'); d.innerHTML = h`<form method="dialog"><h2>${titulo}</h2><p>${texto}</p><div class="dos"><button class="btn s" value="no">Cancelar</button><button class="btn" value="si">${si}</button></div></form>`.s;
    d.returnValue = 'no'; d.onclose = () => ok(d.returnValue === 'si'); d.oncancel = () => { d.returnValue = 'no'; }; d.showModal();
  });
}
const instalada = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
async function copiar(t) { try { await navigator.clipboard.writeText(t); toast('Enlace copiado'); } catch (e) { toast('No se ha podido copiar. Mantén pulsado el enlace para copiarlo.'); } }
async function enviar(texto, url) { if (!navigator.share) return copiar(url); try { await navigator.share({ title: 'SofaClub360', text: texto, url }); } catch (e) { if (e.name !== 'AbortError') copiar(url); } }
const enlaceLista = l => WEB + '#l=' + l.codigo + '.' + l.clave;

/* ---------- Piezas comunes ---------- */
const cab = (t, a) => h`<header class="cab sola"><button class="ico" data-a="volver" data-v="${a || 'lista'}" aria-label="Volver">${I.atras}</button><h1 tabindex="-1">${t}</h1></header>`;
const pie = () => h`<footer class="pie"><nav aria-label="Ayuda"><a href="https://appsis360.com/apps/sofaclub360/manual/" target="_blank" rel="noopener">Manual</a><button data-a="ir" data-v="recorrido">Recorrido</button><button data-a="ir" data-v="instalar">Instalar</button><button data-a="ir" data-v="avisos">Avisos</button><a href="https://appsis360.com/privacidad#sofaclub360" target="_blank" rel="noopener" data-privacidad360>Privacidad</a></nav><div><span>SofaClub360 v${VERSION}, ${FECHA}</span> <span>Generated by GpM1978 · <a href="https://appsis360.com" target="_blank" rel="noopener">appsis360.com</a></span></div></footer>`;
const chip = (t, on, a, v, x) => h`<button type="button" class="chip" aria-pressed="${on ? 'true' : 'false'}" data-a="${a}" data-v="${v}" data-x="${x ?? ''}">${t}</button>`;
const WA = t => 'https://wa.me/?text=' + encodeURIComponent(t);
const qr = (t, d) => { try { const q = qrcode(0, 'M'); q.addData(t); q.make(); const n = q.getModuleCount(); let p = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) p += 'M' + x + ' ' + y + 'h1v1h-1z'; return h`<svg class="qr" viewBox="-3 -3 ${n + 6} ${n + 6}" role="img" aria-label="${d}" shape-rendering="crispEdges"><rect x="-3" y="-3" width="${n + 6}" height="${n + 6}" fill="#fff"/><path fill="#002b66" d="${p}"/></svg>`; } catch (e) { return ''; } };
const iconos = () => h`<button class="ico" data-colores360 aria-label="Elegir colores">${I.colores}</button><button class="ico" data-a="ir" data-v="recomendar" aria-label="Compartir la app">${I.compartir}</button>${!instalada() && h`<button class="ico" data-a="instalarya" aria-label="Instalar la app">${I.instalar}</button>`}`;
const marca = () => h`<div class="marca"><button class="casa" data-a="ir" data-v="inicio" aria-label="Ir a la pantalla inicial">${I.casa}<span>SofaClub360</span></button>${iconos()}</div>`;
const T_APP = `🛋️ ¿Quién ve más pelis y series en tu casa? Con SofaClub360 lo sabréis.

🍿 Una lista para toda la familia o el grupo
🏆 Ranking del sofá: puntos por pelis, capítulos y notas
✨ Te propone qué ver según tus gustos
🎬 Novedades, premiadas y las mejor valoradas por el público

Gratis y sin cuentas: `, T_LISTA = `🛋️ ¡Hay sitio para ti en mi sofá! Aquí apuntamos las series y pelis que queremos ver, les ponemos nota y competimos por el ranking 🏆

Ábrelo, pon tu nombre y listo: `, T_RK = 'Mi ranking de series y pelis: ';
const tmdb = () => h`<div class="tmdb"><img src="tmdb.svg" alt="Logotipo de TMDB" width="44" height="44"><p>Este producto usa la API de TMDB, pero TMDB no lo respalda ni lo certifica.</p></div>`;
const pegar = () => h`<form data-f="pegar" class="campo"><label for="enl">¿Ya tienes una lista? Pega su enlace</label><div class="lin"><input id="enl" name="enl" type="text" inputmode="url" autocomplete="off" placeholder="sofaclub360.appsis360.com/#l=…"><button class="mini">Abrir</button></div></form>`;

/* ---------- Pantallas ---------- */
let P = { v: 'lista' }, B = {}, N = null, Q = { q: '', tipo: 'todo', res: null, err: '', n: 0 }, AM = null, porAnadir = null, aviso = null;
const V = {};

const filasListas = () => h`<ul class="lista">${E.listas.map(l => { const d = D(l), n = d.titulos.filter(t => t.estado === 'pendiente').length; return h`<li><button class="it" data-a="abrir" data-v="${l.codigo}"><span class="d"><b>${d.nombre || l.nombre}</b><span>${l.perdida ? 'El enlace ya no funciona' : l.ejemplo ? 'Ejemplo' : n + (n === 1 ? ' pendiente' : ' pendientes')}</span></span><span class="cojs">${d.personas.slice(0, 5).map(p => coj(p, 'p'))}</span></button></li>`; })}</ul>`;
V.inicio = () => h`<header class="cab ${E.listas.length ? 'baja' : ''}">${E.listas.length ? h`<div class="marca"><img src="logo.svg" alt="" width="40" height="40"><h1 tabindex="-1">SofaClub360</h1>${iconos()}</div>` : h`<div class="alto lg"><img src="logo.svg" alt="" width="56" height="56"><h1 tabindex="-1">SofaClub360</h1></div><p>Apuntad qué ver, poned nota y descubrid quién ve más. Sin cuentas.</p>${sofa([], 4)}`}</header><main>
  ${E.listas.length > 0 && h`<h2>Tus sofás</h2>${filasListas()}<h2>Crear otro</h2>`}
  ${porAnadir && h`<div class="tar av"><p>Crea tu lista y guardaremos en ella <b>${porAnadir.titulo}</b>.</p></div>`}
  <form data-f="crear"><div class="campo"><label for="nom">¿Cómo te llamas?</label><input id="nom" name="nom" type="text" maxlength="30" required autocomplete="given-name" placeholder="Tu nombre o apodo" value="${B.nom ?? E.nombre}"></div>
  ${E.listas.some(l => !l.ejemplo) && h`<div class="campo"><label for="lis">Nombre de la lista</label><input id="lis" name="lis" type="text" maxlength="40" required placeholder="Por ejemplo, Amigos" value="${B.lis ?? ''}"></div>`}
  <button class="btn">${E.listas.some(l => !l.ejemplo) ? 'Crear la lista' : 'Crear mi primera lista'}</button></form>
  ${!E.listas.length && h`<button class="btn s" data-a="ejemplo">Probar con un ejemplo</button>`}${pegar()}${E.listas.length > 0 && h`${banRk()}<button class="btn s" data-a="ir" data-v="recomendar">Compartir la app</button>`}</main>${pie()}`;

const banRk = () => h`<button class="ban rk" data-a="ir" data-v="ranking"><span>${conSofa() ? h`<b>Rankings</b>Tus notas y quién ve más en el sofá` : h`<b>Mi ranking</b>Tus notas, de mejor a peor`}</span>${estrellas(3)}</button>`;
function lineas(l, t) {
  const ps = D(l).personas, q = quienes(l, t), solo = ps.length === 1;
  if (t.estado === 'vista') { const m = media(l, t); return [q.length ? 'Vista por ' + juntar(q.map(p => p.nombre)) : 'Nadie la ha valorado todavía', m ? h`<span class="v">${solo ? 'Tu nota' : 'Media del sofá'}: ${coma(m)} de 5</span>` : '']; }
  if (t.tipo === 'serie' && t.estado === 'viendo') {
    const g = new Map(); ps.forEach(p => { const u = ultimoCap(opi(l, t.id, p.id)); if (u) { const k = 'T' + u.t + ', capítulo ' + u.c; g.set(k, [...(g.get(k) || []), p.nombre]); } });
    const r = [...g].map(([k, n]) => solo ? 'Vas por: ' + k : juntar(n) + ': ' + k); return [r[0] || 'Sin empezar', r[1] ? h`<span class="r">${r.slice(1).join('. ')}</span>` : ''];
  }
  const de = t.recomienda ? 'La recomienda ' + t.recomienda : (ps.find(p => p.id === t.anadio) && !solo ? 'La añadió ' + ps.find(p => p.id === t.anadio).nombre : '');
  return [de, q.length ? h`<span class="v">${juntar(q.map(p => p.nombre))} ya la ${q.length > 1 ? 'han' : 'ha'} visto</span>` : solo ? '' : h`<span class="r">No la ha visto nadie</span>`];
}
function nuevas(l) { // temporada recién estrenada de una serie que ya llevaba al día
  return D(l).titulos.filter(t => t.tipo === 'serie' && t.tmdb).map(t => {
    const s = salidas(l.ejemplo ? EJ.ficha('serie', t.tmdb) : fichaDe('serie', t.tmdb)), u = ultimoCap(opi(l, t.id, l.persona)), n = s[s.length - 1];
    return u && n && n.n === u.t + 1 && Date.now() - new Date(n.fecha) < 60 * 864e5 ? { t, n: n.n } : null;
  }).filter(Boolean);
}
// Lo de una persona: lo que añadió, recomendó o ya ha visto; en Vista, lo suyo es lo que ha visto
function suya(l, t, p) {
  const o = opi(l, t.id, p.id) || {}, suyo = t.anadio === p.id || (!!t.recomienda && llano(t.recomienda) === llano(p.nombre));
  return !!(o.visto || o.nota || ultimoCap(o)) || (suyo && (t.estado !== 'vista' || !quienes(l, t).length));
}
const votos = (l, t) => D(l).personas.filter(p => (opi(l, t.id, p.id) || {}).nota).length;
V.lista = () => {
  const l = L(); if (!l) return V.inicio();
  const d = D(l);
  if (l.perdida) return h`${cab(l.nombre || 'Lista', 'listas')}<main><div class="tar av"><h2>Este enlace ya no funciona</h2><p>Alguien ha cambiado el enlace o ha borrado la lista. Pide el enlace nuevo a tu gente y pégalo aquí.</p></div>${pegar()}<button class="btn s" data-a="salir" data-v="${l.codigo}">Quitarla de este dispositivo</button></main>${pie()}`;
  if (d.personas.length && !yo(l)) return V.quien(l);
  const e = P.tab || 'pendiente', q = d.personas.length > 1 && d.personas.find(p => p.id === QUIEN), suyos = q ? d.titulos.filter(t => suya(l, t, q)) : d.titulos, fl = cuantos(FI.lista), todos = suyos.filter(t => t.estado === e), ts = todos.filter(t => !fl || pasa(conFicha(l, t), FI.lista) && (!FI.lista.actor || (conFicha(l, t).reparto || []).length > 0)).sort((a, b) => String(b.creado).localeCompare(String(a.creado)));
  const sinDatos = fl && !l.ejemplo ? todos.filter(t => t.tmdb && !fichaDe(t.tipo, t.tmdb)).length : 0;
  const nv = e === 'viendo' ? nuevas(l) : [], hayOtras = d.titulos.length;
  const vacio = { pendiente: ['Nada pendiente', 'Busca una serie o película que queráis ver y aparecerá aquí.'], viendo: ['Ninguna serie a medias', 'Cuando marques el primer capítulo de una serie, aparecerá aquí.'], vista: ['Aún no hay nada visto', 'Añade algo que ya hayas visto y ponle nota: así empieza tu ranking.'] }[e];
  return h`<header class="cab">${marca()}<div class="fila"><button class="nomlista" data-a="ir" data-v="listas" aria-label="${d.nombre}. Cambiar de lista"><h1 tabindex="-1">${d.nombre}</h1>${I.abajo}</button><button class="mini" data-a="${l.ejemplo ? 'noejemplo' : 'ir'}" data-v="compartir">Invitar</button></div>${sofa(d.personas, d.personas.length < 2 ? 2 : 0, 'En el sofá: ' + juntar(d.personas.map(p => p.nombre)), true)}</header><main>
  ${l.ejemplo && h`<div class="tar av"><p><b>Esto es un ejemplo.</b> Toca lo que quieras: los títulos y las personas son inventados y nada sale de tu dispositivo.</p><button class="btn" data-a="finejemplo">Crear mi lista de verdad</button></div>`}
  <div class="tar av" id="linea" ${enLinea ? h`hidden` : ''}><p>Sin conexión. Puedes seguir: tus cambios se enviarán al volver.</p></div>
  ${e === 'pendiente' && !q && crudo(window.saludo360 ? window.saludo360() : '')}
  ${e === 'pendiente' && !q && h`<div class="duo"><button class="ban noche" data-a="noche">${I.luna}<b>¿Qué vemos esta noche?</b></button><button class="ban des" data-a="ir" data-v="descubrir">${I.brillo}<b>Descubrir algo nuevo</b></button></div>`}
  ${!q && nv.map(x => h`<button class="tar av fil ban" data-a="ver" data-v="${x.t.id}"><span>${I.aviso}</span><span><strong>Temporada nueva.</strong> Ya está la ${x.n} de «${x.t.titulo}».</span></button>`)}
  ${e === 'vista' && hayOtras && !q && banRk()}
  <div class="cf"><div class="tabs" role="group" aria-label="Estado">${ESTADOS.map(([k, n]) => h`<button aria-pressed="${k === e ? 'true' : 'false'}" data-a="tab" data-v="${k}">${n} ${suyos.filter(t => t.estado === k).length}</button>`)}</div>${hayOtras > 1 && btnFiltro('lista')}</div>${q && h`<p class="nota peq rf"><b>${{ pendiente: 'Pendiente de ', viendo: 'Lo que está viendo ', vista: 'Lo que ha visto ' }[e] + q.nombre}.</b> <button class="txt" data-a="quien" data-v="${q.id}">Ver todo</button></p>`}${resumen('lista')}
  ${ts.length > 12 && h`<input type="search" id="filtro" placeholder="Buscar en ${ESTADOS.find(x => x[0] === e)[1]}" aria-label="Buscar en esta lista">`}
  ${ts.length ? h`<ul class="lista">${ts.map(t => { const x = lineas(l, t), m = e !== 'vista' && media(l, t), v = m && votos(l, t), on = q && e === 'vista' && (opi(l, t.id, q.id) || {}).nota; return h`<li data-t="${t.titulo}"><button class="it" data-a="ver" data-v="${t.id}">${cartel(t)}<span class="d"><b>${t.titulo}</b><span>${meta(t)}${m > 0 && h` <span class="nt" role="img" aria-label="${'Media del sofá: ' + coma(m) + ' de 5, con ' + v + (v === 1 ? ' voto' : ' votos')}">${estrella(true)}${coma(m)} (${v})</span>`}</span>${on && h`<span class="v">${q.nombre} le da un ${on}</span>`}${e !== 'vista' && dondeVer(l, t)}${x[0] && h`<span>${x[0]}</span>`}${x[1]}</span></button></li>`; })}</ul>${!l.ejemplo && e !== 'vista' && ts.some(t => t.tmdb) && h`<p class="min cen">Plataformas en España, según JustWatch.</p>`}` : q && !todos.length ? h`<div class="tar"><p>Aquí no hay nada de ${q.nombre}.</p></div>` : fl && todos.length ? h`<div class="tar"><p>${sinDatos && enLinea ? 'Mirando los datos de tus títulos…' : 'Nada con estos filtros aquí.'}</p></div>` : h`<div class="tar"><h2>${vacio[0]}</h2><p class="nota">${vacio[1]}</p></div>`}
  <button class="btn" data-a="ir" data-v="buscar">Añadir serie o película</button>
  ${!l.ejemplo && d.personas.length < 2 && hayOtras > 0 && h`<div class="tar"><h2>Hay sitio en el sofá</h2><p class="nota">Manda el enlace a tu gente y lo veréis todos al momento.</p><button class="btn s" data-a="ir" data-v="compartir">Invitar a alguien</button></div>`}
  ${!l.ejemplo && hayOtras > 2 && (instalada() || E.promoNo) && !E.avisos.no && AV.estado() === 'off' && h`<div class="tar"><h2>¿Te aviso?</h2><p class="nota">Cuando salga una temporada nueva de lo que sigues, y los viernes, con algo que ver.</p><div class="dos"><button class="btn s" data-a="avno">Ahora no</button><button class="btn" data-a="ir" data-v="avisos">Ver avisos</button></div></div>`}
  ${!l.ejemplo && !instalada() && !E.promoNo && hayOtras > 2 && h`<div class="tar"><h2>Tenla a mano</h2><p class="nota">Instala SofaClub360 y ábrela como una app más.</p><div class="dos"><button class="btn s" data-a="promono">Ahora no</button><button class="btn" data-a="ir" data-v="instalar">Instalar</button></div></div>`}
  </main>${pie()}`;
};
V.quien = l => h`<header class="cab"><div class="alto"><h1 tabindex="-1">Hay sitio para ti en «${D(l).nombre}»</h1></div>${sofa(D(l).personas, 1)}</header><main>
  <form data-f="sentar"><div class="campo"><label for="nom">¿Cómo te llamas?</label><input id="nom" name="nom" type="text" maxlength="30" required autocomplete="given-name" placeholder="Tu nombre o apodo" value="${B.nom ?? E.nombre}"></div><button class="btn">Sentarme en el sofá</button></form>
  ${D(l).personas.length > 0 && h`<div class="tar"><h2>¿Ya estás en esta lista?</h2><p>Elige tu cojín para seguir en este dispositivo.</p><div class="gente">${D(l).personas.map(p => h`<button class="per ok" data-a="soy" data-v="${p.id}">${coj(p)}<span>${p.nombre}</span></button>`)}</div></div>`}
  <p class="nota">No hace falta instalar nada ni registrarse.</p></main>${pie()}`;
V.invitado = () => P.cargando ? h`${cab('Abriendo la lista…', 'lista')}<main><p class="nota">Un momento.</p></main>` : INV ? V.quien(INV) : V.lista();

V.listas = () => h`${cab('Mis listas')}<main>${E.listas.length > 0 && banRk()}${filasListas()}
  <button class="btn" data-a="ir" data-v="inicio">Crear otra lista</button>${pegar()}<p class="nota">Tus listas se recuerdan en este dispositivo. Para abrirlas en otro, usa el enlace de cada una.</p>
  <button class="btn s" data-a="ir" data-v="recomendar">Compartir la app</button>${tmdb()}</main>${pie()}`;

V.buscar = () => { const l = L(); return h`${cab('Añadir a ' + D(l).nombre)}<main>
  <form data-f="buscar"><div class="campo"><label for="q">Título de la serie o película</label><div class="lin"><input id="q" name="q" type="search" maxlength="80" autocomplete="off" enterkeyhint="search" value="${Q.q}" placeholder="Título, o usa el filtro"><button class="mini">Buscar</button>${btnFiltro('buscar')}</div></div></form>
  ${resumen('buscar')}
  ${l.ejemplo && h`<p class="nota">En el ejemplo solo hay títulos inventados. Prueba con «faro» o «casa».</p>`}<div id="res">${resultados()}</div>${!Q.res && !Q.carga && h`<button class="ban des" data-a="ir" data-v="descubrir"><span><b>¿Sin ideas?</b>Mira propuestas para ti, novedades y premios</span>${I.brillo}</button>`}<p class="nota">¿No aparece? Prueba con el título original o <button class="txt" data-a="amano">apúntala a mano</button></p>${tmdb()}</main>${pie()}`; };
function resultados() {
  const l = L(); if (Q.err) return h`<div class="tar av"><p>${Q.err}</p></div>`; if (Q.carga) return h`<p class="nota">Buscando…</p>`; if (!Q.res) return '';
  if (!Q.res.length) return h`<div class="tar"><p>No hay resultados${Q.q && h` para «${Q.q}»`}${cuantos(FI.buscar) ? ' con estos filtros' : ''}.</p></div>`;
  return h`${Q.actor && h`<p class="nota">Con ${Q.actor}</p>`}<ul class="lista">${Q.res.map((r, i) => { const ya = D(l).titulos.find(t => t.tipo === r.tipo && t.tmdb === r.tmdb); return h`<li class="it">${cartel(r)}<div class="d"><b>${r.titulo}</b><span>${meta({ tipo: r.tipo, anio: r.anio })}</span>${dondeVer(l, r)}${ya ? h`<button class="txt" data-a="ver" data-v="${ya.id}">Ya está en ${ESTADOS.find(e => e[0] === ya.estado)[1]}</button>` : h`<button class="mini" data-a="elegir" data-v="${i}" aria-label="Añadir ${r.titulo}">Añadir</button>`}</div></li>`; })}</ul>${!l.ejemplo && h`<p class="min">Plataformas en España, según JustWatch.</p>`}`;
}
V.anadir = () => { const r = P.r, mano = !r.tmdb; return h`${cab(mano ? 'Apuntar a mano' : 'Dónde la apuntamos', 'buscar')}<main><form data-f="anadir">
  ${mano ? h`<div class="campo"><label for="tit">Título</label><input id="tit" name="tit" type="text" maxlength="120" required value="${B.tit ?? ''}"></div><div class="chips" role="group" aria-label="Tipo">${[['serie', 'Serie'], ['peli', 'Película']].map(x => chip(x[1], (B.tipo || 'peli') === x[0], 'bor', 'tipo', x[0]))}</div>` : h`<div class="fic">${cartel(r)}<div><h2>${r.titulo}</h2><p class="nota">${meta(r)}</p></div></div>${r.sinopsis && h`<p class="nota">${corta(r.sinopsis)}</p>`}`}
  <div class="campo"><span class="et">¿Dónde la ponemos?</span><div class="chips" role="group" aria-label="Estado">${ESTADOS.map(x => chip(x[1], (B.estado || 'pendiente') === x[0], 'bor', 'estado', x[0]))}</div></div>
  <div class="campo"><label for="rec">¿Quién la recomendó? (opcional)</label><input id="rec" name="rec" type="text" maxlength="60" placeholder="Por ejemplo, mi hermana" value="${B.rec ?? r.recomienda ?? ''}"></div>
  <button class="btn">${B.estado === 'vista' ? 'Apuntar y opinar' : 'Apuntar en ' + ESTADOS.find(x => x[0] === (B.estado || 'pendiente'))[1]}</button></form></main>${pie()}`; };

function opinion(l, t, p) {
  const o = opi(l, t.id, p.id); if (!o || !(o.visto || o.nota || o.comentario)) return '';
  const d = [o.fecha && fechaTxt(o.fecha), o.donde === 'plataforma' && o.plataforma ? 'en ' + o.plataforma : DONDE[o.donde]].filter(Boolean).join(', ');
  return h`<div class="tar"><div class="pf">${coj(p)}<div class="x"><b>${p.nombre}${p.id === l.persona ? ' (tú)' : ''}</b>${d && h`<div class="min">${d}</div>`}</div>${o.nota && estrellas(o.nota)}</div>${o.comentario && h`<p>${o.comentario}</p>`}</div>`;
}
V.titulo = () => {
  const l = L(), t = l && tit(l, P.id); if (!t) return h`${cab('No está')}<main><div class="tar"><p>Alguien ha quitado este título de la lista.</p></div><button class="btn" data-a="ir" data-v="lista">Volver a la lista</button></main>${pie()}`;
  const d = D(l), f = ficha(l, t), mia = opi(l, t.id, l.persona), m = media(l, t), ops = d.personas.map(p => opinion(l, t, p)).filter(Boolean), faltan = d.personas.filter(p => { const o = opi(l, t.id, p.id); return !o || !o.visto; }), he = mia && (mia.visto || mia.nota);
  const an = d.personas.find(p => p.id === t.anadio);
  return h`${cab(t.titulo)}<main><div class="fic">${cartel(t, 'g')}<div><p>${meta(t)}${f && f.media && h`. El público de TMDB le da un ${coma(f.media)} de 10`}</p>${edadTxt(f) && h`<p class="nota peq"><b>Edad recomendada: ${f.edad ? f.edad + ' años' : 'todos los públicos'}</b>${f.edadDe === 'DE' && h` <span class="min">(según Alemania)</span>`}</p>`}${f && f.sinopsis && h`<p class="nota peq">${f.sinopsis}</p>`}${f && (f.reparto || []).length > 0 && h`<p class="nota peq">Con ${f.reparto.slice(0, 4).join(', ')}</p>`}${PLAT(f).length > 0 && h`<p class="nota peq">En España: ${PLAT(f).slice(0, 4).join(', ')}${!l.ejemplo && h` <span class="min">(datos de JustWatch)</span>`}</p>`}${f && !PLAT(f).length && f.alquiler && h`<p class="nota peq">En España, solo alquiler o compra${!l.ejemplo && h` <span class="min">(datos de JustWatch)</span>`}</p>`}<p class="nota peq">${t.recomienda ? 'La recomienda ' + t.recomienda : an && d.personas.length > 1 ? 'La añadió ' + an.nombre : ''}</p></div></div>
  <div class="tabs" role="group" aria-label="Estado para toda la lista">${ESTADOS.map(([k, n]) => h`<button aria-pressed="${k === t.estado ? 'true' : 'false'}" data-a="estado" data-v="${k}">${n}</button>`)}</div>
  ${t.tipo === 'serie' && serie(l, t, f, mia)}
  ${m > 0 && h`<div class="media"><span>${d.personas.length > 1 ? 'Media del sofá' : 'Tu nota'}</span><span class="tit">${coma(m)} de 5</span></div>`}
  <button class="btn ${he || t.tipo === 'serie' ? 's' : ''}" data-a="opinar">${he ? 'Cambiar mi opinión' : t.tipo === 'serie' ? 'Valorar la serie' : 'La he visto'}</button>${ops}
  ${d.personas.length > 1 && faltan.length > 0 && t.tipo === 'peli' && h`<div class="tar"><h2>Todavía no la ${faltan.length > 1 ? 'han' : 'ha'} visto</h2>${faltan.map(p => h`<div class="pf">${coj(p)}<b class="x">${p.nombre}${p.id === l.persona ? ' (tú)' : ''}</b></div>`)}</div>`}
  <button class="txt" data-a="quitar">Quitar de la lista</button></main>${pie()}`;
};
function serie(l, t, f, mia) {
  const d = D(l), s = salidas(f), total = s.reduce((a, x) => a + x.caps, 0), van = d.personas.map(p => { const o = opi(l, t.id, p.id), u = ultimoCap(o); return u && { p, u, n: Object.keys(o.caps).reduce((a, k) => a + vistos(o, k).length, 0) }; }).filter(Boolean);
  const u = ultimoCap(mia), T = P.temp || (u && (s.find(x => x.n === u.t) && vistos(mia, u.t).length >= s.find(x => x.n === u.t).caps && s.find(x => x.n === u.t + 1) ? u.t + 1 : u.t)) || (s[0] && s[0].n) || 1, cs = s.length ? temporada(l, t, T) : null, ve = vistos(mia, T);
  const sig = cs && cs.caps.find(c => !ve.includes(c.n) && (!c.fecha || c.fecha <= hoy()));
  return h`${van.length > 0 && h`<div class="tar"><h2>${d.personas.length > 1 ? 'Por dónde va cada uno' : 'Por dónde vas'}</h2>${van.map(x => h`<div class="pf">${coj(x.p)}<div class="x"><b>${x.p.nombre}${x.p.id === l.persona ? ' (tú)' : ''}</b> <span class="nota peq">T${x.u.t}, capítulo ${x.u.c}</span>${total > 0 && h`<progress max="${total}" value="${Math.min(total, x.n)}" aria-label="${x.n} de ${total} capítulos"></progress>`}</div></div>`)}</div>`}
  ${s.length ? h`${s.length > 1 && h`<div class="chips" role="group" aria-label="Temporada">${s.map(x => chip(s.length > 4 ? 'T' + x.n : 'Temporada ' + x.n, x.n === T, 'temp', x.n))}</div>`}
    ${cs ? h`<div class="tar">${cs.caps.map(c => { const on = ve.includes(c.n), futuro = c.fecha && c.fecha > hoy(); return h`<button class="cap" aria-pressed="${on ? 'true' : 'false'}" data-a="cap" data-v="${T}" data-x="${c.n}" ${futuro ? h`disabled` : ''}><span class="caja">${I.ok}</span><span class="n">${c.n}. ${c.titulo || 'Capítulo ' + c.n}${futuro && h` <span class="min">sale el ${fechaTxt(c.fecha)}</span>`}</span><span class="cojs">${d.personas.length > 1 && d.personas.filter(p => vistos(opi(l, t.id, p.id), T).includes(c.n)).slice(0, 5).map(p => coj(p, 'p'))}</span></button>`; })}</div>
    ${sig ? h`<button class="btn" data-a="cap" data-v="${T}" data-x="${sig.n}">He visto el capítulo ${sig.n}</button><button class="txt" data-a="todat" data-v="${T}">He visto toda la temporada ${T}</button>` : ''}` : h`<p class="nota">Cargando los capítulos…</p>`}`
  : t.tmdb ? h`<p class="nota">${enLinea ? 'Cargando las temporadas…' : 'Sin conexión: los capítulos aparecerán al volver.'}</p>` : h`<form data-f="manocap" class="tar"><h2>¿Por dónde vas?</h2><div class="dos"><div class="campo"><label for="mt">Temporada</label><input id="mt" name="mt" type="number" inputmode="numeric" min="1" max="200" required value="${B.mt ?? (u ? u.t : 1)}"></div><div class="campo"><label for="mc">Capítulo</label><input id="mc" name="mc" type="number" inputmode="numeric" min="1" max="2000" required value="${B.mc ?? (u ? u.c : 1)}"></div></div><button class="btn">Guardar</button></form>`}`;
}
V.opinar = () => { const l = L(), t = l && tit(l, P.id); if (!t) return V.titulo(); const n = B.nota || 0; return h`${cab('Mi opinión')}<main><div class="fic">${cartel(t)}<div><h2>${t.titulo}</h2><p class="nota">${meta(t)}</p></div></div><form data-f="opinar">
  <div class="tar"><div class="pon" role="group" aria-label="Tu nota">${[1, 2, 3, 4, 5].map(i => h`<button type="button" data-a="nota" data-v="${i}" aria-label="${i} de 5" aria-pressed="${i === n ? 'true' : 'false'}">${estrella(i <= n)}</button>`)}</div><p class="cen"><b>${['Toca una estrella (opcional)', 'No me ha gustado', 'Floja', 'Está bien', 'Me ha gustado', 'Me ha encantado'][n]}</b></p></div>
  <div class="campo"><label for="fe">¿Cuándo? (opcional)</label><input id="fe" name="fecha" type="date" min="1950-01-01" max="${hoy()}" value="${B.fecha ?? ''}"></div>
  <div class="campo"><span class="et">¿Dónde?</span><div class="chips" role="group" aria-label="Dónde">${[['plataforma', 'Plataforma'], ['cine', 'Cine'], ['tele', 'Tele'], ['otro', 'Otro']].map(x => chip(x[1], B.donde === x[0], 'bor', 'donde', x[0]))}</div>${B.donde === 'plataforma' && h`<input name="plataforma" type="text" maxlength="40" aria-label="Qué plataforma" placeholder="¿Cuál? (opcional)" value="${B.plataforma ?? ''}">`}</div>
  <div class="campo"><label for="co">Comentario (opcional)</label><textarea id="co" name="comentario" maxlength="1000" placeholder="Lo verá la gente de esta lista">${B.comentario ?? ''}</textarea>${E.ranking && E.ranking.comentarios && E.ranking.listas.includes(l.codigo) && h`<p class="min">También saldrá en el ranking que compartes.</p>`}</div>
  ${t.estado !== 'vista' && h`<label class="chk"><input type="checkbox" name="pasar" ${B.pasar ? h`checked` : ''}>${D(l).personas.length > 1 ? 'Pasarla a Vista para toda la lista' : 'Pasarla a Vista'}</label>`}
  <button class="btn">Guardar mi opinión</button></form>${opi(l, t.id, l.persona) && (opi(l, t.id, l.persona).visto || opi(l, t.id, l.persona).nota) && h`<button class="txt" data-a="borraropi">Borrar mi opinión</button>`}</main>${pie()}`; };

/* ---------- Descubrir: para ti, novedades y premios ---------- */
const QUE = [['cines', 'En cines'], ['plataformas', 'En plataformas'], ['valoradas', 'Las mejor valoradas']];
let DL = []; // lo que se ve ahora, para saber qué se añade
function filaDes(l, r, i, razon, no) {
  const ya = D(l).titulos.find(t => t.tipo === r.tipo && t.tmdb === r.tmdb);
  return h`<li class="it">${cartel(r, 'm')}<div class="d"><b>${r.titulo}</b><span>${[r.tipo === 'serie' ? 'Serie' : 'Película', r.anio].filter(Boolean).join(', ')}${r.media && h`. TMDB: ${coma(r.media)} de 10`}</span>${P.t === 'nov' && (P.q || 'cines') === 'cines' ? r.edad != null && h`<span class="dv">${sello(r)}</span>` : dondeVer(l, r)}${razon && h`<span class="r">${razon}</span>`}${r.sinopsis && h`<span class="sin">${corta(r.sinopsis)}</span>`}<span class="bots">${ya ? h`<button class="txt" data-a="ver" data-v="${ya.id}">Ya está en ${ESTADOS.find(e => e[0] === ya.estado)[1]}</button>` : h`<button class="mini" data-a="dmas" data-v="${i}" aria-label="Añadir ${r.titulo}">Añadir</button>${no && h`<button class="txt" data-a="dno" data-v="${i}" aria-label="No me interesa ${r.titulo}">No me interesa</button>`}`}</span></div></li>`;
}
V.descubrir = () => {
  const l = L(), t = P.t || 'ti', que = P.q || 'cines'; let c; DL = [];
  if (t === 'ti') {
    const p = propuestas(l); p.lista = p.lista.filter(a => pasa(a.r, FI.descubrir)); DL = p.lista.map(a => a.r);
    c = p.lista.length ? h`<p class="nota">Según tus notas y las series que sigues. Se calcula en tu dispositivo.</p><ul class="lista">${p.lista.map((a, i) => filaDes(l, a.r, i, (a.por.estado === 'viendo' ? 'Porque sigues «' : 'Porque te gustó «') + a.por.titulo + '»', true))}</ul>`
      : p.falta ? h`<p class="nota">${enLinea ? 'Buscando propuestas…' : 'Sin conexión: las propuestas aparecerán al volver.'}</p>`
      : p.hay && cuantos(FI.descubrir) ? h`<div class="tar"><p>Ninguna propuesta con estos filtros. Prueba en Novedades.</p></div>`
      : h`<div class="tar"><h2>${p.hay ? 'Nada nuevo por ahora' : 'Todavía no te conozco'}</h2><p class="nota">${p.hay ? 'Pon nota a algo más y tendré de dónde tirar.' : 'Pon 4 o 5 estrellas a algo que te haya gustado, o empieza una serie, y aquí saldrán títulos parecidos.'}</p><button class="btn" data-a="ir" data-v="buscar">Añadir algo que he visto</button><button class="btn s" data-a="dtab" data-v="nov">Ver novedades</button></div>`;
  } else if (t === 'nov') {
    const d = novedades(l, que, FI.descubrir); DL = d ? d.resultados.filter(r => latino(r.titulo) && pasa(r, FI.descubrir)) : [];
    c = h`<div class="chips" role="group" aria-label="Novedades">${QUE.map(x => chip(x[1], que === x[0], 'dque', x[0]))}</div><p class="nota">${{ cines: 'En cines de España, o a punto de llegar.', plataformas: 'Títulos recientes que ya se ven en plataformas de España.', valoradas: 'De los dos últimos años y en plataformas de España, según el público de TMDB.' }[que]}</p>${d ? DL.length ? h`<ul class="lista">${DL.map((r, i) => filaDes(l, r, i))}</ul>` : h`<div class="tar"><p>${cuantos(FI.descubrir) ? 'Nada con estos filtros aquí.' : 'No hay nada que enseñar ahora mismo.'}</p></div>` : h`<p class="nota">${enLinea ? 'Cargando…' : 'Sin conexión: aparecerán al volver.'}</p>`}`;
  } else {
    const g = (l.ejemplo ? EJ.premios : window.PREMIOS360 || { galas: [] }).galas; DL = g.flatMap(x => x.t); let n = 0; const ve = r => !cuantos(FI.descubrir) || pasa(r.g ? r : conFicha(l, r), FI.descubrir);
    if (cuantos(FI.descubrir) && !l.ejemplo) DL.forEach(r => ficha(l, r));
    const gs = g.map(x => Object.assign({}, x, { t: x.t.filter(ve) })).filter(x => x.t.length); DL = gs.flatMap(x => x.t);
    c = !gs.length ? h`<div class="tar"><p>Ningún premio con estos filtros.</p></div>` : gs.map(x => h`<section class="gala"><h2>${x.nombre}</h2><p class="nota peq">${x.fecha}</p><ul class="lista">${x.t.map(r => filaDes(l, r, n++, r.premio))}</ul></section>`);
  }
  return h`${cab('Descubrir')}<main><div class="cf"><div class="tabs" role="group" aria-label="Qué enseñar">${[['ti', 'Para ti'], ['nov', 'Novedades'], ['pre', 'Premios']].map(([k, x]) => h`<button aria-pressed="${k === t ? 'true' : 'false'}" data-a="dtab" data-v="${k}">${x}</button>`)}</div>${btnFiltro('descubrir')}</div>${resumen('descubrir')}${c}${!l.ejemplo && h`<p class="min">Plataformas en España, según JustWatch.</p>`}${tmdb()}</main>${pie()}`;
};

/* ---------- Compartir la app ---------- */
V.recomendar = () => h`${cab('Compartir la app', E.listas.length ? 'lista' : 'inicio')}<main><div class="tar cen"><img class="logog" src="logo.svg" alt="Logo de SofaClub360" width="88" height="88"><h2>SofaClub360</h2><p class="nota">Una lista para tu gente, propuestas a vuestro gusto, novedades y un ranking de quién ve más. Gratis y sin cuentas.</p>${qr(WEB, 'Código QR de sofaclub360.appsis360.com')}<p class="min">Que lo escaneen con la cámara, o mándalo:</p><a class="btn" href="${WA(T_APP + WEB)}" target="_blank" rel="noopener">Enviar por WhatsApp</a>${navigator.share && h`<button class="btn s" data-a="recomendar">Enviar de otra forma</button>`}<button class="btn s" data-a="copapp">Copiar el enlace</button></div>
  <p class="nota">Con esto se abre la app, sin tus listas.${L() && !L().ejemplo ? ' Para que alguien entre en tu lista, usa Invitar.' : ''}</p>${L() && !L().ejemplo && !L().perdida && h`<button class="btn s" data-a="ir" data-v="compartir">Invitar a ${D(L()).nombre}</button>`}</main>${pie()}`;

/* ---------- ¿Qué vemos esta noche? ---------- */
function candidatas(l) {
  return D(l).titulos.filter(t => t.estado === 'pendiente' && (N.tipo === 'todo' || t.tipo === N.tipo) && (!N.corta || t.tipo === 'serie' || (t.duracion && t.duracion <= 120)) && !N.gente.some(p => (opi(l, t.id, p) || {}).visto) && (!cuantos(FI.noche) || pasa(conFicha(l, t), FI.noche)));
}
function sorteo() { const c = candidatas(L()); let r = c.filter(t => !N.salidas.includes(t.id)); if (!r.length) { N.salidas = []; r = c.length > 1 ? c.filter(t => t.id !== N.id) : c; } const t = r[crypto.getRandomValues(new Uint32Array(1))[0] % (r.length || 1)]; N.id = t ? t.id : null; if (t) N.salidas.push(t.id); }
V.noche = () => {
  const l = L(); if (!N) { N = { gente: D(l).personas.map(p => p.id), tipo: 'todo', corta: false, salidas: [], id: null }; sorteo(); D(l).titulos.filter(t => t.estado === 'pendiente').slice(0, 40).forEach(t => ficha(l, t)); }
  if (!N.id) sorteo(); // los datos para filtrar pueden llegar después
  const d = D(l), t = N.id && tit(l, N.id), espera = cuantos(FI.noche) && sinDatos(l, 'pendiente').some(x => !probadas.has(clave(x)) || enDonde || colaDonde.length);
  return h`${cab('¿Qué vemos esta noche?')}<main>${d.personas.length > 1 && h`<p>¿Quién está en el sofá?</p><div class="gente">${d.personas.map(p => h`<button class="per" aria-pressed="${N.gente.includes(p.id) ? 'true' : 'false'}" data-a="ngente" data-v="${p.id}">${coj(p)}<span>${p.nombre}</span></button>`)}</div>`}
  <div class="chips" role="group" aria-label="Filtros">${[['todo', 'Da igual'], ['peli', 'Película'], ['serie', 'Serie']].map(x => chip(x[1], N.tipo === x[0], 'nset', 'tipo', x[0]))}${chip('Menos de 2 h', N.corta, 'ncorta', '')}${btnFiltro('noche')}</div>${resumen('noche')}
  ${t ? h`<section class="noc" aria-live="polite">${cartel(t, 'xg')}<h2>${t.titulo}</h2><p>${meta(t)}. ${t.recomienda ? 'La recomienda ' + t.recomienda + '. ' : ''}${d.personas.length > 1 ? 'No la ha visto nadie de los que estáis.' : ''}</p>${dondeVer(l, t)}<button class="btn y" data-a="lavemos">La vemos</button><button class="btn h" data-a="otra">Propón otra</button></section>${!l.ejemplo && t.tmdb && h`<p class="min">Plataformas en España, según JustWatch.</p>`}` : espera ? h`<p class="nota" role="status">Buscando entre tus títulos…</p>` : h`<div class="tar"><h2>Nada que encaje</h2><p class="nota">Quita algún filtro o añade más títulos a Pendiente.</p><button class="btn" data-a="ir" data-v="buscar">Añadir serie o película</button></div>`}</main>${pie()}`;
};

/* ---------- Ranking ---------- */
const listasRk = () => { const r = E.listas.filter(l => !l.ejemplo && !l.perdida && yo(l)); return r.length ? r : E.listas.filter(l => l.ejemplo); };
function miRanking(ls) {
  const m = new Map();
  ls.forEach(l => D(l).titulos.forEach(t => { const o = opi(l, t.id, l.persona); if (!o || !o.nota) return; const k = t.tmdb ? t.tipo + t.tmdb : l.codigo + t.id, a = m.get(k); if (!a || String(a.o.cambiado) < String(o.cambiado)) m.set(k, { t, o }); }));
  return [...m.values()].sort((a, b) => b.o.nota - a.o.nota || String(b.o.fecha || '').localeCompare(String(a.o.fecha || '')) || String(b.o.cambiado).localeCompare(String(a.o.cambiado)));
}
// Ranking de las personas de una lista: se calcula aquí, con lo que ya ve todo el sofá
const PUNTOS = { peli: 10, cap: 3, serie: 10, nota: 5 };
const conSofa = () => { const l = L(); return !!l && !l.perdida && D(l).personas.length > 1 && !!yo(l); };
function puntos(l, p) {
  const x = { p, pelis: 0, series: 0, caps: 0, notas: 0, pts: 0 };
  D(l).titulos.forEach(t => {
    const o = opi(l, t.id, p.id); if (!o) return;
    if (t.tipo === 'serie') {
      const c = Object.keys(o.caps || {}).reduce((a, n) => a + vistos(o, n).length, 0); if (!c && !o.visto && !o.nota) return;
      x.series++; x.caps += c; x.pts += Math.max(c * PUNTOS.cap, o.visto || o.nota ? PUNTOS.serie : 0); // vista sin marcar capítulos
    } else { if (!o.visto && !o.nota) return; x.pelis++; x.pts += PUNTOS.peli; }
    if (o.nota) { x.notas++; x.pts += PUNTOS.nota; }
  });
  return x;
}
function rankingSofa(l) { const r = D(l).personas.map(p => puntos(l, p)).sort((a, b) => b.pts - a.pts || a.p.nombre.localeCompare(b.p.nombre, 'es')); r.forEach(x => { x.n = 1 + r.filter(y => y.pts > x.pts).length; }); return r; }
function verSofa(l) {
  const r = rankingSofa(l), cu = (n, u, v) => n + ' ' + (n === 1 ? u : v), mas = (k, t, u, v) => { const m = Math.max(...r.map(x => x[k])), g = r.filter(x => x[k] === m); return m > 0 && g.length < r.length ? h`<li><span>${t}</span><b>${juntar(g.map(x => x.p.nombre))}</b><span>${cu(m, u, v)}</span></li>` : ''; };
  if (!r[0].pts) return h`<div class="tar"><h2>Todos a cero</h2><p class="nota">Marcad lo que habéis visto en «${D(l).nombre}» y poned nota: aquí saldrá quién va ganando.</p></div>`;
  const extra = [mas('pelis', 'Más pelis', 'peli', 'pelis'), mas('series', 'Más series', 'serie', 'series'), mas('caps', 'Más capítulos', 'capítulo', 'capítulos'), mas('notas', 'Más notas puestas', 'nota', 'notas')].filter(Boolean);
  return h`<p class="nota">Quién ha visto más en «${D(l).nombre}». Toca a alguien para ver lo suyo.</p><ol class="lista">${r.map(x => h`<li><button class="it rk ${x.n === 1 && x.pts ? 'rk1' : ''}" data-a="lode" data-v="${x.p.id}"><span class="num">${x.n}</span>${coj(x.p)}<span class="d"><b>${x.p.nombre}${x.p.id === l.persona ? ' (tú)' : ''}</b><span>${x.pts ? [x.pelis && cu(x.pelis, 'peli', 'pelis'), x.series && cu(x.series, 'serie', 'series') + (x.caps ? ' (' + cu(x.caps, 'capítulo', 'capítulos') + ')' : ''), x.notas ? cu(x.notas, 'nota', 'notas') : 'sin notas'].filter(Boolean).join(', ') : 'Aún no ha marcado nada'}</span></span><span class="pts"><b>${x.pts}</b> ${x.pts === 1 ? 'punto' : 'puntos'}</span></button></li>`)}</ol>
  ${extra.length > 0 && h`<ul class="tar mas">${extra}</ul>`}<p class="nota peq">Cómo se puntúa: ${PUNTOS.peli} puntos por peli, ${PUNTOS.cap} por capítulo y ${PUNTOS.nota} más por cada nota que pones. Una serie marcada como vista sin capítulos vale ${PUNTOS.serie}.</p>`;
}
const filaRk = (x, i, extra, com = true) => h`<li class="it rk ${i === 0 ? 'rk1' : ''}"><span class="num">${i + 1}</span>${cartel(x.t, i === 0 ? 'm' : 'c')}<div class="d"><b>${x.t.titulo}</b>${estrellas(x.o.nota, 'p')}${com && x.o.comentario && h`<span>${x.o.comentario}</span>`}${extra}</div></li>`;
V.ranking = () => {
  const todo = miRanking(listasRk()), f = P.f || 'todo', a = new Date().getFullYear() + '-', r = todo.filter(x => f === 'todo' || (f === 'anio' ? String(x.o.fecha || '').startsWith(a) : x.t.tipo === f));
  const tabs = conSofa() && h`<div class="tabs" role="group" aria-label="Qué ranking">${[['', 'Mis notas'], ['sofa', 'El sofá']].map(x => h`<button aria-pressed="${(P.t || '') === x[0] ? 'true' : 'false'}" data-a="rkt" data-v="${x[0]}">${x[1]}</button>`)}</div>`;
  if (tabs && P.t === 'sofa') return h`${cab('Rankings')}<main>${tabs}${verSofa(L())}</main>${pie()}`;
  return h`${cab(tabs ? 'Rankings' : 'Mi ranking')}<main>${tabs}<p class="nota">Todo lo que has valorado en tus listas, de mejor a peor.</p>${todo.length > 0 && h`<div class="chips" role="group" aria-label="Filtro">${[['todo', 'Todo'], ['serie', 'Series'], ['peli', 'Películas'], ['anio', 'Este año']].map(x => chip(x[1], f === x[0], 'rkf', x[0]))}</div>`}
  ${r.length ? h`<ol class="lista">${r.map((x, i) => filaRk(x, i))}</ol><p class="nota peq">Con la misma nota, primero lo último que viste.</p>` : h`<div class="tar"><h2>${todo.length ? 'Nada con este filtro' : 'Tu ranking está vacío'}</h2><p class="nota">${todo.length ? 'Prueba con otro.' : 'Pon nota a algo que hayas visto y aparecerá aquí.'}</p></div>`}
  ${todo.length > 0 && h`<button class="btn" data-a="comprk">Compartir mi ranking</button>`}</main>${pie()}`;
};
const enlaceRk = () => WEB + '#r=' + E.ranking.codigo;
V.compranking = () => {
  const ls = listasRk(), ej = ls.every(l => l.ejemplo), r = miRanking(ls.filter(l => B.listas.includes(l.codigo)));
  return h`${cab('Compartir mi ranking', 'ranking')}<main><label class="chk"><input type="checkbox" data-c="com" ${B.com ? h`checked` : ''}><span><b>Incluir mis comentarios</b><br><span class="nota peq">Si lo quitas, solo se ven las notas</span></span></label>
  ${ls.length > 1 && h`<div class="campo"><span class="et">¿De qué listas?</span><div class="chips" role="group" aria-label="Listas">${ls.map(l => chip(D(l).nombre, B.listas.includes(l.codigo), 'rkl', l.codigo))}</div></div>`}
  ${r[0] && h`<div class="campo"><span class="et">Así se verá</span><ol class="lista">${filaRk(r[0], 0, '', B.com)}</ol></div>`}
  ${ej ? h`<div class="tar av"><p>En el ejemplo no se crean enlaces. Con tu lista de verdad podrás mandarlo a quien quieras.</p></div><button class="btn" data-a="finejemplo">Crear mi lista de verdad</button>` : E.ranking ? h`<div class="tar"><h2>Tu enlace</h2><div class="enl">${enlaceRk().slice(8)}</div><a class="btn" href="${WA(T_RK + enlaceRk())}" target="_blank" rel="noopener">Enviar por WhatsApp</a><div class="dos">${navigator.share && h`<button class="btn s" data-a="envrk">Otra forma</button>`}<button class="btn s" data-a="coprk">Copiar</button></div></div>` : h`<button class="btn" data-a="crearrk" ${P.ocup ? h`disabled` : ''}>Crear el enlace</button>`}
  <div class="tar"><p><b>Quien lo abra solo puede mirar.</b> Ve tu nombre, tus notas y los comentarios si los incluyes. No ve tus listas ni lo que opinan los demás.</p></div>
  ${E.ranking && h`<p class="nota peq">El enlace se actualiza solo cuando valoras algo nuevo.</p><button class="txt" data-a="finrk">Dejar de compartir</button>`}</main>${pie()}`;
};
V.amigo = () => !AM ? h`${cab('Abriendo el ranking…')}<main><p class="nota">Un momento.</p></main>` : AM.error ? h`${cab('Ranking')}<main><div class="tar av"><h2>${AM.error === 'enlace' ? 'Este ranking ya no se comparte' : 'No se ha podido abrir'}</h2><p>${AM.error === 'enlace' ? 'Quien te lo envió ha dejado de compartirlo.' : mensaje(AM.error)}</p></div><button class="btn" data-a="ir" data-v="lista">Ir a SofaClub360</button></main>${pie()}`
  : h`<header class="cab"><div class="alto"><h1 tabindex="-1">El ranking de ${AM.nombre}</h1></div>${sofa([{ nombre: AM.nombre, color: AM.color }], 3)}</header><main>
  ${AM.titulos.length ? h`<ol class="lista">${AM.titulos.map((t, i) => filaRk({ t, o: t }, i, h`<button class="chip" data-a="quiero" data-v="${i}" aria-label="Quiero ver ${t.titulo}">Quiero verla</button>`))}</ol>` : h`<div class="tar"><p>Todavía no hay nada valorado.</p></div>`}
  <div class="tar"><h2>¿Y el tuyo?</h2><p class="nota">Apunta lo que ves con tu gente y haz tu propio ranking. Gratis y sin cuentas.</p><button class="btn" data-a="ir" data-v="${E.listas.length ? 'ranking' : 'inicio'}">${E.listas.length ? 'Ver mi ranking' : 'Hacer mi ranking'}</button></div>${tmdb()}</main>${pie()}`;

/* ---------- Compartir y ajustes de la lista ---------- */
V.compartir = () => { const l = L(), d = D(l), y = yo(l) || {}; return h`${cab('Invitar a ' + d.nombre)}<main>
  <div class="tar"><h2>Enlace de la lista</h2><div class="enl">${enlaceLista(l).slice(8)}</div><a class="btn" href="${WA(T_LISTA + enlaceLista(l))}" target="_blank" rel="noopener">Enviar por WhatsApp</a><div class="dos">${navigator.share && h`<button class="btn s" data-a="envl">Otra forma</button>`}<button class="btn s" data-a="copl">Copiar</button></div><details><summary>Enseñar un código QR</summary>${qr(enlaceLista(l), 'Código QR del enlace de la lista')}<p class="min cen">Quien lo escanee entra en la lista.</p></details></div>
  <div class="tar av"><p><b>Quien tenga el enlace puede ver y cambiar la lista.</b> Mándalo solo a tu gente.</p></div>
  <div class="tar"><h2>En el sofá</h2>${d.personas.map(p => h`<div class="pf">${coj(p)}<b class="x">${p.nombre}${p.id === l.persona ? ' (tú)' : ''}</b>${p.id !== l.persona && h`<button class="txt" data-a="echar" data-v="${p.id}" aria-label="Quitar a ${p.nombre}">Quitar</button>`}</div>`)}</div>
  <form data-f="ajustes" class="tar"><h2>Ajustes</h2><div class="campo"><label for="an">Nombre de la lista</label><input id="an" name="lis" type="text" maxlength="40" required value="${B.lis ?? d.nombre}"></div><div class="campo"><label for="ay">Tu nombre</label><input id="ay" name="nom" type="text" maxlength="30" required value="${B.nom ?? y.nombre ?? ''}"></div>
  <div class="campo"><span class="et">Color de tu cojín</span><div class="chips" role="group" aria-label="Color">${Array.from({ length: 12 }, (_, i) => h`<button type="button" class="coj c${i}" data-a="bor" data-v="color" data-x="${i}" aria-label="Color ${i + 1}" aria-pressed="${(B.color ?? y.color) === i ? 'true' : 'false'}">${(B.color ?? y.color) === i ? I.ok : ''}</button>`)}</div></div><button class="btn s">Guardar</button></form>
  <button class="btn s" data-a="cambiaenl">Cambiar el enlace</button><p class="nota peq">El enlace antiguo deja de funcionar y tendrás que mandar el nuevo. Si nadie abre la lista en 18 meses, se borra sola.</p>
  <button class="txt" data-a="salir" data-v="${l.codigo}">Quitarla de este dispositivo</button><button class="txt" data-a="borrarl">Borrar la lista para todos</button></main>${pie()}`; };

const SIS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ? 1 : /Android/.test(navigator.userAgent) ? 0 : 2;
let instalador = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalador = e; if (P.v === 'instalar') pintar(); });
V.instalar = () => { const t = P.s ?? SIS, l = L(), pasos = [['Abre esta página en Chrome.', 'Toca el menú de los tres puntos.', 'Elige «Instalar aplicación» o «Añadir a pantalla de inicio».', 'Confirma con «Instalar».'], ['Abre esta página en Safari.', 'Toca el botón Compartir.', 'Baja y elige «Añadir a pantalla de inicio».', 'Toca «Añadir».'], ['Abre esta página en Chrome o Edge.', 'Busca el icono de instalar en la barra de direcciones.', 'Pulsa «Instalar».', 'Se abrirá en su propia ventana.']][t];
  return h`${cab('Instalar SofaClub360')}<main>${instalada() ? h`<div class="tar av"><p><b>Ya la tienes instalada.</b></p></div>` : h`<p>Tendrás la app a mano, con su icono, y podrás mirar tus listas sin conexión.</p>${instalador && h`<button class="btn" data-a="instalar">Instalar ahora</button>`}`}
  <div class="tabs" role="group" aria-label="Sistema">${['Android', 'iPhone', 'Ordenador'].map((n, i) => h`<button aria-pressed="${i === t ? 'true' : 'false'}" data-a="sis" data-v="${i}">${n}</button>`)}</div>
  <ol class="pasos">${pasos.map((x, i) => h`<li><span class="n">${i + 1}</span><span>${x}</span></li>`)}</ol>
  ${t === 1 && h`<div class="tar av"><p><b>En el iPhone, la app instalada empieza vacía.</b> ${l && !l.ejemplo ? 'Copia antes el enlace de tu lista y pégalo al abrirla.' : 'Si ya tienes una lista, pega su enlace al abrirla.'}</p>${l && !l.ejemplo && h`<button class="btn s" data-a="copl">Copiar el enlace de mi lista</button>`}</div>`}
  <button class="btn s" data-a="ir" data-v="lista">${E.listas.length ? 'Volver a mi lista' : 'Seguir sin instalar'}</button></main>${pie()}`; };
const PA = { A: { nombre: 'Ana', color: 0 }, L: { nombre: 'Leo', color: 1 }, N: { nombre: 'Nora', color: 2 }, P: { nombre: 'Pau', color: 3 } };
V.recorrido = () => { const i = P.i || 0, c = k => cartel({ arte: k }, 'm'), R = [
  ['Tu lista es un sofá', 'Cada lista es un sofá, y cada persona tiene su cojín. Puedes tener varios: el tuyo, el de casa, el de los amigos.', () => sofa([PA.A], 3)],
  ['Invita con un enlace', 'Mándalo a tu gente. Lo abren, ponen su nombre y ya están dentro. Sin instalar ni registrarse.', () => h`<div class="glob">¿Te sientas? Te paso el enlace</div>${sofa([PA.A, PA.L, PA.N], 1)}`],
  ['Apunta lo que queréis ver', 'Busca una serie o película y guárdala en Pendiente, Viendo o Vista. Todos lo ven al momento.', () => h`<div class="fila">${c('olmeda')}${c('bruma')}${c('menta')}</div>${sofa([PA.A, PA.L, PA.N, PA.P])}`],
  ['Cada uno, su opinión', 'Pon tu nota de 1 a 5 y, si quieres, un comentario. Tendrás tu ranking y otro del sofá, para ver quién lleva más.', () => [[PA.A, 4], [PA.L, 5], [PA.N, 3]].map(x => h`<div class="op">${coj(x[0])}${estrellas(x[1])}</div>`)],
  ['¿Qué vemos esta noche?', 'Di quién está en el sofá y la app propone algo que no haya visto nadie. En Descubrir, más ideas según tus gustos, novedades y premios.', () => h`${c('olmeda')}${sofa([PA.A, PA.L, PA.N, PA.P])}`]], r = R[i];
  return h`<div class="rec"><button class="sal" data-a="finrec">Saltar</button><div class="dib">${r[2]()}</div></div><main class="mrec"><div class="pts" role="img" aria-label="Paso ${i + 1} de 5">${R.map((_, j) => h`<i class="${j === i ? 'on' : ''}"></i>`)}</div><h1 tabindex="-1">${r[0]}</h1><p>${r[1]}</p><div class="dos">${i > 0 && h`<button class="btn s" data-a="paso" data-v="${i - 1}">Anterior</button>`}<button class="btn" data-a="${i < 4 ? 'paso' : 'finrec'}" data-v="${i + 1}">${i < 4 ? 'Siguiente' : 'Empezar'}</button></div></main>${pie()}`; };

/* ---------- Avisos en el móvil: solo para quien los enciende ----------
   Se envían la dirección de avisos del navegador, qué avisos quiere, los números de TMDB de las series que sigue
   y el título propuesto de la semana, que se elige aquí. Ni nombre, ni notas, ni comentarios. */
const AV = (() => {
  const puede = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const estado = () => !puede() ? (SIS === 1 && !instalada() ? 'instalar' : 'viejo') : Notification.permission === 'denied' ? 'bloqueado' : E.avisos.on && Notification.permission === 'granted' ? 'on' : 'off';
  async function suscribe() {
    const reg = await navigator.serviceWorker.ready, ya = await reg.pushManager.getSubscription(); if (ya) return ya;
    const r = await rpc('sc360_avisos_vapid', {}); if (!r.clave) throw new Error('clave');
    return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(r.clave) });
  }
  const mias = () => E.listas.filter(l => !l.ejemplo && !l.perdida);
  const series = () => [...new Set(mias().flatMap(l => D(l).titulos.filter(t => { if (t.tipo !== 'serie' || !t.tmdb) return false; const o = opi(l, t.id, l.persona); return ultimoCap(o) || (o && o.visto) || t.estado === 'viendo'; }).map(t => t.tmdb)))].slice(0, 150);
  function rec() { // una por semana, de viernes a viernes, sin repetir
    const a = E.avisos, l = mias().find(x => x === L()) || mias()[0], w = Math.floor((Date.now() - Date.UTC(2027, 0, 1, 20)) / 6048e5); if (!l) return null;
    const ya = a.rec && a.rec.w === w && !E.no.includes(a.rec.k) && !mias().some(m => D(m).titulos.some(t => t.tmdb && clave(t) === a.rec.k)); if (ya) return { t: a.rec.t };
    const p = propuestas(l).lista.find(x => !a.recs.includes(clave(x.r))); if (!p) return null;
    a.rec = { w, t: p.r.titulo.slice(0, 120), k: clave(p.r) }; a.recs = a.recs.concat(a.rec.k).slice(-60); return { t: a.rec.t };
  }
  async function envia() {
    const a = E.avisos, d = { p_nuevas: a.nuevas, p_semana: a.semana, p_fechas: a.fechas, p_series: a.nuevas ? series() : [], p_rec: a.semana ? rec() : null }, firma = hoy() + JSON.stringify(d);
    if (firma === a.firma) return;
    const r = await rpc('sc360_avisos_alta', Object.assign({ p_sub: (await suscribe()).toJSON() }, d)); if (r.error) throw new Error(r.error);
    a.firma = firma; guardar();
  }
  let reloj = 0;
  return {
    estado,
    cambio() { if (estado() !== 'on') return; clearTimeout(reloj); reloj = setTimeout(() => envia().catch(() => {}), 2500); },
    async activar() {
      const permiso = await Notification.requestPermission(); if (permiso !== 'granted') return 'permiso';
      E.avisos.firma = ''; try { await envia(); } catch (e) { return MENSAJES[e.message] ? e.message : 'servidor'; }
      E.avisos.on = true; guardar(); avisosCambio();
      (await navigator.serviceWorker.ready).showNotification('🛋️ Avisos encendidos', { body: 'Así te llegarán. Nunca más de uno al día.', icon: 'icon-192.png', tag: 'sc360-hola', lang: 'es', data: { url: '/' } }).catch(() => {});
      return '';
    },
    async apagar() {
      clearTimeout(reloj); const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
      if (s) { const j = s.toJSON(), r = await rpc('sc360_avisos_baja', { p_endpoint: j.endpoint, p_auth: j.keys.auth }); if (r.error) return r.error; await s.unsubscribe(); }
      Object.assign(E.avisos, { on: false, firma: '', rec: null }); guardar(); return '';
    }
  };
})();
function avisosCambio() { AV.cambio(); }
const AVISOS = [['nuevas', 'Temporadas nuevas', 'El día que sale una de las series que sigues'], ['semana', 'La propuesta del viernes', 'Algo que ver, elegido por lo que te gusta'], ['fechas', 'Ocasiones especiales', 'Premios, Halloween, Navidad… Unas seis al año']];
V.avisos = () => { const e = AV.estado(), a = E.avisos;
  return h`${cab('Avisos en el móvil', E.listas.length ? 'lista' : 'inicio')}<main><p>Te aviso cuando haya algo que merezca el sofá. <b>Nunca más de uno al día.</b></p>
  ${e === 'instalar' ? h`<div class="tar av"><h2>Primero, instálala</h2><p>En el iPhone, los avisos solo llegan con la app en la pantalla de inicio.</p><button class="btn" data-a="ir" data-v="instalar">Cómo instalarla</button></div>`
  : e === 'viejo' ? h`<div class="tar av"><p>Este navegador no admite avisos. Prueba con Chrome, Edge, Firefox o Safari al día.</p></div>`
  : e === 'bloqueado' ? h`<div class="tar av"><h2>Están bloqueados</h2><p>Abre los ajustes de tu móvil o del navegador, busca SofaClub360, permite las notificaciones y vuelve aquí.</p></div>` : ''}
  ${AVISOS.map(x => h`<label class="chk"><input type="checkbox" data-c="av" value="${x[0]}" ${a[x[0]] ? h`checked` : ''} ${e === 'on' || e === 'off' ? '' : h`disabled`}><span><b>${x[1]}</b><br><span class="nota peq">${x[2]}</span></span></label>`)}
  ${e === 'off' && h`<button class="btn" data-a="avon" ${P.ocup ? h`disabled` : ''}>${P.ocup ? 'Un momento…' : 'Encender los avisos'}</button>`}
  ${e === 'on' && h`<p class="nota"><b>Encendidos en este dispositivo.</b></p><button class="btn s" data-a="avoff" ${P.ocup ? h`disabled` : ''}>Apagar los avisos</button>`}
  <div class="tar"><p class="nota peq">Para avisarte se guardan la dirección de avisos de este dispositivo, qué series sigues y el título que te propongo. Ni tu nombre, ni tus notas, ni tus comentarios. Se borra al apagarlos o si pasas 6 meses sin abrir la app.</p></div></main>${pie()}`; };

/* ---------- Pintar y navegar ---------- */
const SIN_LISTA = new Set(['inicio', 'listas', 'recorrido', 'instalar', 'amigo', 'invitado', 'ranking', 'recomendar', 'avisos']), FORM = new Set(['inicio', 'anadir', 'opinar', 'compartir', 'buscar', 'invitado', 'recorrido', 'instalar', 'compranking']);
function pintar(foco) {
  const a = document.activeElement, m = a && a.dataset && a.dataset.a ? [a.dataset.a, a.dataset.v, a.dataset.x] : null, idf = a && a.id;
  if (!V[P.v] || (!L() && !SIN_LISTA.has(P.v) && P.v !== 'lista') || (P.v === 'anadir' && !P.r) || (P.v === 'compranking' && !B.listas)) P = { v: 'lista' };
  app.innerHTML = V[P.v]().s; if (ojo) { ojo.disconnect(); colaDonde.length = 0; app.querySelectorAll('[data-w]').forEach(e => ojo.observe(e)); } pedirFaltan();
  if (foco) { scrollTo(0, 0); const t = app.querySelector('h1'); if (t) t.focus({ preventScroll: true }); }
  else if (m) { const e = [...app.querySelectorAll('[data-a]')].find(x => x.dataset.a === m[0] && x.dataset.v === m[1] && x.dataset.x === m[2]); if (e) e.focus({ preventScroll: true }); }
  else if (idf && a !== document.body) { const e = document.getElementById(idf); if (e && app.contains(e)) e.focus({ preventScroll: true }); }
}
function refrescar() { avisosCambio(); // cambios que llegan de fuera: nunca pisa lo que se está escribiendo
  const a = document.activeElement; if (FORM.has(P.v) && !(P.v === 'invitado')) return; if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && app.contains(a)) return; if ($('#dlg').open) return; pintar();
}
function ir(v, extra, sustituir) { P = Object.assign({ v }, extra); history[sustituir ? 'replaceState' : 'pushState']({ p: P, d: sustituir ? (history.state || {}).d || 0 : ((history.state || {}).d || 0) + 1 }, '', location.pathname); pintar(true); }
addEventListener('popstate', e => { if ($('#dlg').open) $('#dlg').close('no'); if (leerEnlace()) return; B = {}; P = (e.state && e.state.p) || { v: 'lista' }; if (P.v === 'opinar') borradorOpinion(); if (P.v === 'noche') N = N || null; pintar(true); });
const guardaP = () => history.replaceState({ p: P, d: (history.state || {}).d || 0 }, '');
const RUTAS = { descubrir: ['descubrir'], novedades: ['descubrir', { t: 'nov' }], premios: ['descubrir', { t: 'pre' }], noche: ['noche'], ranking: ['ranking'], buscar: ['buscar'], viendo: ['lista', { tab: 'viendo' }] };
function ruta(r) { if (!Object.hasOwn(RUTAS, r)) return false; if (!L() || L().perdida || !yo(L())) return false; if (r === 'noche') N = null; B = {}; ir(...RUTAS[r]); return true; }
function volver(a) { if (((history.state || {}).d || 0) > 0) history.back(); else ir(a, null, true); }
function borradorOpinion() { const l = L(), o = (l && opi(l, P.id, l.persona)) || {}, t = l && tit(l, P.id); B = { nota: o.nota || 0, fecha: o.fecha ?? (o.visto ? '' : hoy()), donde: o.donde, plataforma: o.plataforma, comentario: o.comentario, pasar: !!t && (D(l).personas.length === 1 || D(l).personas.every(p => p.id === l.persona || (opi(l, t.id, p.id) || {}).visto)) }; }

/* ---------- Enlaces: #l= invita a una lista, #r= enseña un ranking. Se quitan de la dirección al leerlos ---------- */
let INV = null;
const RL = /#l=([A-Za-z0-9_-]{8,20})\.([A-Za-z0-9_-]{24,64})/, RR = /#r=([A-Za-z0-9_-]{24})(?![A-Za-z0-9_-])/;
function leerEnlace(s = location.hash) {
  const l = s.match(RL), r = s.match(RR);
  if (location.hash) history.replaceState(history.state, '', location.pathname);
  if (l) { abrirLista(l[1], l[2]); return true; }
  if (r) { AM = null; ir('amigo', null, true); rpc('sc360_ranking_ver', { p_codigo: r[1] }).then(d => { AM = d.error ? d : { nombre: d.nombre || '', color: d.color, titulos: d.titulos || [] }; if (P.v === 'amigo') pintar(); }); return true; }
  return false;
}
addEventListener('hashchange', () => leerEnlace());
async function abrirLista(codigo, clave) {
  const ya = E.listas.find(l => l.codigo === codigo);
  if (ya && ya.clave === clave && !ya.perdida) { E.actual = codigo; guardar(); ir('lista', null, true); sinc(ya); return; }
  INV = null; ir('invitado', { cargando: true }, true);
  const d = await rpc('sc360_leer', { p_codigo: codigo, p_clave: clave, p_rev: 0 });
  if (d.error) { toast(mensaje(d.error)); ir(E.listas.length ? 'lista' : 'inicio', null, true); return; }
  const base = { nombre: d.nombre, personas: d.personas || [], titulos: d.titulos || [], opiniones: d.opiniones || [] };
  if (ya) { Object.assign(ya, { clave, base, rev: d.rev, nombre: d.nombre, vista: null }); delete ya.perdida; E.actual = codigo; guardarBase(ya); guardar(); ir('lista', null, true); sinc(ya); return; }
  INV = { codigo, clave, persona: null, nombre: d.nombre, rev: d.rev, cola: [], base }; B = {}; ir('invitado', null, true);
}
function entrar(persona, op) {
  const l = INV || L(); l.persona = persona; E.recorrido = true;
  if (INV) { E.listas = E.listas.filter(x => !x.ejemplo); E.listas.push(l); E.actual = l.codigo; guardarBase(l); INV = null; }
  l.vista = null; guardar(); if (op) cambiar(l, op); else sinc(l); ir('lista', null, true); guardarPendiente();
}
function libre(ps) { const u = new Set(ps.map(p => p.color)); for (let i = 0; i < 12; i++) if (!u.has(i)) return i; return ps.length % 12; }
function guardarPendiente() { if (!porAnadir || !L() || L().ejemplo) return; const r = porAnadir; porAnadir = null; B = {}; ir('anadir', { r }); }

/* ---------- Acciones ---------- */
const A = {
  ir: v => { B = {}; if (v === 'buscar' && P.v !== 'anadir') FI.buscar = {}, Q = { q: '', tipo: 'todo', res: null, err: '', n: Q.n + 1 }; ir(v); },
  volver, tab: v => { P.tab = v; history.replaceState({ p: P, d: (history.state || {}).d || 0 }, ''); pintar(); if (v === 'viendo') { const l = L(); D(l).titulos.filter(t => t.tipo === 'serie' && t.estado !== 'pendiente').slice(0, 20).forEach(t => ficha(l, t)); } },
  ver: id => { B = {}; ir('titulo', { id }); },
  abrir: c => { E.actual = c; FI.lista = {}; QUIEN = null; guardar(); sinc(L()); ir('lista'); },
  ejemplo: () => { const l = { codigo: 'ejemplo', clave: '', persona: 'ejana1', nombre: 'En casa', ejemplo: true, cola: [], base: EJ.lista() }; E.listas.push(l); E.actual = 'ejemplo'; guardarBase(l); guardar(); ir('lista', null, true); },
  noejemplo: () => toast('En el ejemplo no se puede invitar. Crea tu lista para mandar el enlace.'),
  finejemplo: () => { E.listas = E.listas.filter(l => !l.ejemplo); localStorage.removeItem('sc360:l:ejemplo'); E.actual = E.listas[0] ? E.listas[0].codigo : null; guardar(); ir('inicio', null, true); },
  avno: () => { E.avisos.no = true; guardar(); pintar(); },
  avon: async () => { if (!AVISOS.some(x => E.avisos[x[0]])) return toast('Marca al menos un aviso.'); P.ocup = true; pintar(); const r = await AV.activar(); P.ocup = false; if (P.v === 'avisos') pintar(); toast(r === 'permiso' ? 'No has dado permiso. Puedes encenderlos cuando quieras.' : r ? mensaje(r) : 'Avisos encendidos'); },
  avoff: async () => { P.ocup = true; pintar(); const r = await AV.apagar().catch(() => 'servidor'); P.ocup = false; if (P.v === 'avisos') pintar(); toast(r ? mensaje(r) : 'Avisos apagados'); },
  promono: () => { E.promoNo = true; guardar(); pintar(); },
  recomendar: () => enviar(T_APP.trim(), WEB), copapp: () => copiar(WEB),
  instalarya: () => instalador ? A.instalar() : A.ir('instalar'),
  dtab: v => { P.t = v; guardaP(); pintar(true); }, dque: v => { P.q = v; guardaP(); pintar(); },
  dmas: i => { if (DL[i]) colocar(DL[i]); },
  dno: i => { const r = DL[i]; if (!r) return; E.no = E.no.filter(x => x !== clave(r)).concat(clave(r)).slice(-400); guardar(); toast('No te la volveré a proponer'); pintar(); },
  soy: id => entrar(id),
  quien: v => { if (D(L()).personas.length < 2) { toast('De momento estás tú. Toca un hueco para invitar a alguien.'); return; } // tocar: solo lo suyo; otra vez: todo. En «+2» se pasa por las demás personas
    if (v !== '+') QUIEN = QUIEN === v ? null : v; else { const r = D(L()).personas.slice(5), i = r.findIndex(p => p.id === QUIEN); QUIEN = i + 1 < r.length ? r[i + 1].id : null; }
    probadas.clear(); pintar(); scrollTo(0, 0);
  },
  filtro: v => filtrar(v), sinfiltro: v => { FI[v] = {}; trasFiltro(v); },
  elegir: i => colocar(Q.res[i]),
  amano: () => { B = { tit: Q.q }; ir('anadir', { r: {} }); },
  bor: (v, x) => { B[v] = v === 'color' ? Number(x) : v === 'donde' && B.donde === x ? null : x; pintar(); },
  nota: v => { B.nota = B.nota === Number(v) ? 0 : Number(v); pintar(); },
  opinar: () => { const id = P.id; P = { v: 'opinar', id }; borradorOpinion(); const b = B; ir('opinar', { id, de: 1 }); B = b; },
  estado: v => { cambiar(L(), { op: 'titulo.poner', id: P.id, estado: v }); pintar(); },
  temp: n => { P.temp = Number(n); pintar(); },
  cap: (t, c) => { const l = L(), ti = tit(l, P.id), o = opi(l, P.id, l.persona), ve = new Set(vistos(o, t)), n = Number(c); if (ve.has(n)) ve.delete(n); else ve.add(n); ponCaps(l, ti, o, t, [...ve]); },
  todat: t => { const l = L(), ti = tit(l, P.id), o = opi(l, P.id, l.persona), s = temporada(l, ti, Number(t)); if (s) ponCaps(l, ti, o, t, s.caps.filter(c => !c.fecha || c.fecha <= hoy()).map(c => c.n)); },
  quitar: async () => { const l = L(), id = P.id, t = tit(l, id); if (await confirmar('¿Quitar «' + t.titulo + '»?', 'Se quita de la lista para todos, con las notas y los comentarios.', 'Quitar')) { cambiar(l, { op: 'titulo.quitar', id }); volver('lista'); } },
  borraropi: async () => { const l = L(), id = P.id; if (await confirmar('¿Borrar tu opinión?', 'Se borran tu nota, tu comentario y lo que habías marcado de este título.', 'Borrar')) { cambiar(l, { op: 'opinion.quitar', titulo: id, persona: l.persona }); volver('lista'); } },
  noche: () => { N = null; ir('noche'); },
  ngente: v => { N.gente = N.gente.includes(v) ? N.gente.filter(x => x !== v) : [...N.gente, v]; N.salidas = []; sorteo(); pintar(); },
  nset: (k, v) => { N[k] = v; N.salidas = []; sorteo(); pintar(); },
  ncorta: () => { N.corta = !N.corta; N.salidas = []; sorteo(); pintar(); },
  otra: () => { const a = N.id; sorteo(); if (N.id === a) toast('No hay más con estos filtros.'); pintar(); },
  lavemos: () => { const l = L(), t = tit(l, N.id); if (t.tipo === 'serie') cambiar(l, { op: 'titulo.poner', id: t.id, estado: 'viendo' }); ir('titulo', { id: t.id }, true); toast('¡A disfrutar! Cuando acabéis, ponedle nota.'); },
  rkt: v => { P.t = v; history.replaceState(Object.assign({}, history.state, { p: P }), ''); pintar(); },
  lode: v => { QUIEN = v; FI.lista = {}; ir('lista', { tab: 'vista' }); },
  rkf: v => { P.f = v; pintar(); },
  comprk: () => { const ls = listasRk().map(l => l.codigo), b = { com: E.ranking ? E.ranking.comentarios : false, listas: E.ranking ? ls.filter(c => E.ranking.listas.includes(c)) : ls }; if (!b.listas.length) b.listas = ls; B = b; ir('compranking'); B = b; },
  rkl: c => { const n = B.listas.includes(c) ? B.listas.filter(x => x !== c) : [...B.listas, c]; if (!n.length) return toast('Deja al menos una lista.'); B.listas = n; pintar(); cambiaRk(); },
  crearrk: async () => { const b = B; P.ocup = true; pintar(); const ls = datosRk(b), r = await rpc('sc360_ranking_crear', { p_nombre: nombreRk(b), p_listas: ls, p_comentarios: b.com }); P.ocup = false; if (r.error) toast(mensaje(r.error === 'enlace' ? 'servidor' : r.error)); else { E.ranking = { codigo: r.codigo, clave: r.clave, comentarios: b.com, listas: b.listas }; guardar(); } if (P.v === 'compranking') { B = b; pintar(); } },
  envrk: () => enviar(T_RK.trim(), enlaceRk()), coprk: () => copiar(enlaceRk()),
  finrk: async () => { const b = B; if (!await confirmar('¿Dejar de compartir?', 'El enlace dejará de funcionar para todos los que lo tengan.', 'Dejar de compartir')) return; const r = await rpc('sc360_ranking_borrar', { p_clave: E.ranking.clave }); if (r.error && r.error !== 'enlace') return toast(mensaje(r.error)); E.ranking = null; guardar(); B = b; pintar(); toast('Ya no se comparte'); },
  quiero: i => { const t = AM.titulos[i], r = { tipo: t.tipo === 'serie' ? 'serie' : 'peli', tmdb: t.tmdb, titulo: t.titulo, anio: t.anio, cartel: t.cartel, recomienda: AM.nombre }; const l = L(); if (!l || l.ejemplo) { porAnadir = r; if (l) A.finejemplo(); else { B = {}; ir('inicio'); } return; } const ya = D(l).titulos.find(x => r.tmdb ? x.tipo === r.tipo && x.tmdb === r.tmdb : x.titulo === r.titulo); if (ya) return toast('Ya la tienes en «' + D(l).nombre + '».'); cambiar(l, alta(l, r, 'pendiente', AM.nombre)); toast('Guardada en «' + D(l).nombre + '»'); },
  envl: () => enviar(T_LISTA.trim(), enlaceLista(L())), copl: () => copiar(enlaceLista(L())),
  echar: async id => { const l = L(), p = D(l).personas.find(x => x.id === id); if (await confirmar('¿Quitar a ' + p.nombre + '?', 'Se borran sus notas y comentarios. Si conserva el enlace, podrá volver a entrar: cámbialo si no quieres que entre.', 'Quitar')) { cambiar(l, { op: 'persona.quitar', id }); pintar(); } },
  cambiaenl: async () => { const l = L(); if (!await confirmar('¿Cambiar el enlace?', 'El enlace actual dejará de funcionar para todos, también en tus otros dispositivos. Tendrás que mandarles el nuevo.', 'Cambiar')) return; const r = await rpc('sc360_cambiar_enlace', { p_codigo: l.codigo, p_clave: l.clave }); if (r.error) return toast(mensaje(r.error)); l.clave = r.clave; guardar(); pintar(); toast('Enlace cambiado. Ya puedes mandar el nuevo.'); },
  salir: async c => { const l = E.listas.find(x => x.codigo === c); if (await confirmar('¿Quitar «' + (D(l).nombre || l.nombre) + '» de este dispositivo?', 'La lista sigue para los demás. Para volver a entrar necesitarás su enlace.', 'Quitar')) fuera(l); },
  borrarl: async () => { const l = L(); if (!await confirmar('¿Borrar la lista para todos?', 'Se borran los títulos, las notas y los comentarios de todo el mundo. No se puede deshacer.', 'Borrar')) return; const r = await rpc('sc360_borrar', { p_codigo: l.codigo, p_clave: l.clave }); if (r.error) return toast(mensaje(r.error)); fuera(l); toast('Lista borrada'); },
  sis: v => { P.s = Number(v); pintar(); }, instalar: async () => { const i = instalador; instalador = null; if (i) { i.prompt(); await i.userChoice; pintar(); } },
  paso: v => { P.i = Number(v); pintar(true); },
  finrec: () => { const primera = !E.recorrido; E.recorrido = true; guardar(); if (primera && !instalada()) ir('instalar', null, true); else ir('lista', null, true); }
};
function fuera(l) { E.listas = E.listas.filter(x => x !== l); localStorage.removeItem('sc360:l:' + l.codigo); E.actual = E.listas[0] ? E.listas[0].codigo : null; guardar(); ir(E.listas.length ? 'lista' : 'inicio', null, true); }
function ponCaps(l, t, o, temp, arr) {
  const caps = Object.assign({}, (o && o.caps) || {}), a = arr.filter(n => n > 0).sort((x, y) => x - y); if (a.length) caps[temp] = cerrar(a); else delete caps[temp];
  const ops = [{ op: 'opinion.poner', titulo: t.id, persona: l.persona, caps }]; if (t.estado === 'pendiente' && a.length) ops.push({ op: 'titulo.poner', id: t.id, estado: 'viendo' });
  cambiar(l, ...ops);
  const s = salidas(ficha(l, t)), oo = opi(l, t.id, l.persona); P.temp = Number(temp); pintar();
  if (a.length && s.length && s.every(x => vistos(oo, x.n).length >= x.caps) && !oo.nota) toast('¡Al día! Ya puedes valorar la serie.');
}
const datosRk = b => listasRk().filter(l => !l.ejemplo && b.listas.includes(l.codigo)).map(l => ({ codigo: l.codigo, clave: l.clave, persona: l.persona }));
const nombreRk = b => { const l = listasRk().find(x => b.listas.includes(x.codigo)); return (l && yo(l).nombre) || E.nombre || 'Alguien'; };
let crk; function cambiaRk() { if (!E.ranking) return; const b = { com: B.com, listas: B.listas }; clearTimeout(crk); crk = setTimeout(async () => { const r = await rpc('sc360_ranking_cambiar', { p_clave: E.ranking.clave, p_nombre: nombreRk(b), p_listas: datosRk(b), p_comentarios: b.com }); if (r.error === 'enlace') { E.ranking = null; guardar(); pintar(); toast('Ese enlace ya no existía. Crea uno nuevo.'); } else if (r.error) toast('No se ha guardado el cambio. ' + mensaje(r.error)); else { Object.assign(E.ranking, { comentarios: b.com, listas: b.listas }); guardar(); toast('Enlace actualizado'); } }, 500); }
function alta(l, r, estado, rec) {
  const f = r.tmdb ? ((l.ejemplo ? EJ.ficha(r.tipo, r.tmdb) : fichaDe(r.tipo, r.tmdb)) || {}) : {}, o = { op: 'titulo.poner', id: nuevoId(), tipo: r.tipo, titulo: r.titulo, estado, anadio: l.persona };
  if (r.tmdb) o.tmdb = r.tmdb; if (r.anio) o.anio = r.anio; if (CARTEL.test(r.cartel || '')) o.cartel = r.cartel; if (l.ejemplo && r.arte) o.arte = r.arte; if (rec) o.recomienda = rec; if (f.duracion) o.duracion = f.duracion; const s = salidas(f); if (s.length) o.temporadas = s.length;
  return o;
}
async function buscar() {
  const l = L(), n = ++Q.n, f = FI.buscar; Q.err = ''; Q.res = Q.todos = null; Q.actor = '';
  if (Q.q.length < 2 && !cuantos(f)) { if (Q.q || P.v === 'buscar') Q.err = 'Escribe al menos 2 letras o usa el filtro.'; return pintarRes(); }
  const c = f.actor ? { accion: 'actor', q: f.actor } : Q.q.length > 1 ? { accion: 'buscar', q: Q.q, tipo: f.tipo || 'todo' } : Object.assign({ accion: 'novedades', que: 'todo' }, porFiltro(f));
  Q.carga = true; pintarRes(); const r = l.ejemplo ? EJ.buscar(Q.q, 'todo') : await pedir('/functions/v1/sc360-tmdb', Object.assign({ codigo: l.codigo, clave: l.clave }, c));
  if (n !== Q.n) return; Q.carga = false; if (r.error) Q.err = mensaje(r.error); else { Q.actor = r.actor || ''; Q.todos = r.resultados || []; Q.res = Q.todos.filter(x => pasa(x, f) && (!f.actor || llano(x.titulo).includes(llano(Q.q)))); } pintarRes();
}
const pintarRes = () => { if (P.v === 'buscar') pintar(); };

/* ---------- Formularios ---------- */
const F = {
  crear: async (d, b) => {
    const nom = d.nom.trim(), lis = (d.lis || 'Mi sofá').trim(); if (!nom || !lis) return; b.disabled = true;
    const r = await rpc('sc360_crear', { p_nombre: lis, p_persona: nom, p_color: 0 }); b.disabled = false; if (r.error) return toast(mensaje(r.error));
    E.nombre = nom; E.recorrido = true; E.listas = E.listas.filter(x => !x.ejemplo); const l = { codigo: r.codigo, clave: r.clave, persona: r.persona, nombre: lis, rev: 0, cola: [], base: { nombre: lis, personas: [{ id: r.persona, nombre: nom, color: 0 }], titulos: [], opiniones: [] } };
    E.listas.push(l); E.actual = l.codigo; guardarBase(l); guardar(); ir('lista', null, true); sinc(l); guardarPendiente();
  },
  pegar: d => { const s = d.enl.trim(); if (!leerEnlace(s.slice(Math.max(0, s.indexOf('#'))))) toast('Ese enlace no parece de SofaClub360. Cópialo entero.'); },
  sentar: d => { const nom = d.nom.trim(), l = INV || L(); if (!nom) return; E.nombre = nom; const id = nuevoId(); entrar(id, { op: 'persona.poner', id, nombre: nom.slice(0, 30), color: libre(D(l).personas) }); },
  buscar: d => { Q.q = d.q.trim(); document.activeElement.blur(); buscar(); },
  anadir: d => {
    const l = L(), r = P.r.tmdb ? P.r : Object.assign({}, P.r, { titulo: (d.tit || P.r.titulo || '').trim(), tipo: B.tipo || P.r.tipo || 'peli' }), e = B.estado || 'pendiente'; if (!r.titulo) return;
    const ya = r.tmdb && D(l).titulos.find(t => t.tipo === r.tipo && t.tmdb === r.tmdb); if (ya) { toast('Ya estaba en la lista.'); return ir('titulo', { id: ya.id }, true); }
    const o = alta(l, r, e, d.rec.trim()); cambiar(l, o); B = {}; completar(l, o);
    if (e === 'vista') { P = { v: 'opinar', id: o.id }; borradorOpinion(); const b = B; ir('opinar', { id: o.id }, true); B = b; pintar(true); } else { ir('lista', { tab: e }, true); toast('Apuntada en ' + ESTADOS.find(x => x[0] === e)[1]); }
  },
  manocap: d => { const l = L(), t = tit(l, P.id), c = Math.max(1, Math.min(2000, Number(d.mc) || 1)), n = Math.max(1, Math.min(200, Number(d.mt) || 1)), o = opi(l, P.id, l.persona), caps = {}; for (let i = 1; i < n; i++) if (vistos(o, i).length) caps[i] = o.caps[i]; B = {}; ponCaps(l, t, { caps }, n, Array.from({ length: c }, (_, i) => i + 1)); toast('Guardado'); },
  opinar: d => {
    const l = L(), t = tit(l, P.id); if (!t) return volver('lista'); const f = d.fecha || null, ops = [{ op: 'opinion.poner', titulo: t.id, persona: l.persona, visto: true, nota: B.nota || null, fecha: f, donde: B.donde || null, plataforma: B.donde === 'plataforma' ? (d.plataforma || '').trim() || null : null, comentario: d.comentario.trim() || null }];
    if (d.pasar) ops.push({ op: 'titulo.poner', id: t.id, estado: 'vista' }); cambiar(l, ...ops); B = {}; toast('Opinión guardada'); if (P.de) volver('lista'); else ir('titulo', { id: t.id }, true);
  },
  ajustes: d => { const l = L(), y = yo(l), ops = []; if (d.lis.trim() && d.lis.trim() !== D(l).nombre) ops.push({ op: 'lista.nombre', nombre: d.lis.trim() }); const c = B.color ?? y.color; if (d.nom.trim() && (d.nom.trim() !== y.nombre || c !== y.color)) ops.push({ op: 'persona.poner', id: y.id, nombre: d.nom.trim(), color: c }); if (ops.length) { l.nombre = d.lis.trim() || l.nombre; cambiar(l, ...ops); } B = {}; pintar(); toast('Guardado'); }
};
function completar(l, o, veces = 0) { // cuando llega la ficha, añade duración y temporadas
  if (!o.tmdb || l.ejemplo || (o.duracion && o.tipo === 'peli') || o.temporadas || veces > 8) return; const f = ficha(l, o); if (!f) { setTimeout(() => completar(l, o, veces + 1), 1500); return; }
  const t = tit(l, o.id); if (!t) return; const x = { op: 'titulo.poner', id: o.id }, s = salidas(f).length; if (f.duracion && !t.duracion) x.duracion = f.duracion; if (s && t.temporadas !== s) x.temporadas = s; if (Object.keys(x).length > 2) { cambiar(l, x); refrescar(); }
}

/* ---------- Eventos ---------- */
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-a]'); if (!b || b.disabled || !app.contains(b)) return; const f = Object.hasOwn(A, b.dataset.a) && A[b.dataset.a]; if (f) { e.preventDefault(); f(b.dataset.v, b.dataset.x); } });
document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a.s360-l'); if (!a || !app.contains(a)) return; e.preventDefault(); ruta(a.getAttribute('href').slice(1)); });
document.addEventListener('keydown', e => { const g = (e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('g[data-a]'); if (g) { e.preventDefault(); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
document.addEventListener('submit', e => { const f = e.target.dataset.f; if (!f || !Object.hasOwn(F, f)) return; e.preventDefault(); F[f](Object.fromEntries(new FormData(e.target)), e.submitter || e.target.querySelector('button:not([type=button])') || {}); });
document.addEventListener('input', e => { const i = e.target; if (i.id === 'filtro') { const n = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), q = n(i.value); app.querySelectorAll('li[data-t]').forEach(x => { x.hidden = !n(x.dataset.t).includes(q); }); } else if (i.name === 'q') Q.q = i.value.trim(); else if (i.name && i.form && app.contains(i)) B[i.name] = i.type === 'checkbox' ? i.checked : i.value; });
document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.c === 'av' && AVISOS.some(x => x[0] === e.target.value)) { const a = E.avisos; a[e.target.value] = e.target.checked; guardar(); if (AV.estado() === 'on') { if (AVISOS.some(x => a[x[0]])) avisosCambio(); else A.avoff(); } return; } if (e.target.dataset && e.target.dataset.c === 'com') { B.com = e.target.checked; pintar(); cambiaRk(); } });

/* ---------- Arranque ---------- */
cargar(); podarFichas(300); const ATAJO = new URLSearchParams(location.search).get('ir');
if (!leerEnlace()) { const s = history.state; if (!E.recorrido && !E.listas.length) P = { v: 'recorrido' }; else if (s && s.p && V[s.p.v]) { P = s.p; if (P.v === 'opinar') borradorOpinion(); if (P.v === 'invitado' || P.v === 'amigo') P = { v: 'lista' }; } history.replaceState({ p: P, d: (s && s.d) || 0 }, '', location.pathname); if (!(ATAJO && ruta(ATAJO))) pintar(); E.listas.forEach(sinc); }
avisosCambio();
if (navigator.storage && navigator.storage.persist && E.listas.length) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
