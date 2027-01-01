-- SofaClub360: base de datos en Supabase (proyecto general). Todo con prefijo sc360_.
-- Sin acceso directo a las tablas: la app solo usa funciones que comprueban código y clave.
create table public.sc360_listas (id bigint generated always as identity primary key, codigo text not null unique, huella text not null, nombre text not null, rev bigint not null default 1, creada timestamptz not null default now(), vista timestamptz not null default now());
create index sc360_listas_vista on public.sc360_listas (vista);
create table public.sc360_personas (lista bigint not null references public.sc360_listas(id) on delete cascade, id text not null, nombre text not null, color smallint not null default 0, creada timestamptz not null default now(), primary key (lista, id));
create table public.sc360_titulos (lista bigint not null references public.sc360_listas(id) on delete cascade, id text not null, tipo text not null check (tipo in ('serie','peli')), tmdb integer, titulo text not null, anio smallint, cartel text, duracion smallint, temporadas smallint,
  estado text not null default 'pendiente' check (estado in ('pendiente','viendo','vista')), recomienda text, anadio text, creado timestamptz not null default now(), cambiado timestamptz not null default now(), primary key (lista, id));
create unique index sc360_titulos_tmdb on public.sc360_titulos (lista, tipo, tmdb) where tmdb is not null;
create table public.sc360_opiniones (lista bigint not null, titulo text not null, persona text not null, visto boolean not null default false, fecha date, donde text check (donde in ('plataforma','cine','tele','otro')), plataforma text, nota smallint check (nota between 1 and 5), comentario text, caps jsonb not null default '{}'::jsonb, cambiado timestamptz not null default now(),
  primary key (lista, titulo, persona), foreign key (lista, titulo) references public.sc360_titulos(lista, id) on delete cascade, foreign key (lista, persona) references public.sc360_personas(lista, id) on delete cascade);
create index sc360_opiniones_persona on public.sc360_opiniones (lista, persona);
create table public.sc360_cache (k text primary key, dato jsonb not null, creado timestamptz not null default now());
create index sc360_cache_creado on public.sc360_cache (creado);
create table public.sc360_limites (k text not null, desde timestamptz not null, n integer not null default 0, sal text, primary key (k, desde));
create table public.sc360_rankings (id bigint generated always as identity primary key, huella text not null unique, huella_gestion text not null unique, nombre text not null, comentarios boolean not null default false, creado timestamptz not null default now());
create table public.sc360_rankings_listas (ranking bigint not null references public.sc360_rankings(id) on delete cascade, lista bigint not null, persona text not null, primary key (ranking, lista), foreign key (lista, persona) references public.sc360_personas(lista, id) on delete cascade);
create index sc360_rankings_listas_persona on public.sc360_rankings_listas (lista, persona);
alter table public.sc360_listas enable row level security;
revoke all on public.sc360_listas from public, anon, authenticated;
alter table public.sc360_personas enable row level security;
revoke all on public.sc360_personas from public, anon, authenticated;
alter table public.sc360_titulos enable row level security;
revoke all on public.sc360_titulos from public, anon, authenticated;
alter table public.sc360_opiniones enable row level security;
revoke all on public.sc360_opiniones from public, anon, authenticated;
alter table public.sc360_cache enable row level security;
revoke all on public.sc360_cache from public, anon, authenticated;
alter table public.sc360_limites enable row level security;
revoke all on public.sc360_limites from public, anon, authenticated;
alter table public.sc360_rankings enable row level security;
revoke all on public.sc360_rankings from public, anon, authenticated;
alter table public.sc360_rankings_listas enable row level security;
revoke all on public.sc360_rankings_listas from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.sc360_txt(t text, maximo integer)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select nullif(left(trim(regexp_replace(coalesce(t,''), '[[:cntrl:]\u200B-\u200F\u202A-\u202E\u2066-\u2069]+', ' ', 'g')), maximo), '')
$function$
;

