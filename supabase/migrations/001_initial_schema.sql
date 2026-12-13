-- Kişisel Kütüphanem — Başlangıç PostgreSQL Şeması ve Güvenlik Politikaları (RLS)
-- Bu dosyayı Supabase SQL Editor içine yapıştırıp çalıştırabilirsiniz.

create extension if not exists "pgcrypto";

-- Ortak updated_at tetikleyici fonksiyonu
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Kullanıcı Profilleri (auth.users ile bire bir)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  preferred_locale text not null default 'tr',
  is_library_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Yeni kayıt olan kullanıcı için otomatik profil oluşturma
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, split_part(coalesce(new.email, ''), '@', 1))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Yazarlar, Yayınevleri ve Kategoriler (kullanıcıya özel referans tabloları)
create table if not exists public.authors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.publishers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

-- 3. Fiziksel Raflar (Oda / Kitaplık / Raf)
create table if not exists public.shelves (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  room text not null,
  bookcase text not null,
  shelf_name text not null,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Kitaplar (Bibliyografik Kayıt)
create table if not exists public.books (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  author text not null,
  author_id uuid references public.authors (id) on delete set null,
  publisher text,
  publisher_id uuid references public.publishers (id) on delete set null,
  category text,
  category_id uuid references public.categories (id) on delete set null,
  tags text[] not null default '{}',
  publish_year integer check (publish_year is null or (publish_year >= 1450 and publish_year <= 2100)),
  page_count integer check (page_count is null or page_count >= 1),
  isbn text,
  shelf text,
  shelf_id text references public.shelves (id) on delete set null,
  edition text,
  cover_url text,
  cover_tone text not null default '#8c3b2b',
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Fiziksel Kitap Kopyaları (Aynı kitabın farklı baskı ve kopyaları)
create table if not exists public.book_copies (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  book_id text not null references public.books (id) on delete cascade,
  shelf_id text references public.shelves (id) on delete set null,
  shelf_label text,
  edition text,
  note text,
  created_at timestamptz not null default now()
);

-- 6. Okuma Durumları ve Değerlendirmeler
create table if not exists public.reading_statuses (
  book_id text primary key references public.books (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  status text check (status in ('to-read', 'reading', 'completed', 'abandoned')),
  current_page integer check (current_page is null or current_page >= 0),
  start_date date,
  end_date date,
  updated_at timestamptz not null default now()
);

create table if not exists public.ratings (
  book_id text primary key references public.books (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  review text,
  updated_at timestamptz not null default now()
);

create table if not exists public.reading_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  book_id text not null references public.books (id) on delete cascade,
  pages_read integer not null check (pages_read >= 0),
  session_date date not null default current_date,
  duration_minutes integer check (duration_minutes is null or duration_minutes >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.reading_goals (
  user_id uuid not null references auth.users (id) on delete cascade,
  year integer not null,
  target_books integer not null check (target_books >= 1),
  updated_at timestamptz not null default now(),
  primary key (user_id, year)
);

-- 7. Notlar ve Alıntılar
create table if not exists public.notes (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  book_id text not null references public.books (id) on delete cascade,
  content text not null,
  page_number integer check (page_number is null or page_number >= 1),
  category text,
  thought text,
  is_favorite boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.quotes (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  book_id text not null references public.books (id) on delete cascade,
  content text not null,
  page_number integer check (page_number is null or page_number >= 1),
  category text,
  thought text,
  is_favorite boolean not null default false,
  created_at timestamptz not null default now()
);

-- 8. İstek Listesi, Arkadaşlar, Paylaşımlar ve Senkronizasyon Kuyruğu (Aşama 6 & 7 hazırlığı)
create table if not exists public.wishlist (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  author text not null,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  estimated_price numeric(10, 2),
  is_purchased boolean not null default false,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.friends (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  friend_user_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'blocked')),
  created_at timestamptz not null default now(),
  unique (user_id, friend_user_id)
);

create table if not exists public.shares (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  shared_with_user_id uuid not null references auth.users (id) on delete cascade,
  book_id text not null references public.books (id) on delete cascade,
  include_notes boolean not null default false,
  created_at timestamptz not null default now(),
  unique (owner_id, shared_with_user_id, book_id)
);

create table if not exists public.sync_queue (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  entity_type text not null,
  entity_id text not null,
  operation text not null check (operation in ('upsert', 'delete')),
  payload jsonb,
  created_at timestamptz not null default now()
);

-- İndeksler
create index if not exists idx_shelves_user on public.shelves (user_id);
create index if not exists idx_books_user on public.books (user_id);
create index if not exists idx_books_isbn on public.books (user_id, isbn);
create index if not exists idx_book_copies_book on public.book_copies (book_id);
create index if not exists idx_notes_book on public.notes (user_id, book_id);
create index if not exists idx_quotes_book on public.quotes (user_id, book_id);
create index if not exists idx_shares_recipient on public.shares (shared_with_user_id);

-- Güncelleme zamanı tetikleyicileri
drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_shelves_updated_at on public.shelves;
create trigger trg_shelves_updated_at before update on public.shelves
  for each row execute function public.set_updated_at();

drop trigger if exists trg_books_updated_at on public.books;
create trigger trg_books_updated_at before update on public.books
  for each row execute function public.set_updated_at();

-- Satır Düzeyinde Güvenlik (RLS): Tüm veriler varsayılan olarak gizlidir
alter table public.profiles enable row level security;
alter table public.authors enable row level security;
alter table public.publishers enable row level security;
alter table public.categories enable row level security;
alter table public.shelves enable row level security;
alter table public.books enable row level security;
alter table public.book_copies enable row level security;
alter table public.reading_statuses enable row level security;
alter table public.ratings enable row level security;
alter table public.reading_sessions enable row level security;
alter table public.reading_goals enable row level security;
alter table public.notes enable row level security;
alter table public.quotes enable row level security;
alter table public.wishlist enable row level security;
alter table public.friends enable row level security;
alter table public.shares enable row level security;
alter table public.sync_queue enable row level security;

-- Kullanıcı yalnızca kendi verilerine erişebilir
create policy "profiles_own" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "authors_own" on public.authors
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "publishers_own" on public.publishers
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "categories_own" on public.categories
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "shelves_own" on public.shelves
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "books_own" on public.books
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "books_shared_read" on public.books
  for select using (
    exists (
      select 1 from public.shares s
      where s.book_id = books.id and s.shared_with_user_id = auth.uid()
    )
  );

create policy "book_copies_own" on public.book_copies
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "reading_statuses_own" on public.reading_statuses
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "ratings_own" on public.ratings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "reading_sessions_own" on public.reading_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "reading_goals_own" on public.reading_goals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "notes_own" on public.notes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "quotes_own" on public.quotes
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "wishlist_own" on public.wishlist
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "friends_own" on public.friends
  for all using (auth.uid() = user_id or auth.uid() = friend_user_id)
  with check (auth.uid() = user_id);

create policy "shares_owner" on public.shares
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

create policy "shares_recipient_read" on public.shares
  for select using (auth.uid() = shared_with_user_id);

create policy "sync_queue_own" on public.sync_queue
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 9. Kitap Kapakları için Bulut Depolama Alanı (Supabase Storage)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'book-covers',
  'book-covers',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create policy "book_covers_public_read" on storage.objects
  for select using (bucket_id = 'book-covers');

create policy "book_covers_user_upload" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'book-covers'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "book_covers_user_update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'book-covers'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "book_covers_user_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'book-covers'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- 10. Giriş yapmış kullanıcılar için tablo ve sıra erişim yetkileri (RLS ile korunur)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;

alter default privileges in schema public
  grant usage, select on sequences to authenticated;
