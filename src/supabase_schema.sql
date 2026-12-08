-- ============================================================================
--  BEAUTOMATION · SAVANT LIGHTING DESIGNER
--  Esquema completo para Supabase (Auth + PostgreSQL + RLS + Realtime)
--  Ejecutar en: Supabase Dashboard → SQL Editor → New query → Run
--  Es idempotente: puedes correrlo varias veces sin romper nada.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. PROYECTOS  (ej. Casa Salinas, Depto Samborondón, Hotel Wyndham…)
-- ----------------------------------------------------------------------------
create table if not exists public.projects (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  name        text not null check (char_length(trim(name)) between 1 and 64),
  client      text default '',
  notes       text default '',
  created_at  timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 2. KEYPADS  (Savant Metropolitan: 4 botones + dial)
-- ----------------------------------------------------------------------------
create table if not exists public.keypads (
  id              uuid primary key default gen_random_uuid(),
  project_id      uuid not null references public.projects(id) on delete cascade,
  user_id         uuid not null references auth.users(id) on delete cascade,
  name            text not null check (char_length(trim(name)) between 1 and 64),
  location        text default '',
  color           text not null default 'snow-white'
                  check (color in ('snow-white', 'black', 'light-almond')),
  btn_tl          text default '',
  btn_tr          text default '',
  btn_bl          text default '',
  btn_br          text default '',
  position_order  int  not null default 1,
  created_at      timestamptz not null default now()
);

-- columnas nuevas (si la tabla ya existía de una versión anterior)
alter table public.projects add column if not exists client text default '';
alter table public.projects add column if not exists notes  text default '';

-- columnas del configurador visual (3 series · iconos · LED)
alter table public.keypads add column if not exists series       text default 'metropolitan';
alter table public.keypads add column if not exists btn_config    smallint default 4;
alter table public.keypads add column if not exists has_dial      boolean default true;
alter table public.keypads add column if not exists labels        jsonb default '[]'::jsonb;
alter table public.keypads add column if not exists led_color     text default 'warm';
alter table public.keypads add column if not exists button_specs  jsonb default '{}'::jsonb;

-- ----------------------------------------------------------------------------
-- 3. ÍNDICES
-- ----------------------------------------------------------------------------
create index if not exists projects_user_idx        on public.projects (user_id, created_at desc);
create index if not exists keypads_project_idx      on public.keypads  (project_id, position_order);
create index if not exists keypads_user_idx         on public.keypads  (user_id);
create index if not exists keypads_realtime_idx     on public.keypads  (user_id, project_id);

-- ----------------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY  (cada usuario ve y edita solo lo suyo)
-- ----------------------------------------------------------------------------
alter table public.projects enable row level security;
alter table public.keypads  enable row level security;

drop policy if exists "Usuarios gestionan sus propios proyectos" on public.projects;
create policy "Usuarios gestionan sus propios proyectos"
  on public.projects for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Usuarios gestionan sus propios keypads" on public.keypads;
create policy "Usuarios gestionan sus propios keypads"
  on public.keypads for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Defensa adicional: un keypad no puede apuntar a un proyecto ajeno
create or replace function public.keypad_project_owner_check()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.projects p
    where p.id = new.project_id and p.user_id = new.user_id
  ) then
    raise exception 'El proyecto % no pertenece al usuario %', new.project_id, new.user_id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_keypad_project_owner on public.keypads;
create trigger trg_keypad_project_owner
  before insert or update on public.keypads
  for each row execute function public.keypad_project_owner_check();

-- ----------------------------------------------------------------------------
-- 5. TRIGGERS DE updated_at / orden automático
-- ----------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.created_at = coalesce(new.created_at, now()); return new; end;
$$;

-- position_order SIEMPRE lo envía la app (1..n). No se usa trigger para evitar
-- duplicados dentro de un mismo INSERT en lote.

-- ----------------------------------------------------------------------------
-- 6. TIEMPO REAL (sincronizar pestañas / taller / oficina)
--    Si tu proyecto no permite la publicación, ignora el error y sigue:
--    la app funciona igual con recarga manual.
-- ----------------------------------------------------------------------------
do $$
begin
  begin
    alter publication supabase_realtime add table public.keypads;
  exception when duplicate_object then null;
  end;
  begin
    alter publication supabase_realtime add table public.projects;
  exception when duplicate_object then null;
  end;
exception when undefined_object then
  raise notice 'La publicación supabase_realtime no existe en este proyecto (normal en algunos planes).';
end $$;

-- ----------------------------------------------------------------------------
-- 7. VISTA DE APOYO: resumen por proyecto (útil para reportes y PDF)
-- ----------------------------------------------------------------------------
create or replace view public.project_summary as
select
  p.id                                   as project_id,
  p.user_id,
  p.name                                 as project_name,
  count(k.id)                            as keypads,
  count(k.id) * 4                        as keys_to_engrave,
  count(k.id) filter (
    where coalesce(nullif(trim(k.btn_tl),''), nullif(trim(k.btn_tr),''),
                   nullif(trim(k.btn_bl),''), nullif(trim(k.btn_br),'')) is null
  )                                      as keypads_sin_etiquetas,
  max(k.created_at)                      as ultimo_keypad
from public.projects p
left join public.keypads k on k.project_id = p.id
group by p.id, p.user_id, p.name;

-- La vista hereda el filtro del usuario que consulta
alter view public.project_summary set (security_invoker = on);

-- ----------------------------------------------------------------------------
-- 8. (OPCIONAL) Datos de ejemplo para probar rápido
--    Reemplaza <TU-UUID> por tu user id de Authentication → Users
-- ----------------------------------------------------------------------------
-- insert into public.projects (user_id, name, client)
-- values ('<TU-UUID>', 'Casa Salinas · Punta Carnero', 'Familia Salinas')
-- returning id;
--
-- insert into public.keypads (project_id, user_id, name, location, color,
--        btn_tl, btn_tr, btn_bl, btn_br, position_order)
-- select p.id, p.user_id, 'KP 01', 'Dormitorio principal · Nivel 2', 'snow-white',
--        'Luz principal', 'Escena noche', 'Cortinas', 'Lectura', 1
-- from public.projects p where p.name = 'Casa Salinas · Punta Carnero';

-- ============================================================================
--  NOTAS DE AUTH
--  · Crea el usuario en Authentication → Users → Add user
--    (marca “Auto Confirm User” para entrar de inmediato).
--  · Desactiva “Enable sign ups” si el estudio es de uso interno.
--  · La anon key es pública; la seguridad real es este RLS.
-- ============================================================================
