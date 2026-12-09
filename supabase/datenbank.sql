-- ─────────────────────────────────────────────────────────────
--  SIE – Datenbank
--  In Supabase: SQL Editor → New query → alles einfügen → Run
-- ─────────────────────────────────────────────────────────────

create table if not exists public.anbieterinnen (
  id               bigint generated always as identity primary key,
  name             text not null check (char_length(name) between 1 and 120),
  kategorie        text not null default 'aerztin'
                   check (kategorie in ('aerztin','zahn','therapie','dienst')),
  fachrichtung     text not null default '',
  strasse          text,
  plz              text,
  ort              text,
  lat              double precision,
  lng              double precision,
  telefon          text,
  website          text,
  sprachen         text[] not null default '{}',
  kassen           text[] not null default '{}',
  nur_frauen_team  boolean,
  -- z. B. {"mo":"08:00-14:00","di":"08:00-12:00, 14:00-18:00","fr":"08:00-12:00"}
  oeffnungszeiten  jsonb,
  geprueft         boolean not null default false,
  google_place_id  text,
  quelle           text,
  notiz            text,
  created_at       timestamptz not null default now()
);

create index if not exists anbieterinnen_ort_idx  on public.anbieterinnen (lat, lng);
create index if not exists anbieterinnen_kat_idx  on public.anbieterinnen (kategorie, fachrichtung);
create index if not exists anbieterinnen_gid_idx  on public.anbieterinnen (google_place_id);

create table if not exists public.meldungen (
  id             bigint generated always as identity primary key,
  eintrag_quelle text not null,
  eintrag_id     text not null,
  eintrag_name   text,
  grund          text not null,
  text           text check (text is null or char_length(text) <= 1000),
  erledigt       boolean not null default false,
  created_at     timestamptz not null default now()
);

-- ── Zugriffsrechte ──
grant select, insert on public.anbieterinnen to anon, authenticated;
grant insert on public.meldungen to anon, authenticated;

-- ── Zugriffsregeln ──
alter table public.anbieterinnen enable row level security;
alter table public.meldungen     enable row level security;

-- Alle dürfen nur GEPRÜFTE Einträge sehen
drop policy if exists "gepruefte lesen" on public.anbieterinnen;
create policy "gepruefte lesen" on public.anbieterinnen
  for select to anon, authenticated
  using (geprueft = true);

-- Alle dürfen Vorschläge schicken – aber nie als "geprüft"
drop policy if exists "vorschlag senden" on public.anbieterinnen;
create policy "vorschlag senden" on public.anbieterinnen
  for insert to anon, authenticated
  with check (geprueft = false and notiz is null);

-- Alle dürfen Fehler melden (lesen kann nur der Admin im Dashboard)
drop policy if exists "meldung senden" on public.meldungen;
create policy "meldung senden" on public.meldungen
  for insert to anon, authenticated
  with check (erledigt = false);

-- ── Praktisch fürs Prüfen im Dashboard ──
-- Offene Vorschläge:
--   select * from anbieterinnen where geprueft = false order by created_at desc;
-- Freischalten:
--   update anbieterinnen set geprueft = true where id = 123;
-- Offene Meldungen:
--   select * from meldungen where erledigt = false order by created_at desc;