CREATE OR REPLACE FUNCTION public.sc360_tope(p_k text, p_max integer, p_seg integer, p_suma integer DEFAULT 1)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v integer; w timestamptz := to_timestamp(floor(extract(epoch from now()) / p_seg) * p_seg);
begin
  insert into public.sc360_limites as l (k, desde, n) values (p_k, w, p_suma)
  on conflict (k, desde) do update set n = least(l.n + excluded.n, 1000000) returning l.n into v;
  return v <= p_max;
end $function$
;

CREATE OR REPLACE FUNCTION public.sc360_conexion()
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare h jsonb; ip text; s text; d timestamptz := date_trunc('day', now());
begin
  begin
    h := nullif(current_setting('request.headers', true), '')::jsonb;
  exception when others then h := null; end;
  ip := trim(coalesce(h->>'cf-connecting-ip', split_part(h->>'x-forwarded-for', ',', 1), 'sin'));
  if ip like '%:%' then
    begin ip := network(set_masklen(ip::inet, 64))::text; exception when others then ip := 'sin'; end;
  end if;
  insert into public.sc360_limites (k, desde, sal) values ('sal', d, encode(extensions.gen_random_bytes(24), 'hex')) on conflict do nothing;
  select l.sal into s from public.sc360_limites l where l.k = 'sal' and l.desde = d;
  return left(encode(extensions.digest(s || ip, 'sha256'), 'hex'), 32);
end $function$
;

CREATE OR REPLACE FUNCTION public.sc360_lista_id(p_codigo text, p_clave text)
 RETURNS bigint
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select l.id from public.sc360_listas l
  where p_codigo ~ '^[A-Za-z0-9_-]{8,20}$' and p_clave ~ '^[A-Za-z0-9_-]{24,64}$'
    and l.codigo = p_codigo and l.huella = encode(extensions.digest(p_clave, 'sha256'), 'hex')
$function$
;

CREATE OR REPLACE FUNCTION public.sc360_lleno()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select sum(pg_total_relation_size(c.oid)) > 60 * 1024 * 1024
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and c.relname like 'sc360\_%'
$function$
;

CREATE OR REPLACE FUNCTION public.sc360_num(o jsonb, c text, minimo integer, maximo integer)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select case when o->>c ~ '^[0-9]{1,9}$' and (o->>c)::integer between minimo and maximo then (o->>c)::integer end
$function$
;

