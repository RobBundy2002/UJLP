import React, { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import IssueCover from '../Components/IssueCover';
import Portrait from '../Components/Portrait';
import ShareReadingNote from '../Components/ShareReadingNote';
import { issues, articles } from '../Data/journalData';
import { people } from '../Data/people';
import { useBrowserState } from '../Hooks/useBrowserState';
import useJournalSession from '../Hooks/useJournalSession';
import { getFollowing } from '../Services/journalCommunity';
import '../Styling/MyReading.css';

function IssueNotebook({ issue, notes, onChange }) {
    const noteLabel = useId();
    const chapters = articles.filter(article => article.issue === issue.id)
        .sort((left, right) => left.articleNumber - right.articleNumber);
    const [selection, setSelection] = useState(() => chapters.find(article => notes[article.pageLink])?.pageLink || chapters[0]?.pageLink);
    if (!selection) return null;

    return <details className="reading-notebook">
        <summary>Notebook</summary>
        <label>Article
            <select value={selection} onChange={event => setSelection(event.target.value)}>
                {chapters.map(article => <option key={article.pageLink} value={article.pageLink}>{article.title}</option>)}
            </select>
        </label>
        <label><span id={noteLabel}>Your notes</span>
            <textarea aria-labelledby={noteLabel} rows={7} value={notes[selection] || ''} maxLength={20000}
                onChange={event => onChange(selection, event.target.value)} placeholder="Add a note…" />
        </label>
        <p>Saved automatically in this browser.</p>
        <ShareReadingNote key={selection} note={notes[selection] || ''} title={chapters.find(article => article.pageLink === selection).title}
            url={`/journal/issue/${issue.id}?book=1`} />
    </details>;
}

function ReadingShelf({ session, name }) {
    const [library, setLibrary] = useBrowserState(`ujlp:books:${session.user.id}`, {});
    const [following, setFollowing] = useState(null);
    const [error, setError] = useState('');
    useEffect(() => {
        let active = true;
        getFollowing(session).then(value => { if (active) setFollowing(value); }).catch(error => { if (active) setError(error.message); });
        return () => { active = false; };
    }, [session]);

    const shelf = issues.filter(issue => {
        const record = library[issue.id];
        return issue.id !== 'all' && (record?.savedAt || Object.values(record?.notes || {}).some(note => note.trim()));
    });

    function saveNote(issueId, articleLink, note) {
        setLibrary(current => {
            const record = current[issueId];
            return { ...current, [issueId]: { ...record, notes: { ...record?.notes, [articleLink]: note } } };
        });
    }

    return <>
        <header className="reading-room-header"><h1>{name ? `${name}’s Reading Room` : 'Your Reading Room'}</h1></header>
        <section className="reading-room-section" aria-labelledby="my-books-heading">
            <div className="reading-section-heading">
                <h2 id="my-books-heading">My Bookshelf</h2>
                <Link to="/journal">Browse the journal <span aria-hidden="true">↗</span></Link>
            </div>
            {shelf.length ? <div className="personal-bookshelf">{shelf.map(issue => {
                const bookUrl = `/journal/issue/${issue.id}?book=1`;
                return <article className="reading-issue" key={issue.id}>
                    <Link className="personal-issue-book" to={bookUrl} aria-label={`Read Volume ${issue.volume}, Issue ${issue.number}`}><IssueCover issue={issue} /></Link>
                    <div className="reading-issue-details">
                        <h3>{issue.label}</h3>
                        <Link className="reading-room-action" to={bookUrl}>Open issue <span aria-hidden="true">→</span></Link>
                        <IssueNotebook issue={issue} notes={library[issue.id].notes || {}} onChange={(articleLink, note) => saveNote(issue.id, articleLink, note)} />
                    </div>
                </article>;
            })}</div> : <p className="reading-room-empty">Open an issue and select “Save to my bookshelf” to add it here.</p>}
        </section>
        <section className="reading-room-section" aria-labelledby="reading-authors-heading">
            <div className="reading-section-heading"><h2 id="reading-authors-heading">Authors You Follow</h2></div>
            {error && <p className="reading-room-empty" role="alert">{error}</p>}
            {!error && !following && <p className="reading-room-empty" role="status">Loading authors…</p>}
            {following?.length === 0 && <p className="reading-room-empty">Follow an author from their chapter in the book reader to see them here.</p>}
            <div className="reading-author-grid">{following?.map(author => {
                const person = people.find(person => person.name === author);
                const publications = articles.filter(article => article.author === author);
                const profile = publications.find(article => article.authorLink)?.authorLink;
                return <article className="reading-author" key={author}>
                    <div className="reading-author-header">
                        {person?.img && <Portrait src={person.img} name="" />}
                        <h3>{profile ? <Link to={profile}>{author}</Link> : author}</h3>
                    </div>
                    {publications.length > 0 && <ul>{publications.map(article => <li key={article.pageLink}>
                        <Link to={article.pageLink}>{article.title} <span aria-hidden="true">↗</span></Link>
                    </li>)}</ul>}
                </article>;
            })}</div>
        </section>
    </>;
}

export default function MyReading() {
    const { session, name } = useJournalSession();
    return <div className="my-reading-page"><div className="reading-room-inner">
        {session ? <ReadingShelf key={session.user.id} session={session} name={name} /> :
            <header className="reading-room-header">
                <h1>Your Reading Room</h1>
                <p>Sign in to keep a personal bookshelf, take notes, and follow the authors you read.</p>
                <Link className="reading-room-action" to="/alumni/signin" state={{ from: '/my-reading' }}>Sign in <span aria-hidden="true">→</span></Link>
            </header>}
    </div></div>;
}
