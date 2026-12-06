export function notificationMessage(job, origin) {
    const link = new URL('/alumni', origin);
    let subject;
    let message;
    if (job.kind === 'announcement') {
        link.pathname = '/announcements';
        if (job.announcement_id) link.searchParams.set('announcement', job.announcement_id);
        subject = 'New UJLP announcement';
        message = `A new announcement was posted: ${job.announcement_title || 'Open UJLP announcements.'}`;
    } else if (job.kind === 'deadline') {
        link.searchParams.set('view', 'tasks');
        subject = 'Upcoming UJLP deadline';
        message = 'A high-priority task is due soon.';
    } else {
        link.searchParams.set('post', job.post_id);
        subject = job.kind === 'mention' ? 'You were mentioned in UJLP Network' : 'Your UJLP Network post has a reply';
        message = job.kind === 'mention' ? 'A member mentioned you.' : 'A member replied to your post.';
    }
    const preferences = new URL('/alumni?view=notifications', origin);
    return { subject, text: `${message}\n\nOpen UJLP Network: ${link}\n\nManage email notifications: ${preferences}` };
}

export async function deliverNotifications({ rpc, send, pause, origin }) {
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
        // Keep processing other recipients if recording an outcome fails. The lease
        // expires and retries use the same provider idempotency key.
        await rpc('finish_alumni_email', { message_id: job.id, lease: job.lease_id, sent: delivered })
            .catch(() => console.error('Could not record notification delivery', job.id));
        await pause();
    }
    return { processed: jobs.length, sent };
}
