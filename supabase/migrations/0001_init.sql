-- oRIGIN initial schema
-- Apply via `supabase db push` or paste into the Supabase SQL editor.

create extension if not exists "pgcrypto";

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  handle text unique not null check (char_length(handle) between 2 and 24),
  display_name text not null,
  bio text,
  avatar_url text,
  college text,
  resolved_count integer not null default 0,
  correct_count integer not null default 0,
  followers_count integer not null default 0,
  following_count integer not null default 0,
  streak integer not null default 0,
  created_at timestamptz not null default now()
);

create type claim_type as enum ('prediction', 'commitment', 'recommendation');
create type resolution_status as enum (
  'open', 'resolving', 'resolved_true', 'resolved_false',
  'resolved_partial', 'expired', 'cancelled'
);
create type vote_verdict as enum ('true', 'false', 'unclear');

create table public.claims (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  type claim_type not null,
  title text not null check (char_length(title) between 8 and 220),
  body text,
  category text not null,
  evidence_url text,
  resolve_by timestamptz not null,
  status resolution_status not null default 'open',
  votes_true integer not null default 0,
  votes_false integer not null default 0,
  votes_unclear integer not null default 0,
  comments_count integer not null default 0,
  cheers_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index claims_author_idx on public.claims(author_id);
create index claims_resolve_by_idx on public.claims(resolve_by);
create index claims_status_idx on public.claims(status);
create index claims_category_idx on public.claims(category);

create table public.votes (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null references public.claims(id) on delete cascade,
  voter_id uuid not null references public.profiles(id) on delete cascade,
  verdict vote_verdict not null,
  evidence_url text,
  comment text,
  created_at timestamptz not null default now(),
  unique (claim_id, voter_id)
);
create index votes_claim_idx on public.votes(claim_id);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null references public.claims(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index comments_claim_idx on public.comments(claim_id);

create table public.cheers (
  claim_id uuid not null references public.claims(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (claim_id, user_id)
);

create table public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  followee_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);

-- Trigger: auto-create profile on user signup.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
declare
  base_handle text;
  candidate text;
  i int := 0;
begin
  base_handle := lower(regexp_replace(coalesce(new.email, 'user'), '[^a-z0-9]', '', 'g'));
  if char_length(base_handle) < 2 then base_handle := 'user'; end if;
  candidate := substr(base_handle, 1, 20);
  while exists(select 1 from public.profiles where handle = candidate) loop
    i := i + 1;
    candidate := substr(base_handle, 1, 18) || i::text;
  end loop;
  insert into public.profiles (id, handle, display_name)
  values (new.id, candidate, coalesce(new.raw_user_meta_data->>'full_name', candidate));
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- RLS
alter table public.profiles enable row level security;
alter table public.claims enable row level security;
alter table public.votes enable row level security;
alter table public.comments enable row level security;
alter table public.cheers enable row level security;
alter table public.follows enable row level security;

create policy "profiles readable by everyone"
  on public.profiles for select using (true);
create policy "users update own profile"
  on public.profiles for update using (auth.uid() = id);

create policy "claims readable by everyone"
  on public.claims for select using (true);
create policy "users insert own claims"
  on public.claims for insert with check (auth.uid() = author_id);
create policy "users update own claims"
  on public.claims for update using (auth.uid() = author_id);

create policy "votes readable by everyone"
  on public.votes for select using (true);
create policy "users insert own votes"
  on public.votes for insert with check (auth.uid() = voter_id);
create policy "users update own votes"
  on public.votes for update using (auth.uid() = voter_id);
create policy "users delete own votes"
  on public.votes for delete using (auth.uid() = voter_id);

create policy "comments readable by everyone"
  on public.comments for select using (true);
create policy "users insert own comments"
  on public.comments for insert with check (auth.uid() = author_id);
create policy "users delete own comments"
  on public.comments for delete using (auth.uid() = author_id);

create policy "cheers readable by everyone"
  on public.cheers for select using (true);
create policy "users insert own cheers"
  on public.cheers for insert with check (auth.uid() = user_id);
create policy "users delete own cheers"
  on public.cheers for delete using (auth.uid() = user_id);

create policy "follows readable by everyone"
  on public.follows for select using (true);
create policy "users insert own follows"
  on public.follows for insert with check (auth.uid() = follower_id);
create policy "users delete own follows"
  on public.follows for delete using (auth.uid() = follower_id);

-- Counter triggers (cheers / comments / follows / votes)
create or replace function public.bump_cheer() returns trigger language plpgsql as $$
begin
  if (tg_op = 'INSERT') then
    update public.claims set cheers_count = cheers_count + 1 where id = new.claim_id;
  elsif (tg_op = 'DELETE') then
    update public.claims set cheers_count = greatest(0, cheers_count - 1) where id = old.claim_id;
  end if;
  return null;
end $$;
create trigger cheers_count_trg after insert or delete on public.cheers
  for each row execute procedure public.bump_cheer();

create or replace function public.bump_comment() returns trigger language plpgsql as $$
begin
  if (tg_op = 'INSERT') then
    update public.claims set comments_count = comments_count + 1 where id = new.claim_id;
  elsif (tg_op = 'DELETE') then
    update public.claims set comments_count = greatest(0, comments_count - 1) where id = old.claim_id;
  end if;
  return null;
end $$;
create trigger comments_count_trg after insert or delete on public.comments
  for each row execute procedure public.bump_comment();

create or replace function public.bump_follow() returns trigger language plpgsql as $$
begin
  if (tg_op = 'INSERT') then
    update public.profiles set following_count = following_count + 1 where id = new.follower_id;
    update public.profiles set followers_count = followers_count + 1 where id = new.followee_id;
  elsif (tg_op = 'DELETE') then
    update public.profiles set following_count = greatest(0, following_count - 1) where id = old.follower_id;
    update public.profiles set followers_count = greatest(0, followers_count - 1) where id = old.followee_id;
  end if;
  return null;
end $$;
create trigger follows_count_trg after insert or delete on public.follows
  for each row execute procedure public.bump_follow();

create or replace function public.recount_votes(claim uuid) returns void language sql as $$
  update public.claims c set
    votes_true = (select count(*) from public.votes v where v.claim_id = c.id and v.verdict = 'true'),
    votes_false = (select count(*) from public.votes v where v.claim_id = c.id and v.verdict = 'false'),
    votes_unclear = (select count(*) from public.votes v where v.claim_id = c.id and v.verdict = 'unclear'),
    updated_at = now()
  where c.id = claim;
$$;

create or replace function public.bump_vote() returns trigger language plpgsql as $$
begin
  perform public.recount_votes(coalesce(new.claim_id, old.claim_id));
  return null;
end $$;
create trigger votes_count_trg after insert or update or delete on public.votes
  for each row execute procedure public.bump_vote();
