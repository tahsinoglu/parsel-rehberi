-- Gönüllü köy bilirkişileri ve ilan kartı alanları

create table if not exists experts (
  id uuid primary key default gen_random_uuid(),
  village_slug text not null,
  name text not null,              -- sitede görünen kısaltma: "Ahmet Y."
  full_name text,                  -- yalnızca yönetici görür
  phone text not null,             -- yalnızca uyarıyı onaylayan ziyaretçiye, tek tek gösterilir
  whatsapp bool default false,
  relation text not null,
  topics text[] default '{}',
  available text,
  note text,
  pledge bool not null default false,   -- emlakçılık yapmama taahhüdü
  consent bool not null default false,  -- açık rıza
  status text not null default 'bekliyor' check (status in ('bekliyor','onayli','reddedildi','askida')),
  created_at timestamptz default now()
);
create index if not exists experts_village on experts (village_slug, status);

create table if not exists expert_complaints (
  id uuid primary key default gen_random_uuid(),
  expert_id uuid references experts(id) on delete cascade,
  reason text not null check (reason in ('emlakcilik','ucret','ulasilamadi','yaniltici','kaba','diger')),
  note text, resolved bool default false, created_at timestamptz default now()
);
create table if not exists expert_reveals (
  id uuid primary key default gen_random_uuid(),
  expert_id uuid references experts(id) on delete cascade, created_at timestamptz default now()
);
create table if not exists expert_votes (
  id uuid primary key default gen_random_uuid(),
  expert_id uuid references experts(id) on delete cascade, created_at timestamptz default now()
);

alter table experts enable row level security;
alter table expert_complaints enable row level security;
alter table expert_reveals enable row level security;
alter table expert_votes enable row level security;

-- İlan kartı alanları
alter table listings add column if not exists features text[] default '{}';
alter table listings add column if not exists labels text[] default '{}';
alter table listings add column if not exists kimden text check (kimden in ('emlakci','sahibi'));