CREATE OR REPLACE FUNCTION public.sc360_op(l bigint, o jsonb, lleno boolean)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare k text := o->>'op'; v_id text := o->>'id'; otro text; rid constant text := '^[A-Za-z0-9_-]{6,32}$'; t text;
begin
  if jsonb_typeof(o) <> 'object' or k is null then return 'no_valido'; end if;

  if k = 'lista.nombre' then
    t := public.sc360_txt(o->>'nombre', 40);
    if t is null then return 'no_valido'; end if;
    update public.sc360_listas set nombre = t where id = l;
    return 'ok';
  end if;

  if k = 'opinion.quitar' then
    delete from public.sc360_opiniones x where x.lista = l and x.titulo = o->>'titulo' and x.persona = o->>'persona';
    return 'ok';
  end if;

  if k = 'opinion.poner' then
    if lleno then return 'lleno'; end if;
    if not exists (select 1 from public.sc360_titulos x where x.lista = l and x.id = o->>'titulo')
       or not exists (select 1 from public.sc360_personas x where x.lista = l and x.id = o->>'persona') then return 'no_existe'; end if;
    if o ? 'caps' and (octet_length((o->'caps')::text) > 4000
       or (o->'caps')::text !~ '^\{("[0-9]{1,3}": \[([0-9]{1,4}(, [0-9]{1,4})*)?\](, )?)*\}$') then return 'no_valido'; end if;
    if jsonb_typeof(o->'nota') = 'number' and public.sc360_num(o, 'nota', 1, 5) is null then return 'no_valido'; end if;
    if o->>'fecha' is not null and o->>'fecha' !~ '^(19|20)[0-9]{2}-[0-9]{2}-[0-9]{2}$' then return 'no_valido'; end if;
    insert into public.sc360_opiniones (lista, titulo, persona) values (l, o->>'titulo', o->>'persona') on conflict do nothing;
    update public.sc360_opiniones x set
      visto = case when jsonb_typeof(o->'visto') = 'boolean' then (o->>'visto')::boolean else x.visto end,
      fecha = case when o ? 'fecha' then (o->>'fecha')::date else x.fecha end,
      donde = case when o ? 'donde' then o->>'donde' else x.donde end,
      plataforma = case when o ? 'plataforma' then public.sc360_txt(o->>'plataforma', 40) else x.plataforma end,
      nota = case when o ? 'nota' then public.sc360_num(o, 'nota', 1, 5) else x.nota end,
      comentario = case when o ? 'comentario' then public.sc360_txt(o->>'comentario', 1000) else x.comentario end,
      caps = case when o ? 'caps' then o->'caps' else x.caps end,
      cambiado = now()
    where x.lista = l and x.titulo = o->>'titulo' and x.persona = o->>'persona';
    return 'ok';
  end if;

  if v_id is null or v_id !~ rid then return 'no_valido'; end if;

  if k = 'persona.quitar' then
    delete from public.sc360_personas x where x.lista = l and x.id = v_id;
    update public.sc360_titulos x set anadio = null where x.lista = l and x.anadio = v_id;
    return 'ok';
  elsif k = 'persona.poner' then
    if lleno then return 'lleno'; end if;
    t := public.sc360_txt(o->>'nombre', 30);
    if exists (select 1 from public.sc360_personas x where x.lista = l and x.id = v_id) then
      update public.sc360_personas x set nombre = coalesce(t, x.nombre), color = coalesce(public.sc360_num(o, 'color', 0, 11), x.color)
      where x.lista = l and x.id = v_id;
      return 'ok';
    end if;
    if t is null then return 'no_valido'; end if;
    if (select count(*) from public.sc360_personas x where x.lista = l) >= 30 then return 'tope'; end if;
    insert into public.sc360_personas (lista, id, nombre, color) values (l, v_id, t, coalesce(public.sc360_num(o, 'color', 0, 11), 0));
    return 'ok';
  elsif k = 'titulo.quitar' then
    delete from public.sc360_titulos x where x.lista = l and x.id = v_id;
    return 'ok';
  elsif k = 'titulo.poner' then
    if lleno then return 'lleno'; end if;
    t := public.sc360_txt(o->>'titulo', 120);
    if o->>'cartel' is not null and o->>'cartel' !~ '^/[A-Za-z0-9]{10,40}\.(jpg|png)$' then return 'no_valido'; end if;
    if o->>'anadio' is not null and o->>'anadio' !~ rid then return 'no_valido'; end if;
    if not exists (select 1 from public.sc360_titulos x where x.lista = l and x.id = v_id) then
      if t is null or coalesce(o->>'tipo','') not in ('serie','peli') then return 'no_valido'; end if;
      if (select count(*) from public.sc360_titulos x where x.lista = l) >= 1000 then return 'tope'; end if;
      select x.id into otro from public.sc360_titulos x
        where x.lista = l and x.tipo = o->>'tipo' and x.tmdb = public.sc360_num(o, 'tmdb', 1, 999999999);
      if otro is not null then return 'duplicado:' || otro; end if;
      insert into public.sc360_titulos (lista, id, tipo, tmdb, titulo, anadio)
      values (l, v_id, o->>'tipo', public.sc360_num(o, 'tmdb', 1, 999999999), t, o->>'anadio');
    end if;
    update public.sc360_titulos x set
      titulo = coalesce(t, x.titulo),
      anio = case when o ? 'anio' then public.sc360_num(o, 'anio', 1870, 2200) else x.anio end,
      cartel = case when o ? 'cartel' then o->>'cartel' else x.cartel end,
      duracion = case when o ? 'duracion' then public.sc360_num(o, 'duracion', 1, 2000) else x.duracion end,
      temporadas = case when o ? 'temporadas' then public.sc360_num(o, 'temporadas', 0, 999) else x.temporadas end,
      estado = coalesce(o->>'estado', x.estado),
      recomienda = case when o ? 'recomienda' then public.sc360_txt(o->>'recomienda', 60) else x.recomienda end,
      cambiado = now()
    where x.lista = l and x.id = v_id;
    return 'ok';
  end if;
  return 'no_valido';
