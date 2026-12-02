-- Kullanıcılar, takip, bildirim, köy sohbeti, elle eklenen ilanlar, duyurular

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  name text,
  role text not null default 'kullanici' check (role in ('kullanici','admin')),
  notify text not null default 'haftalik' check (notify in ('aninda','haftalik','kapali')),
  created_at timestamptz default now()
);
create table if not exists follows (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  target text not null,               -- 'koy:nasuhlar' | 'parsel:144624-111-2'
  created_at timestamptz default now(),
  unique (user_id, target)
);
create index if not exists follows_target on follows (target);
create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  type text not null, title text not null, body text, url text,
  read bool default false, emailed bool default false, created_at timestamptz default now()
);
create index if not exists notifications_user on notifications (user_id, read);

create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  village_slug text not null,
  user_id uuid references users(id) on delete set null,
  author text not null,
  is_expert bool default false,
  kind text not null default 'soru' check (kind in ('soru','bilgi','uyari')),
  body text not null,
  parent_id uuid references posts(id) on delete cascade,
  status text not null default 'yayinda' check (status in ('yayinda','gizli')),
  created_at timestamptz default now()
);
create index if not exists posts_village on posts (village_slug, status);
create table if not exists post_votes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references posts(id) on delete cascade, user_id uuid references users(id) on delete cascade,
  created_at timestamptz default now(), unique (post_id, user_id)
);
create table if not exists post_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references posts(id) on delete cascade, reason text, resolved bool default false, created_at timestamptz default now()
);

create table if not exists manual_listings (
  id uuid primary key default gen_random_uuid(),
  village_slug text not null, category text not null default 'tarla', title text, url text,
  price_try bigint not null, area_m2 numeric not null, ada text, parsel text, tapu text, imar text, listing_date date,
  kimden text, takas bool default false, features text[] default '{}', source text, status text default 'yayinda',
  added_by uuid references users(id), created_at timestamptz default now()
);
create table if not exists announcements (
  id uuid primary key default gen_random_uuid(),
  village_slug text not null, title text not null, body text, recipients int default 0, created_at timestamptz default now()
);

alter table experts add column if not exists user_id uuid references users(id) on delete set null;
alter table experts add column if not exists paused bool default false;

alter table users enable row level security;
alter table follows enable row level security;
alter table notifications enable row level security;
alter table posts enable row level security;
alter table post_votes enable row level security;
alter table post_reports enable row level security;
alter table manual_listings enable row level security;
alter table announcements enable row level security;
