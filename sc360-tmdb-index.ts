// SofaClub360: intermediario con TMDB. Solo responde a quien trae código y clave de una lista (los comprueba la base de datos).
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
// deno-lint-ignore no-explicit-any
const breve = (x: any, tipo: string) => ({ tipo, tmdb: x.id, titulo: txt(x.title ?? x.name, 120), anio: anio(x.release_date ?? x.first_air_date), cartel: cartel(x.poster_path), sinopsis: txt(x.overview, 300) });

// deno-lint-ignore no-explicit-any
async function buscar(q: string, tipo: string): Promise<any> {
  const ruta = tipo === 'peli' ? 'search/movie' : tipo === 'serie' ? 'search/tv' : 'search/multi';
  const j = await tmdb(ruta, { query: q, include_adult: 'false' });
  // deno-lint-ignore no-explicit-any
  const res = (j?.results ?? []).map((x: any) => {
    const t = tipo !== 'todo' ? tipo : x.media_type === 'movie' ? 'peli' : x.media_type === 'tv' ? 'serie' : '';
    return t && !x.adult ? breve(x, t) : null;
  }).filter(Boolean).slice(0, 20);
  return { resultados: res };
}
async function ficha(id: number, tipo: string) {
  const x = await tmdb((tipo === 'peli' ? 'movie/' : 'tv/') + id, { append_to_response: 'watch/providers' });
  if (!x || x.adult) return { error: 'no_existe' };
  const es = x['watch/providers']?.results?.ES ?? {};
  return {
    ...breve(x, tipo), sinopsis: txt(x.overview, 1200),
    duracion: tipo === 'peli' ? x.runtime || null : x.episode_run_time?.[0] || null,
    // deno-lint-ignore no-explicit-any
    generos: (x.genres ?? []).slice(0, 5).map((g: any) => txt(g.name, 40)),
    // deno-lint-ignore no-explicit-any
    temporadas: tipo === 'serie' ? (x.seasons ?? []).filter((s: any) => s.season_number > 0).slice(0, 100).map((s: any) => ({ n: s.season_number, caps: s.episode_count, fecha: txt(s.air_date, 10) || null })) : undefined,
    // deno-lint-ignore no-explicit-any
    plataformas: (es.flatrate ?? []).slice(0, 12).map((p: any) => txt(p.provider_name, 40)),
  };
}
async function temporada(id: number, n: number) {
  const x = await tmdb(`tv/${id}/season/${n}`);
  if (!x) return { error: 'no_existe' };
  // deno-lint-ignore no-explicit-any
  return { n, caps: (x.episodes ?? []).slice(0, 400).map((e: any) => ({ n: e.episode_number, titulo: txt(e.name, 100), fecha: txt(e.air_date, 10) || null })) };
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
  if (b.accion === 'buscar') {
    const q = typeof b.q === 'string' ? b.q.normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 80) : '';
    const tipo = ['todo', 'serie', 'peli'].includes(b.tipo) ? b.tipo : 'todo';
    if (q.length < 2) return resp({ error: 'no_valido' }, 400);
    k = `b:${tipo}:${q}`; hacer = () => buscar(q, tipo);
  } else if (b.accion === 'ficha' && id && ['serie', 'peli'].includes(b.tipo)) {
    k = `f:${b.tipo}:${id}`; hacer = () => ficha(id, b.tipo);
  } else if (b.accion === 'temporada' && id && Number.isInteger(b.n) && b.n > 0 && b.n < 1000) {
    k = `t:${id}:${b.n}`; hacer = () => temporada(id, b.n);
  } else return resp({ error: 'no_valido' }, 400);

  try {
    const p = await bd('sc360_tmdb_pedir', { p_codigo: b.codigo, p_clave: b.clave, p_k: k });
    if (p?.error) return resp({ error: p.error }, p.error === 'enlace' ? 403 : 429);
    if (p?.dato) return resp(p.dato);
    if (!TOKEN) { console.error('falta TMDB_TOKEN'); return resp({ error: 'tmdb' }, 503); }
    const d = await hacer();
    if (!d.error) await bd('sc360_tmdb_guardar', { p_k: k, p_dato: d }).catch(() => {});
    return resp(d, d.error ? 404 : 200);
  } catch (e) {
    console.error(e instanceof Error ? e.message : 'error');
    return resp({ error: 'tmdb' }, 502);
  }
});
