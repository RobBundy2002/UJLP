-- Add announcement emails and secure Gmail credential storage.
-- Apply after notification-email.sql. This migration does not send mail.

alter table public.alumni_email_preferences
    add column if not exists announcements boolean not null default false;

alter table public.alumni_email_outbox
    add column if not exists announcement_id uuid references public.public_announcements(id) on delete cascade;

alter table public.alumni_email_outbox
    drop constraint if exists alumni_email_outbox_kind_check;
alter table public.alumni_email_outbox
    add constraint alumni_email_outbox_kind_check
    check (kind in ('announcement', 'mention', 'reply', 'deadline'));

alter table public.alumni_email_outbox
    drop constraint if exists alumni_email_outbox_event_type_check;
alter table public.alumni_email_outbox
    add constraint alumni_email_outbox_event_type_check
    check (event_type in ('announcement', 'post', 'comment', 'task'));

create or replace function public.enqueue_alumni_announcement_email()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
    if new.audience not in ('public', 'portal') then return new; end if;

    insert into public.alumni_email_outbox (
        recipient_id, kind, event_type, event_id, announcement_id, event_key
    )
    select pref.user_id, 'announcement', 'announcement', new.id, new.id, 'announcement-' || new.id
    from public.alumni_email_preferences pref
    where pref.announcements
      and pref.user_id is distinct from new.author_user_id
    on conflict do nothing;

    return new;
end;
$$;
revoke execute on function public.enqueue_alumni_announcement_email() from public, anon, authenticated;
drop trigger if exists queue_alumni_announcement_email on public.public_announcements;
create trigger queue_alumni_announcement_email after insert on public.public_announcements
for each row execute function public.enqueue_alumni_announcement_email();

create or replace function public.store_gmail_oauth_refresh_token(p_refresh_token text)
returns void language plpgsql security definer set search_path = '' as $$
declare
    existing_secret_id uuid;
begin
    if p_refresh_token is null or length(p_refresh_token) < 20 then
        raise exception 'Invalid Gmail refresh token';
    end if;
    select id into existing_secret_id
    from vault.secrets
    where name = 'ujlp_gmail_refresh_token'
    limit 1;
    if existing_secret_id is null then
        perform vault.create_secret(
            p_refresh_token,
            'ujlp_gmail_refresh_token',
            'Refresh token for UJLP member notification email'
        );
    else
        perform vault.update_secret(
            existing_secret_id,
            p_refresh_token,
            'ujlp_gmail_refresh_token',
            'Refresh token for UJLP member notification email'
        );
    end if;
end;
$$;
revoke execute on function public.store_gmail_oauth_refresh_token(text) from public, anon, authenticated;
grant execute on function public.store_gmail_oauth_refresh_token(text) to service_role;

create or replace function public.get_gmail_oauth_refresh_token()
returns text language sql security definer set search_path = '' as $$
    select decrypted_secret
    from vault.decrypted_secrets
    where name = 'ujlp_gmail_refresh_token'
    limit 1;
$$;
revoke execute on function public.get_gmail_oauth_refresh_token() from public, anon, authenticated;
grant execute on function public.get_gmail_oauth_refresh_token() to service_role;

drop function if exists public.claim_alumni_emails();
create function public.claim_alumni_emails()
returns table (
    id uuid,
    lease_id uuid,
    kind text,
    email text,
    post_id uuid,
    due_date date,
    announcement_id uuid,
    announcement_title text
)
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
        select q.id, u.email, q.announcement_id, announcement.title as announcement_title
        from public.alumni_email_outbox q
        join public.alumni_email_preferences pref on pref.user_id = q.recipient_id
        join auth.users u on u.id = q.recipient_id
        left join public.public_announcements announcement
            on q.event_type = 'announcement' and announcement.id = q.event_id
        where q.delivered_at is null and q.next_attempt_at <= now() and q.attempts < 8
          and q.created_at > now() - interval '24 hours'
          and u.email_confirmed_at is not null and nullif(u.email, '') is not null
          and case q.kind
              when 'announcement' then pref.announcements
              when 'mention' then pref.mentions
              when 'reply' then pref.replies
              else pref.deadlines
          end
          and case q.event_type
              when 'announcement' then exists (
                  select 1 from public.public_announcements a
                  where a.id = q.event_id and a.audience in ('public', 'portal')
              )
              when 'post' then exists (select 1 from public.alumni_feed_posts p where p.id = q.event_id)
              when 'comment' then exists (select 1 from public.alumni_feed_comments c where c.id = q.event_id)
              else exists (
                  select 1 from public.alumni_weekly_tasks t
                  where t.id = q.event_id and t.priority = 'high' and t.status = 'open'
                    and t.due_date = q.due_date and t.due_date between local_today and local_today + 1
              )
          end
        order by q.next_attempt_at, q.id
        limit 10
        for update of q skip locked
    )
    update public.alumni_email_outbox q
    set attempts = q.attempts + 1,
        next_attempt_at = now() + interval '5 minutes',
        lease_id = gen_random_uuid()
    from claim
    where q.id = claim.id
    returning q.id, q.lease_id, q.kind, claim.email::text, q.post_id, q.due_date,
        q.announcement_id, claim.announcement_title;
end;
$$;

revoke execute on function public.claim_alumni_emails() from public, anon, authenticated;
grant execute on function public.claim_alumni_emails() to service_role;
notify pgrst, 'reload schema';
