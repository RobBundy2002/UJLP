# UJLP Network email notifications

Members opt in from **UJLP Network → Notifications → Email notifications**. The choices are new UJLP announcements, direct feed mentions, likes on the member’s posts, comments on the member’s posts, and high-priority deadlines. All choices start off. New announcements and feed events are queued when created, with at most one email per recipient per event. Self-authored events are included when the recipient opted in. Announcement edits do not generate another email. A deadline reminder goes to opted-in current members on the day before or the day of a high-priority open task, using the New York calendar date.

Emails go to the confirmed sign-in address. They contain a short notification and a link to the relevant Network page. Feed and comment text stays in the portal. Preferences and the private outbox have database access controls. The worker checks preferences and source availability when it claims a message.

## Enable delivery

1. Apply [notification-email.sql](notification-email.sql) after the [alumni portal schema](alumni-database-setup.md), then apply [notification-email-announcements.sql](notification-email-announcements.sql), [notification-email-social.sql](notification-email-social.sql), and [notification-email-self-events.sql](notification-email-self-events.sql). These migrations add preferences and queue handling for announcements, feed mentions, comments, post likes, and deadlines. They do not send mail.
2. Configure a Google OAuth client for the Gmail account that sends UJLP mail. Enable the Gmail API and grant only the `https://www.googleapis.com/auth/gmail.send` scope. The current OAuth consent app is in Testing, so Google-issued refresh tokens expire after seven days; production use requires completing Google's verification steps for the Gmail scope. Store `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GMAIL_OAUTH_CALLBACK_SECRET`, `NOTIFICATION_FROM` (the authorized Gmail address, currently `ujlawandpolitics@gmail.com`), and `NOTIFICATION_WORKER_SECRET` (a randomly generated secret of at least 32 characters) in Supabase Edge Function secrets. Supabase supplies the backend URL and service-role key to the function. The Gmail API sends as the authorized mailbox; the `From` address must be that mailbox or a configured Gmail send-as alias. Store the OAuth refresh token in Supabase Vault, not in the function secrets or source code.
3. Deploy `supabase functions deploy notification-email`. The function checks its own bearer secret. Use a dedicated scheduler secret and keep it out of browser configuration. To authorize the sender, use Google's OAuth 2.0 Playground with the project's web OAuth client, set the redirect URI to `https://developers.google.com/oauthplayground`, enable **Use your own OAuth credentials**, select offline access and a consent prompt, and request only `https://www.googleapis.com/auth/gmail.send`. Sign in as the configured sender and exchange the authorization code for tokens. Save the refresh token in Supabase **Integrations → Vault → Secrets** with the name `ujlp_gmail_refresh_token`; this is the name read by the function. Do not save a refresh token from the Playground's default client, because that client is not the one configured in the worker.
4. In Supabase Vault, create secrets named `ujlp_notification_worker_url` and `ujlp_notification_worker_secret`. Store the deployed function URL and the same worker secret. Apply [notification-email-realtime.sql](notification-email-realtime.sql) to dispatch newly queued announcements, mentions, comments, and likes immediately through `pg_net`. Keep the Cron job below enabled as a retry and deadline reminder backstop; it is not the primary delivery path.

```sql
select cron.schedule(
    'ujlp-notification-email',
    '*/5 * * * *',
    $job$
    select net.http_post(
        url := (select decrypted_secret from vault.decrypted_secrets where name = 'ujlp_notification_worker_url'),
        headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'ujlp_notification_worker_secret')
        ),
        body := '{}'::jsonb,
        timeout_milliseconds := 120000
    );
    $job$
);
```

To verify the first delivery, opt in with a test member account and post a direct mention from a second account. Confirm the message arrives with an active Network link and turn the preference off to verify subsequent posts remain in-app only. If delivery needs to pause, disable the Cron job. The worker uses an expiring claim lease and a stable message ID on retries. Messages older than 24 hours are skipped. Gmail does not provide the same idempotency-key guarantee as the previous Resend adapter, so a rare retry after Gmail accepted a message but before the queue recorded success could produce a duplicate.

## Local verification

Run `npm run test:notification-email`. It uses temporary Postgres-compatible fixtures and a simulated delivery provider. The browser fixture mode saves preferences locally for UI testing.
