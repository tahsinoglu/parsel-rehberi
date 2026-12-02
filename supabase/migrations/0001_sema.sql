-- Parsel Rehberi şeması (Supabase / Postgres + PostGIS)
-- Uygula: Supabase panelinde SQL Editor'a yapıştırın ya da `supabase db push`.
-- Not: Site ilan/parsel verisini derleme anında data/*.json dosyalarından okur. Bu tablolar
-- kullanıcı katkıları, abonelikler ve (isteğe bağlı) ilan geçmişinin sunucu tarafı kopyası içindir.

create extension if not exists postgis;
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- Veri hattı
create table if not exists villages (
  id serial primary key,
  il text not null, ilce text not null, name text not null,
  tkgm_mahalle_id int unique, slug text unique not null,
  centroid geography(Point, 4326), aliases text[] default '{}'
);

create table if not exists parcels (
  id serial primary key,
  tkgm_mahalle_id int not null, ada text not null, parsel text not null,
  area_m2 numeric, nitelik text, mevkii text, pafta text,
  geom geography(Polygon, 4326), vertex_count int, fetched_at timestamptz default now(),
  unique (tkgm_mahalle_id, ada, parsel)
);
create table if not exists parcel_neighbors (
  parcel_id int references parcels(id) on delete cascade,
  neighbor_parcel_id int references parcels(id) on delete cascade,
  primary key (parcel_id, neighbor_parcel_id)
);

create table if not exists listings (
  id text primary key,                         -- "ej-18512277"
  source text not null check (source in ('emlakjet','kullanici')),
  source_id text not null, url text, title text,
  village_id int references villages(id), category text not null,
  area_m2_listing numeric, price_try bigint, listing_date date,
  tapu text check (tapu in ('mustakil','hisseli')), imar text, ada text, parsel text,
  parcel_id int references parcels(id),
  first_seen date, last_seen date, active bool default true, flags text[] default '{}'
);
create table if not exists listing_snapshots (
  listing_id text references listings(id) on delete cascade, seen_at date not null, price_try bigint, active bool,
  primary key (listing_id, seen_at)
);
create table if not exists listing_events (
  id bigserial primary key, listing_id text references listings(id) on delete cascade,
  type text not null check (type in ('yeni','fiyat_dustu','fiyat_artti','ilandan_kalkti','yeniden_ilana_cikti')),
  at date not null, old_price bigint, new_price bigint
);
create table if not exists village_stats (
  village_id int references villages(id), category text, period text, -- 'yyyy-mm'
  active_count int, median_ppm2 numeric, p25 numeric, p75 numeric, avg_days_on_market numeric, stock_change_pct numeric,
  primary key (village_id, category, period)
);

-- ---------------------------------------------------------------- Kullanıcı katkıları
-- Site sunucusu bu tablolara servis anahtarıyla yazar (src/lib/store.ts). Köyler slug ile tutulur.
create table if not exists sale_reports (      -- isimsiz
  id uuid primary key default gen_random_uuid(), village_slug text not null, parcel_key text,
  price_bucket text not null, area_bucket text not null, year int not null,
  created_at timestamptz default now(), verified bool default false
);
create table if not exists field_answers (
  id uuid primary key default gen_random_uuid(), village_slug text not null, question_key text not null,
  answer text not null check (answer in ('evet','hayir','bilmiyorum')), note text, created_at timestamptz default now()
);
create table if not exists listing_flags (
  id uuid primary key default gen_random_uuid(), listing_id text not null,
  type text not null check (type in ('satildi','fiyat_degisti','hatali','yol_elektrik')), note text,
  created_at timestamptz default now(), resolved bool default false
);
create table if not exists link_checks (
  id uuid primary key default gen_random_uuid(), url text not null, contact_email text, consent bool default false,
  pasted_text text, parsed jsonb, status text default 'bekliyor' check (status in ('bekliyor','islendi')),
  result_listing_id text, created_at timestamptz default now()
);
create table if not exists alerts (
  id uuid primary key default gen_random_uuid(), email text not null, village_slugs text[] default '{}',
  max_price bigint, min_area numeric, max_area numeric, tapu text,
  created_at timestamptz default now(), confirmed bool default false, unsubscribed bool default false
);
create table if not exists subscribers (
  id uuid primary key default gen_random_uuid(), email text unique not null, confirmed bool default false,
  unsubscribed bool default false, source text, created_at timestamptz default now()
);
create table if not exists contact_messages (
  id uuid primary key default gen_random_uuid(), email text not null, message text not null, created_at timestamptz default now()
);
create table if not exists sponsors (              -- varsayılan boş
  id serial primary key, slot text not null, title text, url text, image text,
  active bool default false, starts date, ends date, izne_tabi bool default false
);

-- ---------------------------------------------------------------- Güvenlik (RLS)
-- Ham tablolara anon/authenticated erişim YOK; yalnızca servis anahtarı (RLS'yi atlar).
alter table villages enable row level security;
alter table parcels enable row level security;
alter table parcel_neighbors enable row level security;
alter table listings enable row level security;
alter table listing_snapshots enable row level security;
alter table listing_events enable row level security;
alter table village_stats enable row level security;
alter table sale_reports enable row level security;
alter table field_answers enable row level security;
alter table listing_flags enable row level security;
alter table link_checks enable row level security;
alter table alerts enable row level security;
alter table subscribers enable row level security;
alter table contact_messages enable row level security;
alter table sponsors enable row level security;

-- Herkese açık okumalar yalnızca view'lar üzerinden (kişisel veri içermez)
create or replace view public_listings with (security_invoker = false) as
  select l.id, l.url, l.category, l.area_m2_listing, l.price_try, l.listing_date, l.tapu, l.ada, l.parsel,
         l.first_seen, l.last_seen, l.active, v.slug as village_slug
  from listings l join villages v on v.id = l.village_id where l.active;

create or replace view public_village_stats with (security_invoker = false) as
  select v.slug as village_slug, s.category, s.period, s.active_count, s.median_ppm2, s.p25, s.p75, s.avg_days_on_market, s.stock_change_pct
  from village_stats s join villages v on v.id = s.village_id
  where s.active_count >= 3;

create or replace view public_field_answers_agg with (security_invoker = false) as
  select village_slug, question_key,
         count(*) filter (where answer = 'evet') as evet,
         count(*) filter (where answer = 'hayir') as hayir,
         count(*) filter (where answer = 'bilmiyorum') as bilmiyorum,
         count(*) as toplam
  from field_answers group by village_slug, question_key;

grant select on public_listings, public_village_stats, public_field_answers_agg to anon, authenticated;
