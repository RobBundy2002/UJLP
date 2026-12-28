import React, { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { articles, issues, getIssueLabel } from '../Data/journalData';
import { readBrowserState, useBrowserState } from '../Hooks/useBrowserState';
import Highlight from './Highlight';
import SidePanel from './SidePanel';
import AuthorPanel from './AuthorPanel';

export default function ArticleLibrary({ showTimeline = true }) {
    const results = useRef(null);
    const [params, setParams] = useSearchParams();
    const [stored, setStored] = useBrowserState('ujlp:article-browse', {}, 'sessionStorage');
    const [saved, setSaved] = useBrowserState('ujlp:saved-articles', []);
    const [recent] = useState(() => readBrowserState('ujlp:recent-articles', []));
    const [preview, setPreview] = useState(null);
    const [author, setAuthor] = useState(null);
    const state = params.size ? Object.fromEntries(params) : stored;
    const query = state.q || (state.topic !== 'all' && state.topic) || '';
    const issue = state.issue || 'all';
    const shelf = state.shelf || 'all';
    const bookmarks = Array.isArray(saved) ? saved : [];
    const history = Array.isArray(recent) ? recent : [];
    const suggestions = [...new Set(articles.flatMap(article => [article.category, article.author]))];

    function update(changes) {
        const next = { ...state, q: query, ...changes };
        delete next.topic;
        const clean = Object.fromEntries(Object.entries(next).filter(([, value]) => value && value !== 'all'));
        setStored(clean);
        setParams(clean, { replace: true });
    }
    function viewIssue(issueId) {
        update({ issue: issueId, q: '', shelf: 'all' });
        results.current?.focus({ preventScroll: true });
        results.current?.scrollIntoView({ block: 'start' });
    }
    function toggleSave(path) {
        setSaved(bookmarks.includes(path) ? bookmarks.filter(item => item !== path) : [...bookmarks, path]);
    }
    const visible = articles.filter(article =>
        (issue === 'all' || article.issue === issue)
        && (shelf !== 'saved' || bookmarks.includes(article.pageLink))
        && (shelf !== 'recent' || history.includes(article.pageLink))
        && `${article.title} ${article.author} ${article.category} ${article.excerpt}`.toLowerCase().includes(query.trim().toLowerCase())
    );
    if (shelf === 'recent') visible.sort((a, b) => history.indexOf(a.pageLink) - history.indexOf(b.pageLink));
    else visible.sort((a, b) => b.issue.localeCompare(a.issue) || a.articleNumber - b.articleNumber);

    return <section className="article-library" aria-labelledby="library-title">
        <div className="browse-heading"><div><p className="browse-eyebrow">The archive</p><h2 id="library-title">Explore the journal</h2></div></div>
        <div className="browse-controls">
            <label>Search articles<input type="search" list="archive-search-suggestions" value={query} onChange={event => update({ q: event.target.value })} placeholder="Search titles, authors, or topics" /></label>
            <datalist id="archive-search-suggestions">{suggestions.map(value => <option key={value} value={value} />)}</datalist>
            <label>Issue<select value={issue} onChange={event => update({ issue: event.target.value })}>{issues.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
            <label>Articles<select aria-label="Articles" value={shelf} onChange={event => update({ shelf: event.target.value })}><option value="all">All articles</option><option value="saved">Saved articles</option><option value="recent">Recently viewed</option></select></label>
        </div>
        <p className="browse-count" role="status" ref={results} tabIndex={-1}>{visible.length} article{visible.length === 1 ? '' : 's'}</p>
        <div className="browse-articles browse-grid">
            {visible.map(article => <article className="browse-article" key={article.pageLink}>
                <div className="browse-article-meta"><Link to={`/research/${article.researchSlug}`}><Highlight query={query}>{article.category}</Highlight></Link><span>{getIssueLabel(article.issue)}</span></div>
                <h3>{article.pdfPath ? <a href={article.pdfPath} target="_blank" rel="noopener noreferrer"><Highlight query={query}>{article.title}</Highlight></a> : <Link to={article.pageLink}><Highlight query={query}>{article.title}</Highlight></Link>}</h3>
                <p>By <button className="browse-inline" type="button" onClick={() => setAuthor(article.author)}><Highlight query={query}>{article.author}</Highlight></button> · {article.date}</p>
                <p><Highlight query={query}>{article.excerpt}</Highlight></p>
                <div className="browse-actions">
                    {article.pdfPath ? <a href={article.pdfPath} target="_blank" rel="noopener noreferrer">Read article ↗</a> : <Link to={article.pageLink}>Read article →</Link>}
                    <details className="browse-article-options">
                        <summary aria-label={`More options for ${article.title}`}>More <span aria-hidden="true">···</span></summary>
                        <div>
                            <button type="button" onClick={() => setPreview(article)} aria-label={`Preview ${article.title}`}>Article details</button>
                            <button type="button" aria-pressed={bookmarks.includes(article.pageLink)} onClick={() => toggleSave(article.pageLink)} aria-label={`${bookmarks.includes(article.pageLink) ? 'Unsave' : 'Save'} ${article.title}`}>{bookmarks.includes(article.pageLink) ? 'Saved ✓' : 'Save article'}</button>
                        </div>
                    </details>
                </div>
            </article>)}
        </div>
        {!visible.length && <div className="browse-empty"><p>{shelf === 'saved' ? 'No saved articles match these filters.' : shelf === 'recent' ? 'No recently viewed articles match these filters.' : 'No articles match these filters.'}</p><button type="button" onClick={() => update({ q: '', issue: 'all', shelf: 'all' })}>Show all articles</button></div>}
        {showTimeline && <div className="browse-timeline"><h3>Issues by year</h3>{[...new Set(issues.filter(item => item.id !== 'all').map(item => item.id.split('-')[0]))].sort().reverse().map(year => <details key={year}><summary>{year}</summary>{issues.filter(item => item.id.startsWith(`${year}-`)).map(item => <div key={item.id}><Link to={`/journal/issue/${item.id}`}>{getIssueLabel(item.id)}</Link><span>{item.publicationDate}</span><button type="button" onClick={() => viewIssue(item.id)}>View articles</button></div>)}</details>)}</div>}
        {preview && <SidePanel title="Article details" onClose={() => setPreview(null)}><p className="browse-eyebrow">{preview.category}</p><h3>{preview.title}</h3><p>By {preview.author} · {preview.date}</p><p>{getIssueLabel(preview.issue)} · pp. {preview.pageRange}</p><h4>Abstract</h4><p>{preview.excerpt}</p><div className="browse-actions">{preview.pdfPath ? <a href={preview.pdfPath} target="_blank" rel="noopener noreferrer">Read article ↗</a> : <Link to={preview.pageLink}>Read article →</Link>}<button type="button" aria-pressed={bookmarks.includes(preview.pageLink)} onClick={() => toggleSave(preview.pageLink)}>{bookmarks.includes(preview.pageLink) ? 'Saved ✓' : 'Save article'}</button></div></SidePanel>}
        {author && <AuthorPanel author={author} onClose={() => setAuthor(null)} />}
    </section>;
}
