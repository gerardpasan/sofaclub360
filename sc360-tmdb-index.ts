// SofaClub360: intermediario con TMDB. Solo responde a quien trae código y clave de una lista (los comprueba la base de datos).
// Acciones: buscar, ficha, temporada, parecidas y novedades. Los listados llevan las plataformas de España (v1.3).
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
const breve = (x: any, tipo: string) => ({ tipo, tmdb: x.id, titulo: txt(x.title ?? x.name, 120), anio: anio(x.release_date ?? x.first_air_date), cartel: cartel(x.poster_path), sinopsis: txt(x.overview, 300), media: media(x) });
// deno-lint-ignore no-explicit-any
const lista = (j: any, tipo: string, n = 20) => (j?.results ?? []).filter((x: any) => !x.adult && x.poster_path).slice(0, n).map((x: any) => breve(x, tipo));
const ruta = (tipo: string) => tipo === 'peli' ? 'movie' : 'tv';

// Dónde se ve en España: suscripción, gratis o con anuncios; y si no, si se puede alquilar o comprar
// deno-lint-ignore no-explicit-any
function enEspana(es: any) {
  const n = [...(es?.flatrate ?? []), ...(es?.free ?? []), ...(es?.ads ?? [])].map((p) => txt(p.provider_name, 40).trim()).filter(Boolean);
  return { plataformas: [...new Set(n)].slice(0, 12), alquiler: !!(es?.rent?.length || es?.buy?.length) };
}
// Añade las plataformas a los primeros títulos de un listado. Si alguna consulta falla, ese título va sin ellas y no se guarda
// deno-lint-ignore no-explicit-any
async function conSitios(l: any[], max = 20) {
  let parcial = false;
  const r = await Promise.all(l.map(async (x, i) => {
    if (i >= max) return x;
    try { return { ...x, ...enEspana((await tmdb(`${ruta(x.tipo)}/${x.tmdb}/watch/providers`))?.results?.ES) }; } catch { parcial = true; return x; }
  }));
  return { resultados: r, parcial };
}

// deno-lint-ignore no-explicit-any
async function buscar(q: string, tipo: string): Promise<any> {
  const j = await tmdb(tipo === 'todo' ? 'search/multi' : 'search/' + ruta(tipo), { query: q, include_adult: 'false' });
  // deno-lint-ignore no-explicit-any
  const res = (j?.results ?? []).map((x: any) => {
    const t = tipo !== 'todo' ? tipo : x.media_type === 'movie' ? 'peli' : x.media_type === 'tv' ? 'serie' : '';
    return t && !x.adult ? breve(x, t) : null;
  }).filter(Boolean).slice(0, 20);
  return await conSitios(res, 10);
}
async function ficha(id: number, tipo: string) {
  const x = await tmdb(ruta(tipo) + '/' + id, { append_to_response: 'watch/providers' });
  if (!x || x.adult) return { error: 'no_existe' };
  const es = x['watch/providers']?.results?.ES ?? {};
  return {
    ...breve(x, tipo), sinopsis: txt(x.overview, 1200),
    duracion: tipo === 'peli' ? x.runtime || null : x.episode_run_time?.[0] || null,
    // deno-lint-ignore no-explicit-any
    generos: (x.genres ?? []).slice(0, 5).map((g: any) => txt(g.name, 40)),
    // deno-lint-ignore no-explicit-any
    temporadas: tipo === 'serie' ? (x.seasons ?? []).filter((s: any) => s.season_number > 0).slice(0, 100).map((s: any) => ({ n: s.season_number, caps: s.episode_count, fecha: txt(s.air_date, 10) || null })) : undefined,
    ...enEspana(es),
  };
}
async function temporada(id: number, n: number) {
  const x = await tmdb(`tv/${id}/season/${n}`);
  if (!x) return { error: 'no_existe' };
  // deno-lint-ignore no-explicit-any
  return { n, caps: (x.episodes ?? []).slice(0, 400).map((e: any) => ({ n: e.episode_number, titulo: txt(e.name, 100), fecha: txt(e.air_date, 10) || null })) };
}
async function parecidas(id: number, tipo: string) {
  return await conSitios(lista(await tmdb(`${ruta(tipo)}/${id}/recommendations`), tipo));
}
const dia = (menos: number) => new Date(Date.now() - menos * 864e5).toISOString().slice(0, 10);
async function novedades(que: string) {
  if (que === 'cines') return { resultados: lista(await tmdb('movie/now_playing', { region: 'ES' }), 'peli') };
  const plat = { watch_region: 'ES', with_watch_monetization_types: 'flatrate', include_adult: 'false' };
  const valor = que === 'valoradas';
  const orden = valor ? 'vote_average.desc' : 'popularity.desc';
  const [p, s] = await Promise.all([
    tmdb('discover/movie', { ...plat, sort_by: orden, 'vote_count.gte': valor ? '500' : '20', 'primary_release_date.gte': dia(valor ? 730 : 270), 'primary_release_date.lte': dia(0) }),
    tmdb('discover/tv', { ...plat, sort_by: orden, 'vote_count.gte': valor ? '150' : '10', 'first_air_date.gte': dia(valor ? 730 : 180), 'first_air_date.lte': dia(0) }),
  ]);
  const a = lista(p, 'peli', 12), b = lista(s, 'serie', 12), r = [];
  for (let i = 0; i < 12; i++) { if (a[i]) r.push(a[i]); if (b[i]) r.push(b[i]); }
  return await conSitios(r, 24);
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
    k = `b3:${tipo}:${q}`; hacer = () => buscar(q, tipo);
  } else if (b.accion === 'ficha' && id && tipoOk) {
    k = `f3:${b.tipo}:${id}`; hacer = () => ficha(id, b.tipo);
  } else if (b.accion === 'temporada' && id && Number.isInteger(b.n) && b.n > 0 && b.n < 1000) {
    k = `t:${id}:${b.n}`; hacer = () => temporada(id, b.n);
  } else if (b.accion === 'parecidas' && id && tipoOk) {
    k = `p2:${b.tipo}:${id}`; hacer = () => parecidas(id, b.tipo);
  } else if (b.accion === 'novedades' && ['cines', 'plataformas', 'valoradas'].includes(b.que)) {
    k = `n2:${b.que}:${dia(0)}`; hacer = () => novedades(b.que);
  } else return resp({ error: 'no_valido' }, 400);

  try {
    const p = await bd('sc360_tmdb_pedir', { p_codigo: b.codigo, p_clave: b.clave, p_k: k });
    if (p?.error) return resp({ error: p.error }, p.error === 'enlace' ? 403 : 429);
    if (p?.dato) return resp(p.dato);
    if (!TOKEN) { console.error('falta TMDB_TOKEN'); return resp({ error: 'tmdb' }, 503); }
    const { parcial, ...d } = await hacer();
    if (!d.error && !parcial) await bd('sc360_tmdb_guardar', { p_k: k, p_dato: d }).catch(() => {});
    return resp(d, d.error ? 404 : 200);
  } catch (e) {
    console.error(e instanceof Error ? e.message : 'error');
    return resp({ error: 'tmdb' }, 502);
  }
});