end $function$
;

CREATE OR REPLACE FUNCTION public.sc360_crear(p_nombre text, p_persona text, p_color integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare n text := public.sc360_txt(p_nombre, 40); p text := public.sc360_txt(p_persona, 30); c text; s text; l bigint; pid text;
begin
  if n is null or p is null then return jsonb_build_object('error', 'no_valido'); end if;
  if not public.sc360_tope('crear:' || public.sc360_conexion(), 10, 86400) then return jsonb_build_object('error', 'tope'); end if;
  if not public.sc360_tope('crear', 500, 86400) then return jsonb_build_object('error', 'ritmo'); end if;
  if public.sc360_lleno() then return jsonb_build_object('error', 'lleno'); end if;
  c := translate(encode(extensions.gen_random_bytes(9), 'base64'), '+/', '-_');
  s := translate(encode(extensions.gen_random_bytes(24), 'base64'), '+/', '-_');
  pid := encode(extensions.gen_random_bytes(8), 'hex');
  insert into public.sc360_listas (codigo, huella, nombre) values (c, encode(extensions.digest(s, 'sha256'), 'hex'), n) returning id into l;
  insert into public.sc360_personas (lista, id, nombre, color) values (l, pid, p, case when p_color between 0 and 11 then p_color else 0 end);
  return jsonb_build_object('codigo', c, 'clave', s, 'persona', pid);
end $function$
;

CREATE OR REPLACE FUNCTION public.sc360_leer(p_codigo text, p_clave text, p_rev bigint DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare l public.sc360_listas; v bigint := public.sc360_lista_id(p_codigo, p_clave);
begin
  if v is null then return jsonb_build_object('error', 'enlace'); end if;
  select * into l from public.sc360_listas x where x.id = v;
  if l.vista < now() - interval '1 day' then update public.sc360_listas set vista = now() where id = v; end if;
  if l.rev = p_rev then return jsonb_build_object('rev', l.rev, 'igual', true); end if;
  return jsonb_build_object('rev', l.rev, 'nombre', l.nombre,
    'personas', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'nombre', x.nombre, 'color', x.color) order by x.creada, x.id), '[]'::jsonb) from public.sc360_personas x where x.lista = v),
    'titulos', (select coalesce(jsonb_agg(jsonb_strip_nulls(to_jsonb(x) - 'lista') order by x.creado desc, x.id), '[]'::jsonb) from public.sc360_titulos x where x.lista = v),
    'opiniones', (select coalesce(jsonb_agg(jsonb_strip_nulls(to_jsonb(x) - 'lista')), '[]'::jsonb) from public.sc360_opiniones x where x.lista = v));
end $function$
;

