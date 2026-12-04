-- Run in Supabase SQL Editor. Existing account/profile access is unchanged.
begin;
create table if not exists public.journal_follows (
    user_id uuid not null references auth.users(id) on delete cascade,
    author text not null check (author in ('Derek Tsai', 'Shelby Eliasek')),
    created_at timestamptz not null default now(),
    primary key (user_id, author)
);
create table if not exists public.journal_discussion (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    article text not null check (article in ('/unequalopportunity', '/schoolhousesecrets')),
    display_name text not null check (length(trim(display_name)) between 1 and 100),
    body text not null check (length(trim(body)) between 1 and 2000),
    created_at timestamptz not null default now()
);
alter table public.journal_discussion add column if not exists passage text
    check (length(passage) <= 180 and passage ~ '^[a-z0-9-]+$' and starts_with(passage, substring(article from 2) || '-'));
create index if not exists journal_discussion_article_time on public.journal_discussion(article, created_at);
alter table public.journal_follows enable row level security;
alter table public.journal_discussion enable row level security;
revoke all on public.journal_follows, public.journal_discussion from anon, authenticated;
grant select, insert, delete on public.journal_follows to authenticated;
grant select on public.journal_discussion to anon, authenticated;
grant insert, delete on public.journal_discussion to authenticated;
drop policy if exists follows_own_read on public.journal_follows;
create policy follows_own_read on public.journal_follows for select to authenticated using (user_id = auth.uid());
drop policy if exists follows_own_add on public.journal_follows;
create policy follows_own_add on public.journal_follows for insert to authenticated with check (user_id = auth.uid());
drop policy if exists follows_own_remove on public.journal_follows;
create policy follows_own_remove on public.journal_follows for delete to authenticated using (user_id = auth.uid());
drop policy if exists discussion_public_read on public.journal_discussion;
create policy discussion_public_read on public.journal_discussion for select to anon, authenticated using (true);
drop policy if exists discussion_own_add on public.journal_discussion;
create policy discussion_own_add on public.journal_discussion for insert to authenticated with check (user_id = auth.uid());
drop policy if exists discussion_own_remove on public.journal_discussion;
create policy discussion_own_remove on public.journal_discussion for delete to authenticated using (user_id = auth.uid() or public.is_alumni_directory_admin());
-- DELETE policies enforce ownership; no UPDATE grant permits changing ownership or timestamps.
notify pgrst, 'reload schema';
commit;
