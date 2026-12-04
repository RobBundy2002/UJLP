import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getFollowing, followAuthor, getArticleDiscussion, addDiscussion, deleteDiscussion } from '../Services/journalCommunity';
import { isSupabaseConfigured } from '../Services/alumniApi';

export function FollowAuthor({ author, session, returnTo, measuring = false }) {
    const [following, setFollowing] = useState(false);
    const [loaded, setLoaded] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    useEffect(() => {
        let active = true;
        if (session && !measuring) getFollowing(session).then(authors => { if (active) { setFollowing(authors.includes(author)); setLoaded(true); } }).catch(error => { if (active) setError(error.message); });
        return () => { active = false; };
    }, [author, session, measuring]);
    if (measuring && session) return <div className="book-follow"><button type="button">Follow {author}</button></div>;
    if (!session) return <Link to="/alumni/signin" state={{ from: returnTo }}>Sign in to follow {author}</Link>;
    async function toggle() {
        setBusy(true);
        setError('');
        try { await followAuthor(author, !following, session); setFollowing(value => !value); }
        catch (error) { setError(error.message); }
        finally { setBusy(false); }
    }
    return <div className="book-follow"><button type="button" disabled={busy || !loaded} aria-pressed={following} onClick={toggle}>{following ? 'Following ✓' : `Follow ${author}`}</button>{error && <p role="alert">{error}</p>}</div>;
}

export function BookDiscussion({ article, session, name, returnTo, passage, passageUrl, onPassage, clearPassage }) {
    const [comments, setComments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [body, setBody] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [refresh, setRefresh] = useState(0);
    useEffect(() => {
        let active = true;
        setLoading(true);
        setError('');
        getArticleDiscussion(article.pageLink, session).then(value => { if (active) setComments(value); }).catch(error => { if (active) setError(error.message); }).finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [article.pageLink, session, refresh]);
    async function post(event) {
        event.preventDefault();
        setBusy(true);
        setError('');
        try { const row = await addDiscussion(article.pageLink, body, name, session, passage); setComments(rows => [...rows, row]); setBody(''); clearPassage(); }
        catch (error) { setError(error.message); }
        finally { setBusy(false); }
    }
    async function remove(id) {
        setBusy(true);
        try { await deleteDiscussion(id, article.pageLink, session); setComments(rows => rows.filter(row => row.id !== id)); }
        catch (error) { setError(error.message); }
        finally { setBusy(false); }
    }
    return <div className="book-discussion"><h3>{article.title}</h3>
        {!isSupabaseConfigured && <p className="book-status">Local preview discussion · this browser only.</p>}
        {loading && <p role="status">Loading discussion…</p>}
        {error && <p role="alert">{error} <button type="button" onClick={() => setRefresh(value => value + 1)}>Retry</button></p>}
        {!loading && !error && !comments.length && <p>No comments yet. Start the conversation.</p>}
        {comments.map(comment => <article key={comment.id}><strong>{comment.display_name}</strong><time dateTime={comment.created_at}>{new Date(comment.created_at).toLocaleDateString()}</time><p>{comment.body}</p>{comment.passage && <a href={passageUrl(comment.passage)} onClick={event => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            onPassage(comment.passage);
        }}>Jump to passage</a>}{comment.user_id === session?.user?.id && <button disabled={busy} type="button" onClick={() => remove(comment.id)}>Delete my comment</button>}</article>)}
        {session ? <form onSubmit={post}>
            {passage && <p className="book-status">This comment will link to the selected passage. <button type="button" onClick={clearPassage}>Remove link</button></p>}
            <label>Your comment<textarea value={body} onChange={event => setBody(event.target.value)} maxLength={2000} rows={4} required /></label><button disabled={busy || loading || Boolean(error)} type="submit">{busy ? 'Posting…' : 'Post comment'}</button></form> : <Link to="/alumni/signin" state={{ from: returnTo }}>Sign in to join the discussion</Link>}
    </div>;
}
