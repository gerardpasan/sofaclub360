// SofaClub360 · avisos Web Push: temporada nueva, recomendación del viernes y ocasiones especiales (solo a quien los enciende).
// La llama pg_cron cada hora con la cabecera x-sc360 (código guardado en sc360_avisos_cfg).
// Las claves VAPID se generan aquí la primera vez: la privada nunca sale del servidor.
import { b64u, peticion } from './webpush.ts';

const SB_URL = Deno.env.get('SUPABASE_URL')!;
const KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const TMDB = (Deno.env.get('TMDB_TOKEN') ?? '').trim();

async function rpc(fn: string, body: unknown) {
  const h: Record<string, string> = { apikey: KEY, 'Content-Type': 'application/json' };
  if (KEY.startsWith('eyJ')) h.Authorization = 'Bearer ' + KEY;
  const r = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers: h, body: JSON.stringify(body) });
  const t = await r.text();
  if (!r.ok) throw new Error(`${fn}: ${r.status} ${t}`);
  return t ? JSON.parse(t) : null;
}

async function claves(t: string) {
  let v = await rpc('sc360_avisos_clave', { p_token: t });
  if (!v) {
    const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const jwk = await crypto.subtle.exportKey('jwk', kp.privateKey);
    const raw = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
    v = await rpc('sc360_avisos_clave', { p_token: t, p_v: { pub: b64u(raw), jwk } });
  }
  return v as { pub: string; jwk: JsonWebKey };
}

// Última temporada estrenada o, si hay una a menos de 8 días, esa
async function serie(id: number) {
  const r = await fetch(`https://api.themoviedb.org/3/tv/${id}?language=es-ES`, { headers: { Authorization: `Bearer ${TMDB}`, Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
  if (r.status === 404) return { id, titulo: null, temp: null, fecha: null };
  if (!r.ok) throw new Error('tmdb ' + r.status);
  const x = await r.json();
  const tope = new Date(Date.now() + 8 * 864e5).toISOString().slice(0, 10);
  // deno-lint-ignore no-explicit-any
  const t = (x.seasons ?? []).filter((s: any) => s.season_number > 0 && /^\d{4}-\d{2}-\d{2}$/.test(s.air_date ?? '') && s.air_date <= tope).sort((a: any, b: any) => b.season_number - a.season_number)[0];
  return { id, titulo: typeof x.name === 'string' ? x.name.slice(0, 120) : null, temp: t ? t.season_number : null, fecha: t ? t.air_date : null };
}

const permitido = (u: string) => {
  try {
    const x = new URL(u), h = x.hostname.toLowerCase();
    return x.protocol === 'https:' && (h === 'fcm.googleapis.com' || h === 'updates.push.services.mozilla.com' || h.endsWith('.push.services.mozilla.com')
      || h === 'web.push.apple.com' || h.endsWith('.push.apple.com') || h.endsWith('.notify.windows.com'));
  } catch { return false; }
};
type Job = { endpoint: string; p256dh: string; auth: string; title: string; body: string; url: string; tag: string };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('', { status: 405 });
  const t = req.headers.get('x-sc360') || '';
  if (!/^[0-9a-f]{64}$/.test(t)) return json({ error: 'no autorizado' }, 401);
  try {
    const v = await claves(t);
    const ids: number[] = TMDB ? (await rpc('sc360_avisos_mirar', { p_token: t })) || [] : [];
    const s = (await Promise.all(ids.map((id) => serie(id).catch((e) => { console.log('serie', id, String(e)); return null; })))).filter(Boolean);
    if (s.length) await rpc('sc360_avisos_series_poner', { p_token: t, p_series: s });
    const jobs: Job[] = (await rpc('sc360_avisos_trabajo', { p_token: t })) || [];
    const muertas: string[] = [];
    let ok = 0, fallos = 0;
    await Promise.all(jobs.map(async (j) => {
      try {
        if (!permitido(j.endpoint)) { muertas.push(j.endpoint); return; }
        const { url, init } = await peticion(j, { title: j.title, body: j.body, url: j.url, tag: j.tag }, v, SB_URL, 6 * 3600, 'normal');
        const r = await fetch(url, init);
        if (r.status === 404 || r.status === 410) muertas.push(j.endpoint);
        if (r.ok) ok++; else { fallos++; console.log('push', r.status, (await r.text()).slice(0, 200)); }
      } catch (e) { fallos++; console.log('push error', String(e)); }
    }));
    if (muertas.length) await rpc('sc360_avisos_caducadas', { p_token: t, p_endpoints: muertas });
    return json({ series: s.length, enviados: ok, fallos, caducadas: muertas.length });
  } catch (e) {
    const msg = String(e), no = msg.includes('no autorizado');
    if (!no) console.log('sc360-push error', msg);
    return json({ error: no ? 'no autorizado' : 'error interno' }, no ? 401 : 500);
  }
});
