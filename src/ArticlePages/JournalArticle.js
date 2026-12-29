import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { articles, issues } from '../Data/journalData';
import { manuscripts, paragraphText } from '../Data/issueBook';
import ArticleReader from '../Components/ArticleReader';
import ArticleCredits from '../Components/ArticleCredits';
import AuthorPanel from '../Components/AuthorPanel';
import CiteShare from '../Components/CiteShare';
import '../Styling/Journal.css';
import '../Styling/JournalArticle.css';

export default function JournalArticle() {
    const { pathname } = useLocation();
    const article = articles.find(item => item.pageLink === pathname.replace(/\/$/, '').toLowerCase());
    return <PublishedArticle key={article.pageLink} article={article} />;
}

function PublishedArticle({ article }) {
    const [showAuthor, setShowAuthor] = useState(false);
    const { pageLink, title, author, date, category, excerpt, pdfPath } = article;
    const issue = issues.find(item => item.id === article.issue);
    const label = `Volume ${issue.volume} · Issue ${issue.number}`;
    const source = manuscripts[pageLink];
    // An untitled opening section holds the published abstract, if supplied.
    const opening = source.sections[0];
    const hasPreface = !opening.title;
    const abstract = hasPreface && opening.paragraphs.map(paragraphText).join(' ');
    const reader = hasPreface ? { ...source, sections: source.sections.slice(1) } : source;
    const split = title.search(/[:?] /);
    const preview = () => setShowAuthor(true);

    return (
        <div className="article-page journal-article fade-in">
            <h1>{split < 0 ? title : <>{title.slice(0, split + 1)}{' '}<em>{title.slice(split + 2)}</em></>}</h1>
            <Link className="article-issue-link" to={`/journal/issue/${issue.id}`}>{label} ↗</Link>
            <p className="article-meta">
                <button className="article-author-trigger" type="button" onClick={preview}>{author}</button>
                <span className="article-author-mobile">{author}</span>
                <span className="article-meta-separator" aria-hidden="true"> • </span>
                <span>{label}</span>
                <span className="article-meta-separator" aria-hidden="true"> • </span>
                <time>{date}</time>
            </p>
            <ArticleCredits article={article} />
            <div className="article-summary">
                <div className="article-summary-heading">
                    <h2>{abstract ? 'Abstract' : 'Overview'}</h2>
                    <div className="article-topics"><span>Topic</span><div className="article-topic-list"><strong>{category}</strong></div></div>
                </div>
                <p>{abstract || excerpt}</p>
            </div>
            <ArticleReader articleId={pageLink.slice(1)} title={title} author={author} onAuthorPreview={preview}
                manuscriptSource={reader} sourcePdf={pdfPath} />
            <div className="pdf-actions">
                <a className="cta-button pdf-button" href={pdfPath} target="_blank" rel="noopener noreferrer">Open Full PDF</a>
            </div>
            <CiteShare title={title} author={author} date={date} url={window.location.origin + pageLink} />
            {showAuthor && <AuthorPanel author={author} onClose={() => setShowAuthor(false)} />}
        </div>
    );
}
