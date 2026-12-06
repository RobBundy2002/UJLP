-- Apply after the alumni portal schema. Applying this file does not send mail.
begin;

create table if not exists public.alumni_email_preferences (
    user_id uuid primary key references auth.users(id) on delete cascade,
    mentions boolean not null default false,
    replies boolean not null default false,
    deadlines boolean not null default false
);
alter table public.alumni_email_preferences enable row level security;
revoke all on public.alumni_email_preferences from public, anon, authenticated;
grant select, insert, update on public.alumni_email_preferences to authenticated;
drop policy if exists own_email_preferences on public.alumni_email_preferences;
create policy own_email_preferences on public.alumni_email_preferences
    for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create table if not exists public.alumni_email_outbox (
    id uuid primary key default gen_random_uuid(),
    recipient_id uuid not null references auth.users(id) on delete cascade,
    kind text not null check (kind in ('mention', 'reply', 'deadline')),
    event_type text not null check (event_type in ('post', 'comment', 'task')),
    event_id uuid not null,
    post_id uuid,
    due_date date,
    event_key text not null,
    created_at timestamptz not null default now(),
    next_attempt_at timestamptz not null default now(),
    attempts integer not null default 0,
    delivered_at timestamptz,
    lease_id uuid,
    unique (recipient_id, event_key)
);
alter table public.alumni_email_outbox enable row level security;
revoke all on public.alumni_email_outbox from public, anon, authenticated;
create index if not exists alumni_email_pending on public.alumni_email_outbox (next_attempt_at)
    where delivered_at is null;

create or replace function public.enqueue_alumni_feed_email()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
    is_post boolean := tg_table_name = 'alumni_feed_posts';
    notification_post_id uuid;
    post_author uuid;
    source_text text;
    event_key text;
begin
    if new.author_user_id is null then return new; end if;
    if is_post then
        notification_post_id := new.id;
        source_text := new.body || ' ' || array_to_string(new.tags, ' ');
        event_key := 'post-' || new.id;
    else
        notification_post_id := new.post_id;
        source_text := new.body;
        event_key := 'comment-' || new.id;
        select author_user_id into post_author from public.alumni_feed_posts where id = new.post_id;
    end if;

    with handles as (
        select distinct lower(regexp_replace(match[1], '[^a-zA-Z0-9]', '', 'g')) as handle
        from regexp_matches(source_text, '@([a-zA-Z0-9._-]+)', 'g') as match
    ), profiles as (
        select p.user_id, lower(regexp_replace(p.full_name, '[^a-zA-Z0-9]', '', 'g')) as handle
        from public.alumni_profiles p
        where p.directory_visible
    ), mentions as (
        select min(p.user_id::text)::uuid as user_id
        from profiles p join handles h using (handle)
        where h.handle <> ''
        group by p.handle having count(*) = 1
    ), recipients as (
        select pref.user_id,
               case when pref.mentions and m.user_id is not null then 'mention' else 'reply' end as kind
        from public.alumni_email_preferences pref
        left join mentions m on m.user_id = pref.user_id
        where pref.user_id is distinct from new.author_user_id
          and ((pref.mentions and m.user_id is not null) or (pref.replies and pref.user_id = post_author))
    )
    insert into public.alumni_email_outbox (recipient_id, kind, event_type, event_id, post_id, event_key)
    select user_id, kind, case when is_post then 'post' else 'comment' end, new.id, notification_post_id, event_key
    from recipients on conflict do nothing;
    return new;
end;
$$;
revoke execute on function public.enqueue_alumni_feed_email() from public, anon, authenticated;
drop trigger if exists queue_alumni_post_email on public.alumni_feed_posts;
create trigger queue_alumni_post_email after insert on public.alumni_feed_posts
for each row execute function public.enqueue_alumni_feed_email();
drop trigger if exists queue_alumni_comment_email on public.alumni_feed_comments;
create trigger queue_alumni_comment_email after insert on public.alumni_feed_comments
for each row execute function public.enqueue_alumni_feed_email();

create or replace function public.claim_alumni_emails()
returns table (id uuid, lease_id uuid, kind text, email text, post_id uuid, due_date date)
language plpgsql security definer set search_path = '' as $$
declare
    local_today date := (now() at time zone 'America/New_York')::date;
begin
    insert into public.alumni_email_outbox (recipient_id, kind, event_type, event_id, due_date, event_key)
    select pref.user_id, 'deadline', 'task', task.id, task.due_date, 'task-' || task.id || '-' || task.due_date
    from public.alumni_weekly_tasks task
    join public.alumni_email_preferences pref on pref.deadlines
    join public.alumni_profiles profile on profile.user_id = pref.user_id and profile.status = 'current'
    where task.priority = 'high' and task.status = 'open'
      and task.due_date between local_today and local_today + 1
    on conflict do nothing;

    return query
    with claim as (
        select q.id, u.email
        from public.alumni_email_outbox q
        join public.alumni_email_preferences pref on pref.user_id = q.recipient_id
        join auth.users u on u.id = q.recipient_id
        where q.delivered_at is null and q.next_attempt_at <= now() and q.attempts < 8
          and q.created_at > now() - interval '24 hours'
          and u.email_confirmed_at is not null and nullif(u.email, '') is not null
          and case q.kind when 'mention' then pref.mentions when 'reply' then pref.replies else pref.deadlines end
          and case q.event_type
              when 'post' then exists (select 1 from public.alumni_feed_posts p where p.id = q.event_id)
              when 'comment' then exists (select 1 from public.alumni_feed_comments c where c.id = q.event_id)
              else exists (select 1 from public.alumni_weekly_tasks t where t.id = q.event_id
                           and t.priority = 'high' and t.status = 'open' and t.due_date = q.due_date
                           and t.due_date between local_today and local_today + 1)
          end
        order by q.next_attempt_at, q.id
        limit 10
        for update of q skip locked
    )
    update public.alumni_email_outbox q
    set attempts = q.attempts + 1, next_attempt_at = now() + interval '5 minutes', lease_id = gen_random_uuid()
    from claim where q.id = claim.id
    returning q.id, q.lease_id, q.kind, claim.email::text, q.post_id, q.due_date;
end;
$$;

create or replace function public.finish_alumni_email(message_id uuid, lease uuid, sent boolean)
returns void language sql security definer set search_path = '' as $$
    update public.alumni_email_outbox
    set delivered_at = case when sent then now() else null end,
        next_attempt_at = now() + interval '5 minutes' * attempts,
        lease_id = null
    where id = message_id and lease_id = lease and delivered_at is null;
$$;

revoke execute on function public.claim_alumni_emails() from public, anon, authenticated;
revoke execute on function public.finish_alumni_email(uuid, uuid, boolean) from public, anon, authenticated;
grant execute on function public.claim_alumni_emails() to service_role;
grant execute on function public.finish_alumni_email(uuid, uuid, boolean) to service_role;
notify pgrst, 'reload schema';
commit;
