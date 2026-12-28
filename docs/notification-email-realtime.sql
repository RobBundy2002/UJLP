-- Dispatch feed and announcement email immediately after queueing an event.
-- Apply after notification-email-social.sql. Cron remains as a retry and deadline backstop.
begin;

create or replace function public.dispatch_alumni_email_outbox()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    worker_url text;
    worker_secret text;
begin
    -- Deadline reminders are intentionally discovered by the scheduled worker.
    if new.event_type = 'task' then
        return new;
    end if;

    select decrypted_secret into worker_url
    from vault.decrypted_secrets
    where name = 'ujlp_notification_worker_url';

    select decrypted_secret into worker_secret
    from vault.decrypted_secrets
    where name = 'ujlp_notification_worker_secret';

    if nullif(worker_url, '') is null or nullif(worker_secret, '') is null then
        return new;
    end if;

    perform net.http_post(
        url := worker_url,
        headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'Authorization', 'Bearer ' || worker_secret
        ),
        body := '{}'::jsonb,
        timeout_milliseconds := 120000
    );

    return new;
end;
$$;

revoke execute on function public.dispatch_alumni_email_outbox() from public, anon, authenticated;
drop trigger if exists dispatch_alumni_email_outbox on public.alumni_email_outbox;
create trigger dispatch_alumni_email_outbox
after insert on public.alumni_email_outbox
for each row
when (new.event_type in ('announcement', 'post', 'comment', 'like'))
execute function public.dispatch_alumni_email_outbox();

commit;
