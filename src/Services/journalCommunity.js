import { isSupabaseConfigured } from './alumniApi';

const base = process.env.REACT_APP_SUPABASE_URL;
const apiKey = process.env.REACT_APP_SUPABASE_ANON_KEY;

async function request(path, session, options = {}) {
    const response = await fetch(`${base}/rest/v1/${path}`, {
        ...options,
        headers: { apikey: apiKey, Authorization: `Bearer ${session?.access_token || apiKey}`, 'Content-Type': 'application/json', ...options.headers }
    });
    const value = await response.json().catch(() => null);
    if (!response.ok) throw new Error(value?.code === '42P01' || value?.code === 'PGRST205'
        ? 'Journal discussions and follows are awaiting the database update.'
        : 'Could not connect to the journal community. Try again.');
    return value;
}

const localRead = key => { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; } };
function requireSession(session) {
    if (!session?.user?.id) throw new Error('Sign in to participate.');
}

export async function getFollowing(session) {
    requireSession(session);
    if (!isSupabaseConfigured) return localRead(`ujlp:following:${session.user.id}`);
    return (await request(`journal_follows?select=author&user_id=eq.${encodeURIComponent(session.user.id)}`, session)).map(row => row.author);
}

export async function followAuthor(author, following, session) {
    requireSession(session);
    if (!isSupabaseConfigured) {
        const key = `ujlp:following:${session.user.id}`;
        const authors = localRead(key).filter(item => item !== author);
        localStorage.setItem(key, JSON.stringify(following ? [...authors, author] : authors));
        return;
    }
    const path = following ? 'journal_follows' : `journal_follows?author=eq.${encodeURIComponent(author)}&user_id=eq.${encodeURIComponent(session.user.id)}`;
    await request(path, session, { method: following ? 'POST' : 'DELETE', headers: { Prefer: 'resolution=ignore-duplicates' }, ...(following ? { body: JSON.stringify({ user_id: session.user.id, author }) } : {}) });
}

export async function getArticleDiscussion(article, session) {
    if (!isSupabaseConfigured) return localRead(`ujlp:discussion:${article}`);
    return request(`journal_discussion?select=*&article=eq.${encodeURIComponent(article)}&order=created_at.asc&limit=200`, session);
}

export async function addDiscussion(article, body, name, session, passage) {
    requireSession(session);
    const text = body.trim();
    if (!text || text.length > 2000) throw new Error('Write a comment of 1–2,000 characters.');
    const row = { article, body: text, display_name: name || 'Journal reader', user_id: session.user.id, ...(passage ? { passage } : {}) };
    if (!isSupabaseConfigured) {
        const saved = { ...row, id: crypto.randomUUID(), created_at: new Date().toISOString() };
        const key = `ujlp:discussion:${article}`;
        localStorage.setItem(key, JSON.stringify([...localRead(key), saved]));
        return saved;
    }
    return (await request('journal_discussion', session, { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(row) }))[0];
}

export async function deleteDiscussion(id, article, session) {
    requireSession(session);
    if (!isSupabaseConfigured) {
        const key = `ujlp:discussion:${article}`;
        localStorage.setItem(key, JSON.stringify(localRead(key).filter(row => row.id !== id || row.user_id !== session.user.id)));
        return;
    }
    await request(`journal_discussion?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(session.user.id)}`, session, { method: 'DELETE' });
}
