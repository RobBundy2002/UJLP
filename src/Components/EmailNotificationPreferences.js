import React, { useEffect, useState } from 'react';
import { getEmailNotificationPreferences, saveEmailNotificationPreferences } from '../Services/alumniPortalApi';

const choices = [
    ['announcements', 'New UJLP announcements'],
    ['mentions', 'Direct mentions'],
    ['likes', 'Likes on my posts'],
    ['replies', 'Comments on my posts'],
    ['deadlines', 'High-priority task deadlines']
];

export default function EmailNotificationPreferences({ session }) {
    const [preferences, setPreferences] = useState(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [saved, setSaved] = useState(false);

    useEffect(() => {
        let active = true;
        setPreferences(null);
        setError('');
        setSaved(false);
        getEmailNotificationPreferences(session)
            .then(value => { if (active) setPreferences(value); })
            .catch(() => { if (active) setError('Email preferences are unavailable right now.'); });
        return () => { active = false; };
    }, [session]);

    async function save(event) {
        event.preventDefault();
        setSaving(true);
        setError('');
        setSaved(false);
        try {
            await saveEmailNotificationPreferences(session, preferences);
            setSaved(true);
        } catch {
            setError('Could not save your email preferences. Try again.');
        } finally {
            setSaving(false);
        }
    }

    return <details className="alumni-email-preferences">
        <summary>Email notifications</summary>
        <p>Choose what UJLP can send to your sign-in email. Emails link back to UJLP Network.</p>
        {error && <p role="alert">{error}</p>}
        {preferences ? <form onSubmit={save}>
            <fieldset disabled={saving}>
                <legend>Email me about</legend>
                {choices.map(([key, label]) => <label key={key}>
                    <input type="checkbox" checked={preferences[key]} onChange={event => {
                        setPreferences({ ...preferences, [key]: event.target.checked });
                        setSaved(false);
                    }} />
                    {label}
                </label>)}
            </fieldset>
            <button className="alumni-secondary-action" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save email preferences'}</button>
            {saved && <p role="status">Email preferences saved.</p>}
        </form> : !error && <p role="status">Loading email preferences…</p>}
    </details>;
}
