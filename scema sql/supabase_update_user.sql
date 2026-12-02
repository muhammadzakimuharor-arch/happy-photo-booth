-- =====================================================================
-- SQL UPDATE UNTUK FITUR USER & DASHBOARD USER (AMAN DIJALANKAN LANGSUNG)
-- =====================================================================
-- Jalankan file ini di tab baru SQL Editor Supabase.
-- File ini hanya menambahkan:
--   1. Policy INSERT pada public.admin (jika belum sempat dijalankan)
--   2. Tabel baru `public.pengguna` (akun User / Pelanggan + akun demo user/user123)
--   3. Tabel baru `public.pesanan_booth` (riwayat pilihan & sesi foto User)
-- =====================================================================

grant usage on schema public to anon, authenticated;

-- 1. Pastikan public.admin mengizinkan register / baca
grant select, insert on table public.admin to anon, authenticated;
grant usage, select on sequence public.admin_id_seq to anon, authenticated;

drop policy if exists "Admin dapat mendaftar akun baru" on public.admin;
create policy "Admin dapat mendaftar akun baru"
  on public.admin
  for insert
  to anon, authenticated
  with check (
    char_length(trim(username)) >= 3
    and char_length(password) >= 6
  );

-- 2. Tabel baru `public.pengguna` (untuk akun User / Pelanggan)
create table if not exists public.pengguna (
  id bigint generated always as identity primary key,
  username text not null unique,
  nama_lengkap text not null default 'Pelanggan',
  password text not null,
  created_at timestamptz not null default now()
);

alter table public.pengguna enable row level security;

grant select, insert on table public.pengguna to anon, authenticated;
grant usage, select on sequence public.pengguna_id_seq to anon, authenticated;

drop policy if exists "Pengguna dapat dibaca untuk login" on public.pengguna;
create policy "Pengguna dapat dibaca untuk login"
  on public.pengguna for select to anon, authenticated using (true);

drop policy if exists "Pengguna dapat mendaftar akun baru" on public.pengguna;
create policy "Pengguna dapat mendaftar akun baru"
  on public.pengguna
  for insert
  to anon, authenticated
  with check (
    char_length(trim(username)) >= 3
    and char_length(password) >= 6
  );

-- Akun demo User: username = user, password = user123
insert into public.pengguna (username, nama_lengkap, password)
values ('user', 'Pelanggan Studio', 'user123')
on conflict (username) do nothing;

-- 3. Tabel baru `public.pesanan_booth` (riwayat pilihan bingkai & cetak foto user)
create table if not exists public.pesanan_booth (
  id bigint generated always as identity primary key,
  pengguna_id bigint not null references public.pengguna(id) on delete cascade,
  bingkai_id bigint references public.bingkai(id) on delete set null,
  nama_sesi text not null,
  jumlah_cetak integer not null default 1 check (jumlah_cetak >= 1 and jumlah_cetak <= 20),
  total_harga numeric(12, 0) not null default 0 check (total_harga >= 0),
  catatan text not null default '',
  status text not null default 'Tersimpan' check (status in ('Tersimpan', 'Diproses', 'Selesai')),
  created_at timestamptz not null default now()
);

create index if not exists pesanan_booth_pengguna_id_idx on public.pesanan_booth (pengguna_id);
create index if not exists pesanan_booth_bingkai_id_idx on public.pesanan_booth (bingkai_id);

alter table public.pesanan_booth enable row level security;

grant select, insert, update, delete on table public.pesanan_booth to anon, authenticated;
grant usage, select on sequence public.pesanan_booth_id_seq to anon, authenticated;

drop policy if exists "Pesanan booth dapat dibaca" on public.pesanan_booth;
create policy "Pesanan booth dapat dibaca"
  on public.pesanan_booth for select to anon, authenticated using (true);

drop policy if exists "Pesanan booth dapat ditambah" on public.pesanan_booth;
create policy "Pesanan booth dapat ditambah"
  on public.pesanan_booth for insert to anon, authenticated with check (true);

drop policy if exists "Pesanan booth dapat diubah" on public.pesanan_booth;
create policy "Pesanan booth dapat diubah"
  on public.pesanan_booth for update to anon, authenticated using (true) with check (true);

drop policy if exists "Pesanan booth dapat dihapus" on public.pesanan_booth;
create policy "Pesanan booth dapat dihapus"
  on public.pesanan_booth for delete to anon, authenticated using (true);
