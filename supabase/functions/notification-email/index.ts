const origin = 'https://ujlawandpolitics.org';
const secret = Deno.env.get('NOTIFICATION_WORKER_SECRET');
const supabaseUrl = Deno.env.get('SUPABASE_URL');
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const googleClientId = Deno.env.get('GOOGLE_CLIENT_ID');
const googleClientSecret = Deno.env.get('GOOGLE_CLIENT_SECRET');
const gmailOAuthCallbackSecret = Deno.env.get('GMAIL_OAUTH_CALLBACK_SECRET');
const from = Deno.env.get('NOTIFICATION_FROM');

let cachedAccessToken: { value: string; expiresAt: number } | null = null;

async function getGoogleAccessToken() {
    if (cachedAccessToken && cachedAccessToken.expiresAt > Date.now() + 60_000) return cachedAccessToken.value;
    const refreshToken = await rpc('get_gmail_oauth_refresh_token', {});
    if (typeof refreshToken !== 'string' || !refreshToken) throw new Error('Gmail sender is not authorized');
    const response = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            client_id: googleClientId!,
            client_secret: googleClientSecret!,
            refresh_token: refreshToken,
            grant_type: 'refresh_token'
        }),
        signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw new Error('Google OAuth token refresh failed');
    const token = await response.json();
    cachedAccessToken = { value: token.access_token, expiresAt: Date.now() + token.expires_in * 1000 };
    return cachedAccessToken.value;
}

function encodeBase64Url(value: string) {
    const bytes = new TextEncoder().encode(value);
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function rpc(name: string, parameters: Record<string, unknown>) {
    const response = await fetch(`${supabaseUrl}/rest/v1/rpc/${name}`, {
        method: 'POST',
        headers: { apikey: serviceKey!, Authorization: `Bearer ${serviceKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(parameters),
        signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw new Error(`RPC failed: ${response.status}`);
    const content = await response.text();
    return content ? JSON.parse(content) : null;
}

async function send({ recipient, subject, text, idempotencyKey }: {
    recipient: string; subject: string; text: string; idempotencyKey: string;
}) {
    const accessToken = await getGoogleAccessToken();
    const message = [
        `From: ${from}`,
        `To: ${recipient}`,
        `Subject: ${subject}`,
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: 8bit',
        `Message-ID: <${idempotencyKey}@ujlp.org>`,
        '',
        text
    ].join('\r\n');
    const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ raw: encodeBase64Url(message) }),
        signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw new Error(`Gmail API returned ${response.status}`);
}

function notificationMessage(job: Record<string, string | null>, siteOrigin: string) {
    const link = new URL('/alumni', siteOrigin);
    let subject: string;
    let message: string;
    if (job.kind === 'announcement') {
        link.pathname = '/announcements';
        if (job.announcement_id) link.searchParams.set('announcement', job.announcement_id);
        subject = 'New UJLP announcement';
        message = `A new announcement was posted: ${job.announcement_title || 'Open UJLP announcements.'}`;
    } else if (job.kind === 'deadline') {
        link.searchParams.set('view', 'tasks');
        subject = 'Upcoming UJLP deadline';
        message = 'A high-priority task is due soon.';
    } else if (job.kind === 'like') {
        if (job.post_id) link.searchParams.set('post', job.post_id);
        subject = 'Someone liked your UJLP Network post';
        message = 'A member liked your post.';
    } else {
        if (job.post_id) link.searchParams.set('post', job.post_id);
        subject = job.kind === 'mention' ? 'You were mentioned in UJLP Network' : 'New comment on your UJLP Network post';
        message = job.kind === 'mention' ? 'A member mentioned you.' : 'A member commented on your post.';
    }
    const preferences = new URL('/alumni?view=notifications', siteOrigin);
    return { subject, text: `${message}\n\nOpen UJLP Network: ${link}\n\nManage email notifications: ${preferences}` };
}

async function deliverNotifications() {
    const jobs = await rpc('claim_alumni_emails', {});
    let sent = 0;
    for (const job of jobs) {
        let delivered = false;
        try {
            await send({
                recipient: job.email,
                idempotencyKey: `ujlp-notification-${job.id}`,
                ...notificationMessage(job, origin)
            });
            delivered = true;
            sent += 1;
        } catch {
            // A failed send stays eligible for the next attempt.
        }
        await rpc('finish_alumni_email', { message_id: job.id, lease: job.lease_id, sent: delivered })
            .catch(() => console.error('Could not record notification delivery', job.id));
        await new Promise(resolve => setTimeout(resolve, 550));
    }
    return { processed: jobs.length, sent };
}

Deno.serve(async request => {
    if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
    if (gmailOAuthCallbackSecret && request.headers.get('Authorization') === `Bearer ${gmailOAuthCallbackSecret}`) {
        try {
            const payload = await request.json();
            if (payload?.mode !== 'oauth-callback' || typeof payload.refresh_token !== 'string' || !payload.refresh_token) {
                return new Response('Invalid OAuth callback payload.', { status: 400 });
            }
            await rpc('store_gmail_oauth_refresh_token', { p_refresh_token: payload.refresh_token });
            return Response.json({ authorized: true });
        } catch {
            console.error('Could not store Gmail OAuth authorization');
            return new Response('Gmail authorization could not be saved.', { status: 503 });
        }
    }
    if (!secret || secret.length < 32 || request.headers.get('Authorization') !== `Bearer ${secret}`) {
        return new Response(null, { status: 401 });
    }
    if (!supabaseUrl || !serviceKey || !googleClientId || !googleClientSecret || !gmailOAuthCallbackSecret || !from) {
        return new Response('Email delivery is not configured.', { status: 503 });
    }

    try {
        return Response.json(await deliverNotifications());
    } catch {
        console.error('Could not process UJLP notification emails');
        return new Response('Email delivery is unavailable right now.', { status: 503 });
    }
});
