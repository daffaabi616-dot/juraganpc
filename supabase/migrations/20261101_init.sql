-- JuraganPC di Supabase
-- Jalankan di Supabase Dashboard > SQL Editor.
-- Aplikasi menyimpan satu snapshot state (komponen, pesanan, pengguna, gudang,
-- pengaturan) di tabel app_state. Akses hanya lewat service role key di server.

create table if not exists public.app_state (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.app_state enable row level security;

-- Tidak ada policy untuk anon/authenticated: browser tidak boleh membaca data toko.
-- Server NestJS memakai SUPABASE_SERVICE_ROLE_KEY yang melewati RLS.

comment on table public.app_state is 'Snapshot state JuraganPC yang disinkronkan API NestJS.';

-- Tabel katalog opsional untuk pencarian SQL langsung di Supabase.
create table if not exists public.catalog_items (
  id text primary key,
  category text not null,
  brand text not null,
  model text not null,
  price integer not null,
  tier text not null,
  stock integer not null default 0,
  specs jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create index if not exists catalog_items_category_idx on public.catalog_items (category);
create index if not exists catalog_items_brand_idx on public.catalog_items (brand);

alter table public.catalog_items enable row level security;

create policy "catalog read for everyone"
  on public.catalog_items for select
  using (true);

-- Isi catalog_items lewat `bun run supabase:sync` setelah kunci diisi.
