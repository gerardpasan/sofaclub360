// SofaClub360: intermediario con TMDB. Solo responde a quien trae código y clave de una lista (los comprueba la base de datos).
// Acciones: buscar, ficha, temporada, parecidas y novedades. Los listados llevan plataformas de España, edad, géneros y países (v1.4).
// «novedades» con que:'todo' explora por temática, país y edad; «actor» trae los títulos de una persona.
const URL_BD = Deno.env.get('SUPABASE_URL')!;
const CLAVE_BD = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const TOKEN = (Deno.env.get('TMDB_TOKEN') ?? '').trim();
const ORIGEN = 'https://sofaclub360.appsis360.com';
const CAB = {
  'Access-Control-Allow-Origin': ORIGEN,
  'Access-Control-Allow-Headers': 'content-type, apikey, authorization',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};
const resp = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: CAB });

async function bd(f: string, args: unknown) {
  const r = await fetch(`${URL_BD}/rest/v1/rpc/${f}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: CLAVE_BD, Authorization: `Bearer ${CLAVE_BD}` },
    body: JSON.stringify(args),
  });
  if (!r.ok) throw new Error('bd ' + r.status);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}
async function tmdb(ruta: string, q: Record<string, string> = {}) {
  const u = new URL('https://api.themoviedb.org/3/' + ruta);
  u.searchParams.set('language', 'es-ES');
  for (const k in q) u.searchParams.set(k, q[k]);
  const r = await fetch(u, { headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('tmdb ' + r.status);
  return await r.json();
}
const txt = (v: unknown, n: number) => typeof v === 'string' ? v.slice(0, n) : '';
const cartel = (v: unknown) => typeof v === 'string' && /^\/[A-Za-z0-9]{10,40}\.(jpg|png)$/.test(v) ? v : null;
const anio = (v: unknown) => typeof v === 'string' && /^\d{4}/.test(v) ? Number(v.slice(0, 4)) : null;
// Nota media del público de TMDB, sobre 10; solo con un mínimo de votos
// deno-lint-ignore no-explicit-any
const media = (x: any) => Number(x.vote_count) >= 50 && Number(x.vote_average) > 0 ? Math.round(Number(x.vote_average) * 10) / 10 : null;
// deno-lint-ignore no-explicit-any
const breve = (x: any, tipo: string) => ({ tipo, tmdb: x.id, titulo: txt(x.title ?? x.name, 120), anio: anio(x.release_date ?? x.first_air_date), cartel: cartel(x.poster_path), sinopsis: txt(x.overview, 300), media: media(x), g: (x.genre_ids ?? x.genres?.map((y: any) => y.id) ?? []).slice(0, 8) });
// deno-lint-ignore no-explicit-any
const lista = (j: any, tipo: string, n = 20) => (j?.results ?? []).filter((x: any) => !x.adult && x.poster_path).slice(0, n).map((x: any) => breve(x, tipo));
const ruta = (tipo: string) => tipo === 'peli' ? 'movie' : 'tv';

// Dónde se ve en España: suscripción, gratis o con anuncios; y si no, si se puede alquilar o comprar
// deno-lint-ignore no-explicit-any
function enEspana(es: any) {
  const n = [...(es?.flatrate ?? []), ...(es?.free ?? []), ...(es?.ads ?? [])].map((p) => txt(p.provider_name, 40).trim()).filter(Boolean);
  return { plataformas: [...new Set(n)].slice(0, 12), alquiler: !!(es?.rent?.length || es?.buy?.length) };
}
// Edad recomendada: la calificación de España; si no la hay, la de Alemania, que también va por años
// deno-lint-ignore no-explicit-any
function edad(x: any) {
  const n = (v: unknown) => { const s = txt(v, 12).trim(); const m = s.match(/^\d{1,2}/); return m ? Number(m[0]) : /^(a|ai|apta|tp|all|al|er|t)(\b|\/)/i.test(s) ? 0 : /^x$/i.test(s) ? 18 : null; };
  for (const p of ['ES', 'DE']) {
    // deno-lint-ignore no-explicit-any
    const r = (x.release_dates?.results ?? x.content_ratings?.results ?? []).filter((y: any) => y.iso_3166_1 === p);
    // deno-lint-ignore no-explicit-any
    const v = r.flatMap((y: any) => y.release_dates ? y.release_dates.map((z: any) => n(z.certification)) : [n(y.rating)]).filter((y: any) => y !== null && y <= 21);
    if (v.length) return { edad: Math.min(18, Math.max(...v)), edadDe: p };
  }
  return { edad: null };
}
const EXTRA = (tipo: string) => tipo === 'peli' ? 'watch/providers,release_dates' : 'watch/providers,content_ratings';
// deno-lint-ignore no-explicit-any
const paises = (x: any) => (x.origin_country?.length ? x.origin_country : (x.production_countries ?? []).map((y: any) => y.iso_3166_1)).filter((y: unknown) => /^[A-Z]{2}$/.test(String(y))).slice(0, 5);
// Completa los títulos de un listado, de veinte en veinte. Si alguna consulta falla, ese título va sin datos y no se guarda
// deno-lint-ignore no-explicit-any
async function completar(l: any[]) {
  let parcial = false; const r: unknown[] = [];
  for (let i = 0; i < l.length; i += 20) {
    r.push(...await Promise.all(l.slice(i, i + 20).map(async (x) => {
      try {
        const d = await tmdb(`${ruta(x.tipo)}/${x.tmdb}`, { append_to_response: EXTRA(x.tipo) }); if (!d) return x;
        return { ...x, ...enEspana(d['watch/providers']?.results?.ES), ...edad(d), paises: paises(d) };
      } catch { parcial = true; return x; }
    })));
  }
  // deno-lint-ignore no-explicit-any
  return { resultados: r as any[], parcial };
}

// deno-lint-ignore no-explicit-any
async function buscar(q: string, tipo: string): Promise<any> {
  const j = await tmdb(tipo === 'todo' ? 'search/multi' : 'search/' + ruta(tipo), { query: q, include_adult: 'false' });
  // deno-lint-ignore no-explicit-any
  const res = (j?.results ?? []).map((x: any) => {
    const t = tipo !== 'todo' ? tipo : x.media_type === 'movie' ? 'peli' : x.media_type === 'tv' ? 'serie' : '';
    return t && !x.adult ? breve(x, t) : null;
  }).filter(Boolean).slice(0, 20);
  return await completar(res);
}
async function ficha(id: number, tipo: string) {
  const x = await tmdb(ruta(tipo) + '/' + id, { append_to_response: EXTRA(tipo) + ',credits' });
  if (!x || x.adult) return { error: 'no_existe' };
  const es = x['watch/providers']?.results?.ES ?? {};
  return {
    ...breve(x, tipo), sinopsis: txt(x.overview, 1200),
    duracion: tipo === 'peli' ? x.runtime || null : x.episode_run_time?.[0] || null,
    // deno-lint-ignore no-explicit-any
    generos: (x.genres ?? []).slice(0, 5).map((g: any) => txt(g.name, 40)),
    // deno-lint-ignore no-explicit-any
    temporadas: tipo === 'serie' ? (x.seasons ?? []).filter((s: any) => s.season_number > 0).slice(0, 100).map((s: any) => ({ n: s.season_number, caps: s.episode_count, fecha: txt(s.air_date, 10) || null })) : undefined,
    ...enEspana(es), ...edad(x), paises: paises(x),
    // deno-lint-ignore no-explicit-any
    reparto: (x.credits?.cast ?? []).slice(0, 15).map((c: any) => txt(c.name, 60)),
  };
}
async function temporada(id: number, n: number) {
  const x = await tmdb(`tv/${id}/season/${n}`);
  if (!x) return { error: 'no_existe' };
  // deno-lint-ignore no-explicit-any
  return { n, caps: (x.episodes ?? []).slice(0, 400).map((e: any) => ({ n: e.episode_number, titulo: txt(e.name, 100), fecha: txt(e.air_date, 10) || null })) };
}
async function parecidas(id: number, tipo: string) {
  return await completar(lista(await tmdb(`${ruta(tipo)}/${id}/recommendations`), tipo));
}
const dia = (menos: number) => new Date(Date.now() - menos * 864e5).toISOString().slice(0, 10);
// Temáticas: números de género de TMDB para películas y para series (no son los mismos)
const GEN: Record<string, [string, string]> = {
  accion: ['28|12', '10759'], animacion: ['16', '16'], comedia: ['35', '35'], crimen: ['80', '80'], documental: ['99', '99'], drama: ['18', '18'], familia: ['10751', '10751|10762'],
  fantasia: ['14|878', '10765'], historia: ['36|10752', '10768'], musica: ['10402', ''], romance: ['10749', ''], suspense: ['53|9648', '9648'], terror: ['27', ''], oeste: ['37', '37'],
};
type Filtro = { tipo: string; gen: string; pais: string; edad: number | null };
async function novedades(que: string, f: Filtro) {
  const con = f.gen || f.pais || f.edad !== null || f.tipo !== 'todo';
  // deno-lint-ignore no-explicit-any
  const vale = (x: any) => (!f.pais || x.paises?.includes(f.pais)) && (f.edad === null || (typeof x.edad === 'number' && x.edad <= f.edad));
  if (que === 'cines') {
    const g = GEN[f.gen]?.[0].split('|').map(Number);
    if (f.tipo === 'serie') return { resultados: [] };
    const r = await completar(lista(await tmdb('movie/now_playing', { region: 'ES' }), 'peli').filter((x: { g: number[] }) => !g || x.g.some((y) => g.includes(y))));
    return { ...r, resultados: r.resultados.filter(vale) };
  }
  const valor = que === 'valoradas', todo = que === 'todo', n = f.edad !== null ? 30 : f.tipo === 'todo' ? 12 : 20;
  const uno = async (tipo: string) => {
    const peli = tipo === 'peli', g = f.gen ? GEN[f.gen][peli ? 0 : 1] : '', campo = peli ? 'primary_release_date' : 'first_air_date';
    if ((f.tipo !== 'todo' && f.tipo !== tipo) || (f.gen && !g)) return [];
    const q: Record<string, string> = { include_adult: 'false', sort_by: valor ? 'vote_average.desc' : 'popularity.desc', [campo + '.lte']: dia(0),
      'vote_count.gte': String(todo ? 30 : valor ? (con ? 60 : peli ? 500 : 150) : con ? 3 : peli ? 20 : 10) };
    if (!todo) { q.watch_region = 'ES'; q.with_watch_monetization_types = 'flatrate'; q[campo + '.gte'] = dia(valor ? 730 : con ? 540 : peli ? 270 : 180); }
    if (g) q.with_genres = g;
    if (f.pais) q.with_origin_country = f.pais;
    const j = await Promise.all((n > 20 ? ['1', '2'] : ['1']).map((page) => tmdb(peli ? 'discover/movie' : 'discover/tv', { ...q, page })));
    const ya = new Set();
    // deno-lint-ignore no-explicit-any
    return lista({ results: j.flatMap((x) => x?.results ?? []).filter((x: any) => !ya.has(x.id) && ya.add(x.id)) }, tipo, n);
  };
  const [a, b] = await Promise.all([uno('peli'), uno('serie')]), r = [];
  for (let i = 0; i < n; i++) { if (a[i]) r.push(a[i]); if (b[i]) r.push(b[i]); }
  const d = await completar(r);
  return { ...d, resultados: d.resultados.filter(vale).slice(0, 40) };
}
async function actor(q: string) {
  const j = await tmdb('search/person', { query: q, include_adult: 'false' });
  // deno-lint-ignore no-explicit-any
  const l = (j?.results ?? []).filter((x: any) => !x.adult), p = l.slice(0, 5).find((x: any) => x.known_for_department === 'Acting') ?? l[0];
  if (!p) return { actor: null, resultados: [] };
  const c = await tmdb(`person/${p.id}/combined_credits`), ya = new Set();
  // deno-lint-ignore no-explicit-any
  const t = (c?.cast ?? []).filter((x: any) => { const k = x.media_type + x.id; if (ya.has(k) || x.adult || !x.poster_path || (x.genre_ids ?? []).some((g: number) => [10763, 10764, 10767].includes(g))) return false; ya.add(k); return true; })
    // deno-lint-ignore no-explicit-any
    .sort((a: any, b: any) => (b.vote_count ?? 0) - (a.vote_count ?? 0)).slice(0, 40).map((x: any) => breve(x, x.media_type === 'movie' ? 'peli' : 'serie'));
  return { actor: txt(p.name, 80), ...await completar(t) };
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CAB });
  if (req.method !== 'POST') return resp({ error: 'metodo' }, 405);
  const cuerpo = await req.text();
  if (cuerpo.length > 2000) return resp({ error: 'no_valido' }, 400);
  // deno-lint-ignore no-explicit-any
  let b: any;
  try { b = JSON.parse(cuerpo); } catch { return resp({ error: 'no_valido' }, 400); }
  if (!b || typeof b.codigo !== 'string' || typeof b.clave !== 'string') return resp({ error: 'enlace' }, 403);

  let k = '', hacer: () => Promise<Record<string, unknown>>;
  const id = Number.isInteger(b.id) && b.id > 0 && b.id < 1e9 ? b.id as number : 0;
  const tipoOk = ['serie', 'peli'].includes(b.tipo);
  if (b.accion === 'buscar') {
    const q = typeof b.q === 'string' ? b.q.normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 80) : '';
    const tipo = tipoOk ? b.tipo : 'todo';
    if (q.length < 2) return resp({ error: 'no_valido' }, 400);
    k = `b4:${tipo}:${q}`; hacer = () => buscar(q, tipo);
  } else if (b.accion === 'ficha' && id && tipoOk) {
    k = `f4:${b.tipo}:${id}`; hacer = () => ficha(id, b.tipo);
  } else if (b.accion === 'temporada' && id && Number.isInteger(b.n) && b.n > 0 && b.n < 1000) {
    k = `t:${id}:${b.n}`; hacer = () => temporada(id, b.n);
  } else if (b.accion === 'parecidas' && id && tipoOk) {
    k = `p3:${b.tipo}:${id}`; hacer = () => parecidas(id, b.tipo);
  } else if (b.accion === 'actor') {
    const q = typeof b.q === 'string' ? b.q.normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 80) : '';
    if (q.length < 3) return resp({ error: 'no_valido' }, 400);
    k = `a1:${q}`; hacer = () => actor(q);
  } else if (b.accion === 'novedades' && ['cines', 'plataformas', 'valoradas', 'todo'].includes(b.que)) {
    const f: Filtro = { tipo: tipoOk ? b.tipo : 'todo', gen: typeof b.gen === 'string' && Object.hasOwn(GEN, b.gen) ? b.gen : '', pais: typeof b.pais === 'string' && /^[A-Z]{2}$/.test(b.pais) ? b.pais : '', edad: [0, 7, 12, 16].includes(b.edad) ? b.edad : null };
    k = `n3:${b.que}:${f.tipo}:${f.gen}:${f.pais}:${f.edad ?? ''}:${dia(0)}`; hacer = () => novedades(b.que, f);
  } else return resp({ error: 'no_valido' }, 400);

  try {
    const p = await bd('sc360_tmdb_pedir', { p_codigo: b.codigo, p_clave: b.clave, p_k: k });
    if (p?.error) return resp({ error: p.error }, p.error === 'enlace' ? 403 : 429);
    if (p?.dato) return resp(p.dato);
    if (!TOKEN) { console.error('falta TMDB_TOKEN'); return resp({ error: 'tmdb' }, 503); }
    const { parcial, ...d } = await hacer() as Record<string, unknown>;
    if (!d.error && !parcial) await bd('sc360_tmdb_guardar', { p_k: k, p_dato: d }).catch(() => {});
    return resp(d, d.error ? 404 : 200);
  } catch (e) {
    console.error(e instanceof Error ? e.message : 'error');
    return resp({ error: 'tmdb' }, 502);
  }
});
