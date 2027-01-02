/* Ejemplo para probar SofaClub360: títulos y personas inventados. Nunca sale del dispositivo. */
window.EJEMPLO360 = (function () {
  'use strict';
  var arte = {
    olmeda: '<rect width="62" height="92" fill="#17406e"/><circle cx="44" cy="22" r="9" fill="#ffcc00"/><path d="M24 74V34h12v40z" fill="#fff"/><path d="M24 46h12v9H24z" fill="#d14d80"/><path d="M22 34l8-9 8 9z" fill="#d14d80"/><path d="M0 72q15-9 31 0t31 0v20H0z" fill="#7fd1c4"/>',
    relojes: '<rect width="62" height="92" fill="#ffa48a"/><circle cx="31" cy="36" r="19" fill="#fff"/><path d="M31 24v12l8 6" stroke="#002b66" stroke-width="3.500" fill="none" stroke-linecap="round"/><path d="M8 92V68h46v24z" fill="#8f1d46"/><path d="M26 92V76h10v16z" fill="#ffcc00"/>',
    limones: '<rect width="62" height="92" fill="#1f6f63"/><circle cx="20" cy="34" r="11" fill="#ffcc00"/><circle cx="42" cy="46" r="11" fill="#ffe27a"/><circle cx="24" cy="62" r="11" fill="#ffcc00"/>',
    verano: '<rect width="62" height="92" fill="#4b3a78"/><path d="M0 92L31 40l31 52z" fill="#b9c8ff"/><path d="M28 92l3-44 3 44z" fill="#fff"/><circle cx="31" cy="24" r="8" fill="#ffa48a"/>',
    bruma: '<rect width="62" height="92" fill="#20304f"/><circle cx="31" cy="26" r="11" fill="#ffe27a"/><rect x="10" y="48" width="18" height="44" fill="#0d1a33"/><rect x="32" y="38" width="20" height="54" fill="#0d1a33"/><path d="M15 54h5v6h-5zM38 46h5v6h-5zM38 60h5v6h-5z" fill="#ffcc00"/><path d="M0 76q15-7 31 0t31 0v16H0z" fill="#9fb0d6"/>',
    menta: '<rect width="62" height="92" fill="#7fd1c4"/><path d="M31 76V34" stroke="#1f6f63" stroke-width="4"/><path d="M31 52q-20-2-20-20 20 0 20 20zM31 44q18-2 18-20-18 0-18 20z" fill="#1f6f63"/><path d="M19 70h24l-4 18H23z" fill="#8f1d46"/>',
    croqueta: '<rect width="62" height="92" fill="#32215e"/><ellipse cx="31" cy="46" rx="15" ry="21" fill="#d98a3d" transform="rotate(24 31 46)"/><ellipse cx="31" cy="46" rx="28" ry="7" fill="none" stroke="#ffcc00" stroke-width="3.500" transform="rotate(-18 31 46)"/><circle cx="12" cy="16" r="2" fill="#fff"/><circle cx="50" cy="76" r="2" fill="#fff"/><circle cx="48" cy="14" r="3" fill="#ffa48a"/>',
    tren: '<rect width="62" height="92" fill="#ffcc00"/><rect x="13" y="28" width="36" height="42" rx="9" fill="#8f1d46"/><rect x="18" y="35" width="26" height="14" rx="3" fill="#fff"/><circle cx="21" cy="60" r="3.500" fill="#ffcc00"/><circle cx="41" cy="60" r="3.500" fill="#ffcc00"/><path d="M18 74l-6 12M44 74l6 12" stroke="#002b66" stroke-width="4"/>',
    baile: '<rect width="62" height="92" fill="#d14d80"/><circle cx="31" cy="30" r="15" fill="#fff"/><path d="M16 30h30M31 15v30M20 20q11 9 22 0M20 40q11-9 22 0" stroke="#8f1d46" stroke-width="2" fill="none"/><path d="M31 0v15" stroke="#002b66" stroke-width="2"/><path d="M0 92l20-26h22l20 26z" fill="#ffa48a"/>',
    marte: '<rect width="62" height="92" fill="#ffa48a"/><path d="M0 92V58q31-16 62 0v34z" fill="#8f1d46"/><path d="M12 62V44h12v18zM34 60V34h14v26z" fill="#fff"/><path d="M38 40h6v6h-6zM15 49h6v5h-6z" fill="#002b66"/><circle cx="16" cy="18" r="7" fill="#ffe27a"/>',
    ola: '<rect width="62" height="92" fill="#ffe27a"/><circle cx="42" cy="24" r="10" fill="#ff8a6b"/><path d="M0 58q16-22 31-4t31-6v44H0z" fill="#1f6fa8"/><path d="M0 72q16-14 31 0t31 0v20H0z" fill="#7fd1c4"/>',
    robot: '<rect width="62" height="92" fill="#b9c8ff"/><rect x="15" y="30" width="32" height="26" rx="7" fill="#002b66"/><circle cx="25" cy="42" r="4" fill="#ffcc00"/><circle cx="37" cy="42" r="4" fill="#ffcc00"/><path d="M31 30V18" stroke="#002b66" stroke-width="3"/><circle cx="31" cy="16" r="4" fill="#d14d80"/><rect x="19" y="60" width="24" height="32" rx="5" fill="#8f1d46"/>',
    queso: '<rect width="62" height="92" fill="#8f1d46"/><path d="M8 62l40-26 8 26z" fill="#ffcc00"/><path d="M8 62h48v14H8z" fill="#ffe27a"/><circle cx="22" cy="69" r="3" fill="#d98a3d"/><circle cx="40" cy="68" r="4" fill="#d98a3d"/><circle cx="42" cy="53" r="3" fill="#d98a3d"/>',
    nieve: '<rect width="62" height="92" fill="#1b4f72"/><path d="M0 92V66l16-20 14 18 12-12 20 22v18z" fill="#fff"/><path d="M31 12v18M23 16l16 10M39 16L23 26" stroke="#b9c8ff" stroke-width="2.500" stroke-linecap="round"/>',
    globo: '<rect width="62" height="92" fill="#7fd1c4"/><path d="M31 14a18 20 0 0 1 18 20c0 12-12 18-14 26h-8c-2-8-14-14-14-26a18 20 0 0 1 18-20z" fill="#d14d80"/><path d="M31 14c-8 8-8 32-2 46h4c6-14 6-38-2-46z" fill="#ffcc00"/><rect x="25" y="66" width="12" height="9" rx="2" fill="#8f1d46"/>'
  };
  // Catálogo inventado: tmdb aquí es solo un número interno del ejemplo
  var cat = [
    { g: [18, 14], paises: ['ES'], edad: 7, reparto: ['Lola Vera'], tmdb: 1, tipo: 'peli', titulo: 'El faro de Olmeda', anio: 2024, arte: 'olmeda', duracion: 102, sinopsis: 'Dos hermanas heredan un faro que se enciende solo cada martes.', plataformas: ['Nube TV'] },
    { g: [9648, 18], paises: ['FR'], edad: 12, reparto: ['Marc Ribó'], tmdb: 2, tipo: 'serie', titulo: 'La casa de los relojes', anio: 2023, arte: 'relojes', duracion: 48, sinopsis: 'En una casa donde cada reloj da una hora distinta, alguien ha parado el tiempo a propósito.', plataformas: ['Canal Patio'], t: [8, 8] },
    { g: [35, 10751], paises: ['ES'], edad: 0, reparto: ['Lola Vera'], tmdb: 3, tipo: 'peli', titulo: 'Tres limones', anio: 2022, arte: 'limones', duracion: 88, sinopsis: 'Una abuela, su nieta y la última limonada del verano.', plataformas: ['Nube TV'] },
    { g: [35], paises: ['MX'], edad: 12, reparto: ['Inés Prat'], tmdb: 4, tipo: 'serie', titulo: 'Verano en el kilómetro 9', anio: 2025, arte: 'verano', duracion: 42, sinopsis: 'Un autobús averiado obliga a veinte desconocidos a pasar juntos el mes de agosto.', plataformas: ['Nube TV'], t: [10] },
    { g: [9648], paises: ['GB'], edad: 16, reparto: ['Marc Ribó'], tmdb: 5, tipo: 'serie', titulo: 'Turno de noche en Bruma', anio: 2024, arte: 'bruma', duracion: 50, sinopsis: 'Una gasolinera abre toda la noche en un pueblo donde nunca levanta la niebla.', plataformas: ['Canal Patio'], t: [6, 6], nombres: ['La última luz', 'Café para dos', 'El camión azul', 'Nadie contesta', 'Kilómetro cero', 'Amanece'] },
    { g: [35], paises: ['IT'], edad: 7, reparto: ['Inés Prat'], tmdb: 6, tipo: 'serie', titulo: 'Jardín de menta', anio: 2021, arte: 'menta', duracion: 30, sinopsis: 'Un huerto de azotea acaba siendo el centro de todo el edificio.', plataformas: ['Nube TV'], t: [6, 6, 6], nueva: 3 },
    { g: [35, 878], paises: ['ES'], edad: 0, reparto: ['Lola Vera'], tmdb: 7, tipo: 'peli', titulo: 'Planeta Croqueta', anio: 2023, arte: 'croqueta', duracion: 96, sinopsis: 'Una cocinera gana un viaje espacial y se lleva la receta de su abuela.', plataformas: ['Canal Patio'] },
    { g: [53, 18], paises: ['PT'], edad: 12, reparto: ['Marc Ribó'], tmdb: 8, tipo: 'peli', titulo: 'El último tren a Lerma', anio: 2020, arte: 'tren', duracion: 125, sinopsis: 'Ocho pasajeros, un revisor y una parada que no sale en el mapa.', plataformas: ['Nube TV'] },
    { g: [18], paises: ['AR'], edad: 7, reparto: ['Inés Prat'], tmdb: 9, tipo: 'serie', titulo: 'Las reinas del domingo', anio: 2022, arte: 'baile', duracion: 45, sinopsis: 'Cuatro amigas reabren la sala de baile donde se conocieron.', plataformas: ['Canal Patio'], t: [8] },
    { g: [10765, 35], paises: ['US'], edad: 7, reparto: ['Lola Vera'], tmdb: 10, tipo: 'serie', titulo: 'Barrio Marte', anio: 2025, arte: 'marte', duracion: 35, sinopsis: 'La primera comunidad de vecinos del planeta rojo también tiene derramas.', plataformas: ['Nube TV'], t: [8] },
    { g: [18], paises: ['ES'], edad: 7, reparto: ['Inés Prat'], tmdb: 11, tipo: 'peli', titulo: 'La última ola de Cadaval', anio: 2026, arte: 'ola', duracion: 104, media: 7.9, sinopsis: 'Un socorrista a punto de jubilarse espera la ola que lleva cuarenta años anunciando.', plataformas: ['Nube TV'] },
    { g: [35, 10765], paises: ['JP'], edad: 0, reparto: ['Marc Ribó'], tmdb: 12, tipo: 'serie', titulo: 'Mi compañero es un robot', anio: 2026, arte: 'robot', duracion: 28, media: 8.1, sinopsis: 'Comparten piso, nevera y una duda: quién de los dos baja la basura.', plataformas: ['Canal Patio'], t: [8] },
    { g: [35, 9648], paises: ['FR'], edad: 0, reparto: ['Lola Vera'], tmdb: 13, tipo: 'peli', titulo: 'El queso del alcalde', anio: 2025, arte: 'queso', duracion: 93, media: 7.4, sinopsis: 'Desaparece el queso de la feria y todo el pueblo tiene coartada, menos uno.', plataformas: ['Canal Patio'] },
    { g: [9648, 18], paises: ['NO'], edad: 16, reparto: ['Inés Prat'], tmdb: 14, tipo: 'serie', titulo: 'Refugio a 2.000 metros', anio: 2026, arte: 'nieve', duracion: 50, media: 8.4, sinopsis: 'Una nevada deja incomunicado un refugio con once personas y un secreto.', plataformas: ['Nube TV'], t: [6] },
    { g: [35, 10749], paises: ['IT'], edad: 7, reparto: ['Marc Ribó'], tmdb: 15, tipo: 'peli', titulo: 'Globo para dos', anio: 2026, arte: 'globo', duracion: 97, media: 7.2, sinopsis: 'Dos exnovios ganan el mismo viaje en globo. Nadie les avisó.', plataformas: ['Nube TV'] }
  ];
  var extra = function (c) { return c.tmdb > 10; };
  function dia(menos) { return new Date(Date.now() - menos * 864e5).toISOString().slice(0, 10); }
  function ficha(tipo, id) {
    var c = cat.filter(function (x) { return x.tipo === tipo && x.tmdb === id; })[0];
    if (!c) return null;
    return { tipo: c.tipo, tmdb: c.tmdb, titulo: c.titulo, anio: c.anio, arte: c.arte, sinopsis: c.sinopsis, duracion: c.duracion, plataformas: c.plataformas, media: c.media, generos: [], g: c.g, paises: c.paises, edad: c.edad, reparto: c.reparto,
      temporadas: c.t && c.t.map(function (n, i) { return { n: i + 1, caps: n, fecha: c.nueva === i + 1 ? dia(5) : '2024-01-10' }; }) };
  }
  function temporada(id, n) {
    var c = cat.filter(function (x) { return x.tmdb === id; })[0], caps = [];
    if (!c || !c.t || !c.t[n - 1]) return null;
    for (var i = 1; i <= c.t[n - 1]; i++) caps.push({ n: i, titulo: c.nombres && n === 2 ? c.nombres[i - 1] : 'Capítulo ' + i, fecha: '2024-01-10' });
    return { n: n, caps: caps };
  }
  function lista() {
    var est = ['pendiente', 'pendiente', 'pendiente', 'pendiente', 'viendo', 'viendo', 'vista', 'vista', 'vista', 'vista'];
    var rec = { 1: 'Nora', 2: 'una compañera de Leo', 7: 'Pau' };
    var tits = cat.slice(0, 10).map(function (c, i) {
      return { id: 'ejtit' + (100 + c.tmdb), tipo: c.tipo, tmdb: c.tmdb, titulo: c.titulo, anio: c.anio, arte: c.arte, duracion: c.duracion, temporadas: c.t && c.t.length, estado: est[i], recomienda: rec[c.tmdb], anadio: ['ejana1', 'ejleo1', 'ejnora', 'ejpau1'][i % 4], creado: new Date(Date.now() - i * 36e5).toISOString() };
    });
    function o(t, p, nota, com, hace, donde, caps) { return { titulo: 'ejtit' + (100 + t), persona: p, visto: !caps, nota: nota, comentario: com, fecha: hace ? dia(hace) : undefined, donde: donde, caps: caps || {}, cambiado: new Date(Date.now() - (hace || 1) * 864e5).toISOString() }; }
    return { nombre: 'En casa', personas: [{ id: 'ejana1', nombre: 'Ana', color: 0 }, { id: 'ejleo1', nombre: 'Leo', color: 1 }, { id: 'ejnora', nombre: 'Nora', color: 2 }, { id: 'ejpau1', nombre: 'Pau', color: 3 }], titulos: tits,
      opiniones: [
        o(3, 'ejana1', 5, 'Salí del cine con ganas de llamar a mi abuela.', 40, 'cine'),
        o(5, 'ejana1', undefined, undefined, 0, undefined, { 1: [1, 2, 3, 4, 5, 6], 2: [1, 2, 3, 4] }), o(5, 'ejleo1', undefined, undefined, 0, undefined, { 1: [1, 2, 3, 4, 5, 6], 2: [1, 2, 3, 4] }), o(5, 'ejnora', undefined, undefined, 0, undefined, { 1: [1, 2, 3, 4, 5, 6], 2: [1, 2] }),
        o(6, 'ejana1', undefined, undefined, 0, undefined, { 1: [1, 2, 3, 4, 5, 6], 2: [1, 2, 3, 4, 5, 6] }), o(6, 'ejpau1', undefined, undefined, 0, undefined, { 1: [1, 2, 3, 4, 5, 6], 2: [1, 2, 3, 4, 5, 6] }),
        o(7, 'ejana1', 4, 'Me reí más de lo que esperaba.', 20, 'cine'), o(7, 'ejleo1', 5, 'Quiero la croqueta gigante ya.', 20, 'cine'), o(7, 'ejnora', 3, 'Simpática, le sobra media hora.', 12, 'tele'), o(7, 'ejpau1', 4, 'La volvería a ver con mis primos.', 12, 'tele'),
        o(8, 'ejana1', 4, 'El final en la estación, redondo.', 10, 'plataforma'), o(8, 'ejleo1', 3, undefined, 10, 'plataforma'),
        o(9, 'ejnora', 5, 'Me aprendí todas las coreografías.', 30, 'plataforma'),
        o(10, 'ejana1', 3, undefined, 60, 'plataforma')
      ] };
  }
  function buscar(q, tipo) {
    var n = function (s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
    return { resultados: cat.filter(function (c) { return (tipo === 'todo' || c.tipo === tipo) && n(c.titulo).indexOf(n(q)) >= 0; }) };
  }
  var PAR = { 'peli:3': [13, 11, 15], 'peli:7': [15, 13], 'peli:8': [11], 'serie:5': [14, 12], 'serie:6': [12, 14] };
  function parecidas(tipo, id) { return { resultados: (PAR[tipo + ':' + id] || []).map(function (n) { return cat[n - 1]; }) }; }
  function novedades(que) { var l = cat.filter(extra); return { resultados: que === 'cines' ? l.filter(function (c) { return c.tipo === 'peli'; }) : que === 'valoradas' ? l.slice().sort(function (a, b) { return b.media - a.media; }) : l }; }
  var premios = { galas: [{ nombre: 'Cojines de Oro', fecha: 'premio inventado', t: [Object.assign({ premio: 'Mejor serie' }, cat[13]), Object.assign({ premio: 'Mejor película' }, cat[10]), Object.assign({ premio: 'Mejor robot protagonista' }, cat[11])] }] };
  return { arte: arte, ficha: ficha, temporada: temporada, lista: lista, buscar: buscar, parecidas: parecidas, novedades: novedades, premios: premios };
})();