CREATE OR REPLACE FUNCTION public.sc360_cambiar(p_codigo text, p_clave text, p_ops jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare l bigint := public.sc360_lista_id(p_codigo, p_clave); n integer; o jsonb; r text; res jsonb := '[]'::jsonb; bien boolean := false; lleno boolean; v_rev bigint;
begin
  if l is null then return jsonb_build_object('error', 'enlace'); end if;
  if p_ops is null or jsonb_typeof(p_ops) <> 'array' or octet_length(p_ops::text) > 100000 then return jsonb_build_object('error', 'no_valido'); end if;
  n := jsonb_array_length(p_ops);
  if n < 1 or n > 50 then return jsonb_build_object('error', 'no_valido'); end if;
  if not public.sc360_tope('ops:' || public.sc360_conexion(), 3000, 86400, n)
     or not public.sc360_tope('lista:' || l, 600, 600, n) then return jsonb_build_object('error', 'tope'); end if;
  if not public.sc360_tope('ops', 10000, 600, n) then return jsonb_build_object('error', 'ritmo'); end if;
  perform 1 from public.sc360_listas x where x.id = l for update;
  lleno := public.sc360_lleno()
    or coalesce((select sum(pg_column_size(x)) from public.sc360_opiniones x where x.lista = l), 0)
     + coalesce((select sum(pg_column_size(x)) from public.sc360_titulos x where x.lista = l), 0) > 4000000;
  for o in select e.value from jsonb_array_elements(p_ops) e loop
    begin
      r := public.sc360_op(l, o, lleno);
    exception when others then r := 'no_valido'; end;
    if r = 'ok' then bien := true; end if;
    res := res || to_jsonb(r);
  end loop;
  update public.sc360_listas set rev = rev + case when bien then 1 else 0 end, vista = now() where id = l returning rev into v_rev;
  return jsonb_build_object('rev', v_rev, 'res', res);
end $function$
;

CREATE OR REPLACE FUNCTION public.sc360_cambiar_enlace(p_codigo text, p_clave text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare l bigint := public.sc360_lista_id(p_codigo, p_clave); s text;
begin
  if l is null then return jsonb_build_object('error', 'enlace'); end if;
  if not public.sc360_tope('enlace:' || l, 10, 86400) then return jsonb_build_object('error', 'tope'); end if;
  s := translate(encode(extensions.gen_random_bytes(24), 'base64'), '+/', '-_');
  update public.sc360_listas set huella = encode(extensions.digest(s, 'sha256'), 'hex'), vista = now() where id = l;
  return jsonb_build_object('clave', s);
end $function$
;

CREATE OR REPLACE FUNCTION public.sc360_borrar(p_codigo text, p_clave text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare l bigint := public.sc360_lista_id(p_codigo, p_clave);
begin
  if l is null then return jsonb_build_object('error', 'enlace'); end if;
  delete from public.sc360_listas where id = l;
  return jsonb_build_object('ok', true);
end $function$
;

CREATE OR REPLACE FUNCTION public.sc360_tmdb_pedir(p_codigo text, p_clave text, p_k text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare l bigint := public.sc360_lista_id(p_codigo, p_clave); d jsonb;
begin
  if l is null then return jsonb_build_object('error', 'enlace'); end if;
  select c.dato into d from public.sc360_cache c where c.k = p_k and c.creado > now() - interval '7 days';
  if d is not null then return jsonb_build_object('dato', d); end if;
  if not public.sc360_tope('tmdb:' || l, 300, 86400) then return jsonb_build_object('error', 'tope'); end if;
  if not public.sc360_tope('tmdb', 10000, 86400) then return jsonb_build_object('error', 'ritmo'); end if;
  return jsonb_build_object('pedir', true);
end $function$
;

CREATE OR REPLACE FUNCTION public.sc360_tmdb_guardar(p_k text, p_dato jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if length(p_k) > 200 or octet_length(p_dato::text) > 60000 then return; end if;
  delete from public.sc360_cache where creado < now() - interval '7 days';
  if (select count(*) from public.sc360_cache) >= 3000 then return; end if;
  insert into public.sc360_cache (k, dato) values (p_k, p_dato) on conflict (k) do update set dato = excluded.dato, creado = now();
end $function$
;

CREATE OR REPLACE FUNCTION public.sc360_limpiar()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare k integer;
begin
  delete from public.sc360_listas where vista < now() - interval '18 months';
  get diagnostics k = row_count;
  delete from public.sc360_rankings r where not exists (select 1 from public.sc360_rankings_listas g where g.ranking = r.id);
  delete from public.sc360_cache where creado < now() - interval '7 days';
  delete from public.sc360_limites where desde < now() - interval '2 days';
  return k;
end $function$
;

CREATE OR REPLACE FUNCTION public.sc360_ranking_listas(p_r bigint, p_listas jsonb)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare o jsonb; l bigint;
begin
  if p_listas is null or jsonb_typeof(p_listas) <> 'array' or jsonb_array_length(p_listas) not between 1 and 20 then return false; end if;
  delete from public.sc360_rankings_listas where ranking = p_r;
  for o in select e.value from jsonb_array_elements(p_listas) e loop
    l := public.sc360_lista_id(o->>'codigo', o->>'clave');
    if l is null or not exists (select 1 from public.sc360_personas x where x.lista = l and x.id = o->>'persona') then return false; end if;
    if (select count(*) from public.sc360_rankings_listas x where x.lista = l) >= 100 then return false; end if;
    insert into public.sc360_rankings_listas (ranking, lista, persona) values (p_r, l, o->>'persona') on conflict do nothing;
  end loop;
  return true;
end $function$
;

CREATE OR REPLACE FUNCTION public.sc360_ranking_crear(p_nombre text, p_listas jsonb, p_comentarios boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare n text := public.sc360_txt(p_nombre, 30); c text; s text; r bigint;
begin
  if n is null then return jsonb_build_object('error', 'no_valido'); end if;
  if not public.sc360_tope('ranking:' || public.sc360_conexion(), 20, 86400) then return jsonb_build_object('error', 'tope'); end if;
  if not public.sc360_tope('ranking', 1000, 86400) then return jsonb_build_object('error', 'ritmo'); end if;
  if public.sc360_lleno() then return jsonb_build_object('error', 'lleno'); end if;
  c := translate(encode(extensions.gen_random_bytes(18), 'base64'), '+/', '-_');
  s := translate(encode(extensions.gen_random_bytes(24), 'base64'), '+/', '-_');
  insert into public.sc360_rankings (huella, huella_gestion, nombre, comentarios)
  values (encode(extensions.digest(c, 'sha256'), 'hex'), encode(extensions.digest(s, 'sha256'), 'hex'), n, coalesce(p_comentarios, false)) returning id into r;
  if not public.sc360_ranking_listas(r, p_listas) then
    delete from public.sc360_rankings where id = r;
    return jsonb_build_object('error', 'enlace');
  end if;
  return jsonb_build_object('codigo', c, 'clave', s);
end $function$
;

CREATE OR REPLACE FUNCTION public.sc360_ranking_ver(p_codigo text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r public.sc360_rankings;
begin
  if p_codigo is null or p_codigo !~ '^[A-Za-z0-9_-]{24}$' then return jsonb_build_object('error', 'enlace'); end if;
  select * into r from public.sc360_rankings x where x.huella = encode(extensions.digest(p_codigo, 'sha256'), 'hex');
  if not found then return jsonb_build_object('error', 'enlace'); end if;
  return jsonb_build_object('nombre', r.nombre,
    'color', coalesce((select p.color from public.sc360_rankings_listas g join public.sc360_personas p on p.lista = g.lista and p.id = g.persona where g.ranking = r.id order by g.lista limit 1), 0),
    'titulos', (select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('tipo', z.tipo, 'tmdb', z.tmdb, 'titulo', z.titulo, 'anio', z.anio, 'cartel', z.cartel,
        'nota', z.nota, 'comentario', case when r.comentarios then z.comentario end)) order by z.nota desc, z.fecha desc nulls last, z.cambiado desc), '[]'::jsonb)
      from (select y.* from (
        select distinct on (coalesce(t.tipo || t.tmdb, t.lista || '/' || t.id)) t.tipo, t.tmdb, t.titulo, t.anio, t.cartel, o.nota, o.comentario, o.fecha, o.cambiado
        from public.sc360_rankings_listas g
        join public.sc360_opiniones o on o.lista = g.lista and o.persona = g.persona and o.nota is not null
        join public.sc360_titulos t on t.lista = o.lista and t.id = o.titulo
        where g.ranking = r.id
        order by coalesce(t.tipo || t.tmdb, t.lista || '/' || t.id), o.cambiado desc) y
        order by y.nota desc, y.fecha desc nulls last, y.cambiado desc limit 500) z));
end $function$
;

CREATE OR REPLACE FUNCTION public.sc360_ranking_cambiar(p_clave text, p_nombre text, p_listas jsonb, p_comentarios boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r bigint; n text := public.sc360_txt(p_nombre, 30);
begin
  if p_clave is null or p_clave !~ '^[A-Za-z0-9_-]{32}$' then return jsonb_build_object('error', 'enlace'); end if;
  select x.id into r from public.sc360_rankings x where x.huella_gestion = encode(extensions.digest(p_clave, 'sha256'), 'hex') for update;
  if r is null then return jsonb_build_object('error', 'enlace'); end if;
  if not public.sc360_tope('rk:' || r, 100, 86400) then return jsonb_build_object('error', 'tope'); end if;
  begin
    if not public.sc360_ranking_listas(r, p_listas) then raise exception 'listas'; end if;
    update public.sc360_rankings x set nombre = coalesce(n, x.nombre), comentarios = coalesce(p_comentarios, x.comentarios) where x.id = r;
  exception when others then return jsonb_build_object('error', 'no_valido'); end;
  return jsonb_build_object('ok', true);
end $function$
;

CREATE OR REPLACE FUNCTION public.sc360_ranking_borrar(p_clave text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if p_clave is null or p_clave !~ '^[A-Za-z0-9_-]{32}$' then return jsonb_build_object('error', 'enlace'); end if;
  delete from public.sc360_rankings where huella_gestion = encode(extensions.digest(p_clave, 'sha256'), 'hex');
  return jsonb_build_object('ok', found);
end $function$
;

-- Permisos
revoke all on function public.sc360_borrar from public, anon, authenticated;
revoke all on function public.sc360_cambiar from public, anon, authenticated;
revoke all on function public.sc360_cambiar_enlace from public, anon, authenticated;
revoke all on function public.sc360_conexion from public, anon, authenticated;
revoke all on function public.sc360_crear from public, anon, authenticated;
revoke all on function public.sc360_leer from public, anon, authenticated;
revoke all on function public.sc360_limpiar from public, anon, authenticated;
revoke all on function public.sc360_lista_id from public, anon, authenticated;
revoke all on function public.sc360_lleno from public, anon, authenticated;
revoke all on function public.sc360_num from public, anon, authenticated;
revoke all on function public.sc360_op from public, anon, authenticated;
revoke all on function public.sc360_ranking_borrar from public, anon, authenticated;
revoke all on function public.sc360_ranking_cambiar from public, anon, authenticated;
revoke all on function public.sc360_ranking_crear from public, anon, authenticated;
revoke all on function public.sc360_ranking_listas from public, anon, authenticated;
revoke all on function public.sc360_ranking_ver from public, anon, authenticated;
revoke all on function public.sc360_tmdb_guardar from public, anon, authenticated;
revoke all on function public.sc360_tmdb_pedir from public, anon, authenticated;
revoke all on function public.sc360_tope from public, anon, authenticated;
revoke all on function public.sc360_txt from public, anon, authenticated;
grant execute on function public.sc360_crear to anon;
grant execute on function public.sc360_leer to anon;
grant execute on function public.sc360_cambiar to anon;
grant execute on function public.sc360_cambiar_enlace to anon;
grant execute on function public.sc360_borrar to anon;
grant execute on function public.sc360_ranking_crear to anon;
grant execute on function public.sc360_ranking_ver to anon;
grant execute on function public.sc360_ranking_cambiar to anon;
grant execute on function public.sc360_ranking_borrar to anon;
grant execute on function public.sc360_tmdb_pedir to service_role;
grant execute on function public.sc360_tmdb_guardar to service_role;

select cron.schedule('sc360-limpieza', '37 4 * * *', 'select public.sc360_limpiar();');
