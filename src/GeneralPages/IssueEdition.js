import React from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import IssueBook from '../Components/IssueBook';
import IssueCover from '../Components/IssueCover';
import useJournalSession from '../Hooks/useJournalSession';
import useNarrowReader from '../Hooks/useNarrowReader';
import ParticleBackground from '../Components/ParticleBackground';
import { articles, issues } from '../Data/journalData';
import '../Styling/EditorialPages.css';
import '../Styling/Home.css';
import '../Styling/IssueLanding.css';

function MastheadEntry({ name, profile, article }) {
    return (
        <li>
            <span className="issue-masthead-name">{profile ? <Link to={profile}>{name}</Link> : name}</span>
            {article && (article.pdfPath ? (
                <a className="issue-masthead-article" href={article.pdfPath} target="_blank" rel="noopener noreferrer">
                    {article.title}<span aria-hidden="true"> ↗</span>
                </a>
            ) : <Link className="issue-masthead-article" to={article.pageLink}>{article.title}</Link>)}
        </li>
    );
}

function IssueEdition() {
    const { issueId } = useParams();
    const [params, setParams] = useSearchParams();
    const { session, name } = useJournalSession();
    const showBookControls = !useNarrowReader();
    const openBook = () => setParams({ book: '1' }, { replace: true });
    const closeBook = () => setParams({}, { replace: true });
    const issue = issues.find(item => item.id === issueId && item.id !== 'all');

    if (!issue) {
        return <Navigate to="/journal/index" replace />;
    }

    const issueArticles = articles
        .filter(article => article.issue === issueId)
        .sort((left, right) => left.articleNumber - right.articleNumber);
    const featuredArticle = issueArticles[0];
    const issuePublished = issue.publicationDate || issue.label;

    return (
        <div className="issue-edition-page jh-page jh-issue fade-in" style={{ '--issue-accent': issue.accent || '#f18c62' }}>
            <section className="issue-edition-hero">
                <ParticleBackground />
                <div className="section-content">
                    <p className="issue-edition-kicker"><strong>UJLP</strong> · University of Virginia</p>
                    <h1>Volume {issue.volume || 1}</h1>
                    <p className="issue-edition-subtitle">Issue {issue.number}</p>
                    <div className="issue-edition-meta" aria-label="Issue details">
                        <span>{issuePublished}</span>
                        <span>{issueArticles.length} article{issueArticles.length === 1 ? '' : 's'}</span>
                    </div>
                    <div className="issue-landing-intro">
                        {showBookControls ? (
                            <button type="button" className="issue-book-entry" onClick={openBook} aria-label="Open issue as a book">
                                <IssueCover issue={issue} />
                            </button>
                        ) : issue.pdfPath ? (
                            <a className="issue-book-entry" href={issue.pdfPath} aria-label="Open complete issue PDF">
                                <IssueCover issue={issue} />
                            </a>
                        ) : <IssueCover issue={issue} />}
                        <div className="issue-landing-overview">
                            <p className="issue-section-kicker">In this issue</p>
                            <h2>{issueArticles.length === 6 ? 'Six papers.' : issueArticles.length === 3 ? 'Three papers.' : issueArticles.length === 2 ? 'Two inquiries.' : 'One issue.'}<br /><em>A wider perspective.</em></h2>
                            <p>{issue.overview}</p>
                            {showBookControls && <button type="button" className="issue-edition-button" onClick={openBook}>Open book reader →</button>}
                            {issue.pdfPath && <a href={issue.pdfPath} download className="issue-edition-button">Download complete issue <span aria-hidden="true">↓</span></a>}
                            <a href="#issue-contents" onClick={event => { event.preventDefault(); const contents = document.getElementById('issue-contents'); if (contents) { window.scrollTo({ top: contents.getBoundingClientRect().top + window.scrollY - 110, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); contents.focus({ preventScroll: true }); } }} className="issue-browse-contents">Explore the contents ↓</a>
                        </div>
                    </div>
                </div>
            </section>

            <section className="issue-edition-body">
                <div className="section-content issue-edition-grid">
                    <article className="issue-edition-featured">
                        <p className="issue-section-kicker">Featured article</p>
                        {featuredArticle ? (
                            <>
                                <h2>{featuredArticle.pdfPath ? <a href={featuredArticle.pdfPath} target="_blank" rel="noopener noreferrer">{featuredArticle.title}</a> : <Link to={featuredArticle.pageLink}>{featuredArticle.title}</Link>}</h2>
                                <p className="issue-edition-byline">
                                    By {featuredArticle.authorLink ? (
                                        <Link to={featuredArticle.authorLink}>{featuredArticle.author}</Link>
                                    ) : (
                                        featuredArticle.author
                                    )} · {featuredArticle.date}
                                </p>
                                <p className="issue-edition-excerpt">{featuredArticle.excerpt}</p>
                                <div className="issue-edition-actions">
                                    {featuredArticle.pdfPath ? <a href={featuredArticle.pdfPath} target="_blank" rel="noopener noreferrer" className="issue-edition-button">Read article ↗</a> : <Link to={featuredArticle.pageLink} className="issue-edition-button">Read article</Link>}
                                    <Link to="/journal/index" className="issue-edition-button secondary">Browse archive</Link>
                                </div>
                            </>
                        ) : (
                            <>
                                <h2>This issue is still being assembled.</h2>
                                <p className="issue-edition-excerpt">New work will appear here as the issue comes together.</p>
                                <div className="issue-edition-actions">
                                    <Link to="/journal/index" className="issue-edition-button">Browse archive</Link>
                                </div>
                            </>
                        )}
                    </article>

                    <aside className="issue-edition-contents" id="issue-contents" tabIndex={-1}>
                        <p className="issue-section-kicker">Contents</p>
                        <ol className="issue-edition-list">
                            {issueArticles.map((article) => (
                                <li key={article.pageLink || `${issueId}-${article.articleNumber}`}>
                                    <span className="issue-edition-number">{String(article.articleNumber).padStart(2, '0')}</span>
                                    <div>
                                        <h3>{article.pdfPath ? <a href={article.pdfPath} target="_blank" rel="noopener noreferrer">{article.title}</a> : <Link to={article.pageLink}>{article.title}</Link>}</h3>
                                        <p>
                                            <span>
                                                {article.authorLink ? (
                                                    <Link to={article.authorLink}>{article.author}</Link>
                                                ) : (
                                                    article.author
                                                )}
                                            </span>
                                            <span>{article.date}</span>
                                            <span>pp. {article.pageRange}</span>
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </aside>
                </div>
            </section>

            {issueArticles.length > 0 && <section className="issue-masthead" aria-labelledby="issue-masthead-title">
                <div className="issue-masthead-inner">
                    <div className="issue-masthead-heading">
                        <h2 id="issue-masthead-title">Issue <em>Masthead</em></h2>
                        <p>{issuePublished} · Volume {issue.volume} · Issue {issue.number}</p>
                    </div>
                    <div className="issue-masthead-grid">
                        <div>
                            <h3>Authors</h3>
                            <ul>{issueArticles.map(article => (
                                <MastheadEntry key={article.pageLink} name={article.author} profile={article.authorLink} article={article} />
                            ))}</ul>
                        </div>
                        {issue.editors?.length > 0 && <div>
                            <h3>Article editors</h3>
                            <ul>{issue.editors.map(editor => (
                                <MastheadEntry key={`${editor.profile}:${editor.article}`} name={editor.name} profile={editor.profile}
                                    article={issueArticles.find(article => article.pageLink === editor.article)} />
                            ))}</ul>
                        </div>}
                    </div>
                </div>
            </section>}

            {showBookControls && params.get('book') === '1' && <IssueBook key={`${issueId}:${session?.user?.id || 'guest'}`} issue={issue} articles={issueArticles} passage={params.get('passage')} session={session} name={name} onClose={closeBook} />}
            <section className="issue-edition-footer">
                <div className="section-content issue-edition-footer-links">
                    <Link to="/journal" className="issue-edition-footer-link">Back to Journal</Link>
                </div>
            </section>
        </div>
    );
}

export default IssueEdition;
