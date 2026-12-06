-- Deliver opted-in notifications even when the recipient caused the event.
-- Apply after notification-email-realtime.sql.
begin;

create or replace function public.enqueue_alumni_feed_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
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
        select author_user_id into post_author
        from public.alumni_feed_posts
        where id = new.post_id;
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
        where (pref.mentions and m.user_id is not null)
           or (pref.replies and pref.user_id = post_author)
    )
    insert into public.alumni_email_outbox (recipient_id, kind, event_type, event_id, post_id, event_key)
    select user_id, kind, case when is_post then 'post' else 'comment' end, new.id,
           notification_post_id, event_key
    from recipients
    on conflict do nothing;

    return new;
end;
$$;

create or replace function public.enqueue_alumni_post_like_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    post_author uuid;
begin
    if new.user_id is null then return new; end if;

    select author_user_id into post_author
    from public.alumni_feed_posts
    where id = new.post_id;

    if post_author is null then return new; end if;

    insert into public.alumni_email_outbox (recipient_id, kind, event_type, event_id, post_id, event_key)
    select pref.user_id, 'like', 'like', new.user_id, new.post_id,
           'like-' || new.post_id || '-' || new.user_id
    from public.alumni_email_preferences pref
    where pref.user_id = post_author and pref.likes
    on conflict do nothing;

    return new;
end;
$$;

create or replace function public.enqueue_alumni_announcement_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    if new.audience not in ('public', 'portal') then return new; end if;

    insert into public.alumni_email_outbox (
        recipient_id, kind, event_type, event_id, announcement_id, event_key
    )
    select pref.user_id, 'announcement', 'announcement', new.id, new.id, 'announcement-' || new.id
    from public.alumni_email_preferences pref
    where pref.announcements
    on conflict do nothing;

    return new;
end;
$$;

notify pgrst, 'reload schema';
commit;
