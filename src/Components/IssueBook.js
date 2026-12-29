import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { createIssuePages, paragraphText, paragraphPieces, searchIssuePages } from '../Data/issueBook';
import { people } from '../Data/people';
import { useBrowserState } from '../Hooks/useBrowserState';
import Portrait from './Portrait';
import ArticleCredits, { hasArticleCredits } from './ArticleCredits';
import useBookPagination, { pageElements, mergeParagraphs } from '../Hooks/useBookPagination';
import Highlight from './Highlight';
import ShareReadingNote from './ShareReadingNote';
import { highlightedPieces, mergeHighlights, readingText, selectedPassages } from '../Data/bookHighlights';
import { BookDiscussion, FollowAuthor } from './BookCommunity';
import '../Styling/IssueBook.css';

export default function IssueBook({ issue, articles, session, name, passage, onClose, manuscriptMap }) {
    const dialog = useRef(null);
    const previousFocus = useRef(document.activeElement);
    const sourcePages = React.useMemo(() => createIssuePages(articles, manuscriptMap), [articles, manuscriptMap]);
    const scope = session?.user?.id || 'guest';
    const [library, setLibrary] = useBrowserState(`ujlp:books:${scope}`, {});
    const record = library[issue.id] || {};
    const [position, setPosition] = useState(0);
    const [selection, setSelection] = useState([]);
    const [commentPassage, setCommentPassage] = useState(null);
    const [linkedPassage, setLinkedPassage] = useState(null);
    const openedPassage = useRef(null);
    const [panel, setPanel] = useState('');
    const [query, setQuery] = useState('');
    const [citation, setCitation] = useState(null);
    const [previewArticle, setPreviewArticle] = useState(articles[0]);
    const [authorArticle, setAuthorArticle] = useState(null);
    const toolsPanel = useRef(null);
    const [turn, setTurn] = useState(null);
    const turnId = useRef(0);
    const [selectedArticle, setSelectedArticle] = useState(null);
    const frame = useRef(null);
    const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 62rem)').matches);
    const step = mobile ? 1 : 2;
    const previousPage = useRef(null);
    const { sheets, measure } = useBookPagination({ sourcePages, frame, dialog, mobile, revision: `${name}:${record.savedAt || ''}`, onReflow: (old, next) => {
        const anchor = (old[position] || previousPage.current)?.ranges[0];
        if (!anchor) return;
        const index = pageContaining(next, anchor.source, anchor.start);
        if (index >= 0) setPosition(spreadStart(index, next.length, mobile));
    } });
    const pages = sheets.length ? sheets : sourcePages.flatMap((page, source) => page.type === 'blank' ? [] : [
        { ranges: [{ source, start: 0, end: Infinity }], key: `${source}:0` }
    ]);
    const lastPage = pages.length - 1;
    const closingPage = position === lastPage;
    const hasRightPage = !mobile && position + 1 < lastPage;
    previousPage.current = pages[position];
    const visibleArticles = pages.slice(position, position + step).flatMap(page =>
        page.ranges.map(range => sourcePages[range.source].article).filter(Boolean)
    );
    const activeArticle = visibleArticles.find(article => article === selectedArticle) || visibleArticles[0] || articles[0];
    const returnTo = `/journal/issue/${issue.id}?book=1`;
    const results = searchIssuePages(sourcePages, query);
    const note = record.notes?.[activeArticle?.pageLink] || '';
    const findPage = anchor => {
        const [source, start = 0] = String(anchor).split(':').map(Number);
        const index = pageContaining(pages, source, start);
        if (index >= 0) return index;
        return Math.max(0, pages.findLastIndex(page => page.ranges.some(range => range.source === source && range.start <= start)));
    };
    const ribbonPosition = record.ribbon == null ? null : findPage(record.ribbon);

    function save(changes) {
        setLibrary(value => ({ ...value, [issue.id]: { ...value[issue.id], ...changes } }));
    }
    function go(page, article = null) {
        if (page < 0) return;
        const target = Math.min(pages.length - 1, page);
        const spread = spreadStart(target, pages.length, mobile);
        setSelectedArticle(article);
        setSelection([]);
        setCitation(null);
        if (spread === position) return;

        const forward = spread > position;
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setTurn({
                id: ++turnId.current,
                forward,
                front: pages[position + (forward && hasRightPage ? 1 : 0)],
                back: mobile || spread + (forward ? 0 : 1) > lastPage ? null : pages[spread + (forward ? 0 : 1)]
            });
        }
        setPosition(spread);
        save({ position: spread, positionAnchor: pages[spread].key, pageCount: pages.length, lastRead: new Date().toISOString() });
    }
    function findSection(type, article) {
        const source = sourcePages.findIndex(page => page.type === type && (!article || page.article === article));
        return findPage(source);
    }
    function chapter(article) {
        go(findSection('author', article), article);
    }
    function previewAuthor(article) {
        setAuthorArticle(article);
        setPanel('author');
    }
    function toggleRibbon(index) {
        if (!pages[index]) return;
        save({ ribbon: ribbonPosition === index ? null : pages[index].key });
    }
    function toggleShelf() {
        save({ savedAt: record.savedAt ? null : new Date().toISOString() });
    }
    useEffect(() => {
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        dialog.current.showModal();
        const media = window.matchMedia('(max-width: 62rem)');
        const resize = () => setMobile(media.matches);
        media.addEventListener('change', resize);
        return () => { document.body.style.overflow = previousOverflow; media.removeEventListener('change', resize); previousFocus.current?.focus({ preventScroll: true }); };
    }, []);
    useEffect(() => {
        const spread = spreadStart(position, pages.length, mobile);
        if (spread !== position) setPosition(spread);
    }, [mobile, position, pages.length]);
    useEffect(() => { setTurn(null); }, [mobile, sheets]);
    useEffect(() => {
        if (panel !== 'author') return;
        toolsPanel.current?.querySelector('button')?.focus({ preventScroll: true });
        if (mobile) toolsPanel.current?.scrollIntoView({ block: 'nearest' });
    }, [panel, mobile]);

    function leaf(page, measuring = false) {
        if (!page || page.type === 'blank') return <div className="book-blank"><span>UJLP</span></div>;
        if (page.type === 'overview') return <>
            <div className="book-volume-title"><span>Undergraduate Journal of Law &amp; Politics</span><h2>Volume <strong>{issue.volume}</strong></h2><p>Issue {issue.number} <span>·</span> {issue.publicationDate}</p></div>
            <p>{issue.bookSummary || issue.overview}</p>
            <div className="book-contributors"><h3>Contributors</h3>{articles.map(article => <p key={article.pageLink}><button className="book-text-button" type="button" aria-expanded={panel === 'author' && authorArticle === article} onClick={() => previewAuthor(article)}>{article.author}</button><span>{article.category}</span></p>)}</div>
            <div className="book-issue-links">
                {session ? <button type="button" aria-pressed={Boolean(record.savedAt)} onClick={toggleShelf}>{record.savedAt ? 'On your bookshelf ✓' : 'Save to my bookshelf'}</button> : <Link to="/alumni/signin" state={{ from: returnTo }}>Sign in for your own bookshelf</Link>}
                {issue.pdfPath && <a href={issue.pdfPath} download>Download the complete PDF ↓</a>}
            </div>
        </>;
        if (page.type === 'contents') return <>
            <h2 data-keep-next>Table of Contents</h2>
            <div className="book-contents-list">{(page.articles || articles).map(article => <div key={article.pageLink}><button type="button" onClick={() => chapter(article)}><span>{String(article.articleNumber).padStart(2, '0')}</span><strong>{article.title}</strong><small>{article.author} · pp. {article.pageRange}</small></button></div>)}</div>
            <button type="button" onClick={() => setPanel('preview')}>Quick flip preview →</button>
        </>;
        if (page.type === 'author') {
            const person = people.find(person => person.name === page.article.author);
            return <>
                <header className="book-chapter-heading" data-keep-next>
                    <p className="book-kicker">Chapter {page.article.articleNumber} · {page.article.category}</p>
                    <h2>{page.article.title}</h2>
                    <div className="book-author-byline">
                        {person && <Portrait src={person.img} name={person.name} />}
                        <button className="book-text-button" type="button" aria-expanded={panel === 'author' && authorArticle === page.article}
                            onClick={() => previewAuthor(page.article)}>{page.article.author}</button>
                    </div>
                </header>
                {hasArticleCredits(page.article) && <ArticleCredits article={page.article} />}
                {person?.bio && <p>{person.bio}</p>}
                {page.article.pdfPath && <p><Link to={page.article.pageLink}>Open the full article →</Link></p>}
                <FollowAuthor key={page.article.author} author={page.article.author} session={session} returnTo={returnTo} measuring={measuring} />
            </>;
        }
        if (page.type === 'text') return <>
            {/* Preserve fragment offsets stored by earlier versions of the reader. */}
            <span hidden />
            {page.blocks.flatMap(block => {
                let offset = 0;
                const ranges = measuring ? [] : record.highlights?.[block.id];
                return paragraphPieces(block.tokens).map((tokens, part) => {
                    const start = offset;
                    return <section key={`${block.id}-${part}`} data-paragraph={block.id} data-offset={start}
                        data-linked={linkedPassage === block.id ? true : undefined}>
                        {part === 0 && block.heading && <h3>{block.heading}</h3>}
                        <p>{tokens.map((token, tokenIndex) => {
                            const text = readingText([token]);
                            const pieces = highlightedPieces(text, offset, ranges);
                            offset += text.length;
                            const key = `${part}-${tokenIndex}`;
                            if (token.note) return <sup key={key}><button className="book-footnote" type="button" aria-label={`Read footnote ${token.note}`} onClick={() => setCitation({
                                number: token.note,
                                text: sourcePages.find(item => item.type === 'sources' && item.article === page.article)?.notes[token.note]
                            })}>{token.note}</button></sup>;

                            const contents = pieces.map((piece, index) => piece.highlighted
                                ? <mark className="book-text-highlight" key={index}><Highlight query={query}>{piece.text}</Highlight></mark>
                                : <Highlight key={index} query={query}>{piece.text}</Highlight>);
                            return token.italic ? <em key={key}>{contents}</em> : <React.Fragment key={key}>{contents}</React.Fragment>;
                        })}</p>
                    </section>;
                });
            })}
        </>;
        if (page.type === 'sources') return <><span hidden /><h2 data-keep-next>Footnotes</h2>{Object.entries(page.notes).flatMap(([number, text]) => paragraphPieces([{ text }]).map((tokens, part) => <ol className="book-sources" data-note={number} key={`${number}-${part}`} start={Number(number)}><li className={part ? 'book-source-continuation' : undefined}>{paragraphText(tokens)}</li></ol>))}</>;
        return <div className="book-closing-content">
            <h2>Keep the conversation going.</h2><p>You have reached the end of Volume {issue.volume}, Issue {issue.number}.</p>
            <h3>Authors to follow</h3>{articles.map(article => <div className="book-closing-author" key={article.pageLink}><strong>{article.author}</strong><FollowAuthor author={article.author} session={session} returnTo={returnTo} measuring={measuring} /></div>)}
            <h3>Join the discussion</h3>{articles.map(article => <button className="book-closing-discussion" key={article.pageLink} type="button" onClick={() => { setPreviewArticle(article); setPanel('closing-discussion'); }}>{article.title}</button>)}
            <div className="book-closing-actions">
                <Link to="/journal/index">Explore the journal archive <span aria-hidden="true">→</span></Link>
                <Link to="/my-reading">Your bookshelf <span aria-hidden="true">→</span></Link>
                <button type="button" onClick={() => { save({ finishedAt: new Date().toISOString() }); setPanel('finished'); }}>Mark issue as finished</button>
            </div>
        </div>;
    }

    function renderSheet(sheet, measuring = false) {
        return sheet ? sheet.ranges.map(({ source, start, end }) =>
            <React.Fragment key={source}>{mergeParagraphs(pageElements(leaf(sourcePages[source], measuring)).slice(start, end))}</React.Fragment>
        ) : null;
    }

    function openSearchResult(result) {
        const elements = [...(measure.current?.children[result.page]?.children || [])];
        const needle = query.trim().toLowerCase();
        const parts = elements.filter(element => element.dataset.paragraph === result.id);
        const offset = parts.map(element => element.querySelector('p').textContent).join('').toLowerCase().indexOf(needle);
        let remaining = offset;
        const match = parts.find(element => {
            remaining -= element.querySelector('p').textContent.length;
            return remaining < 0;
        });
        const index = elements.indexOf(match || parts[0]);
        go(pageContaining(pages, result.page, Math.max(0, index)), sourcePages[result.page].article);
    }

    function passageUrl(id) {
        return `${returnTo}&passage=${encodeURIComponent(id)}`;
    }

    function locatePassage(id) {
        const source = sourcePages.findIndex(page => page.blocks?.some(block => block.id === id));
        const index = [...(measure.current?.children[source]?.children || [])]
            .findIndex(element => element.dataset.paragraph === id);
        return { source, index };
    }

    function jumpToPassage(id) {
        const { source, index } = locatePassage(id);
        const page = pageContaining(pages, source, index);
        if (page < 0) return;
        go(page, sourcePages[source].article);
        setLinkedPassage(id);
    }

    useEffect(() => {
        if (!passage || !sheets.length || openedPassage.current === passage) return;
        openedPassage.current = passage;
        jumpToPassage(passage);
    }, [passage, sheets]);

    function saveHighlight() {
        setLibrary(value => {
            const current = value[issue.id] || {};
            const highlights = { ...current.highlights };
            for (const { id, start, end } of selection) {
                highlights[id] = mergeHighlights([...(highlights[id] || []), { start, end }]);
            }
            return { ...value, [issue.id]: { ...current, highlights } };
        });
        window.getSelection()?.removeAllRanges();
        setSelection([]);
    }

    function startPassageComment() {
        const id = selection[0].id;
        const { source } = locatePassage(id);
        setSelectedArticle(sourcePages[source].article);
        setCommentPassage(id);
        setPanel('discussion');
        window.getSelection()?.removeAllRanges();
        setSelection([]);
    }

    function tools() {
        if (panel === 'author' && authorArticle) {
            const person = people.find(item => item.name === authorArticle.author);
            return <div className="book-author-preview">
                <div className="book-author-preview-header">
                    {person?.img && <Portrait src={person.img} name="" />}
                    <div>
                        <h3>{authorArticle.author}</h3>
                        {person?.role && <p>{person.role}</p>}
                    </div>
                </div>
                {person?.bio && <p>{person.bio}</p>}
                <h4>In this issue</h4>
                <button type="button" onClick={() => { chapter(authorArticle); setPanel(''); frame.current?.focus(); }}>{authorArticle.title} <span aria-hidden="true">→</span></button>
                <div className="book-author-preview-actions">
                    <FollowAuthor key={authorArticle.author} author={authorArticle.author} session={session} returnTo={returnTo} />
                    {authorArticle.authorLink && <Link to={authorArticle.authorLink}>View full profile <span aria-hidden="true">↗</span></Link>}
                </div>
            </div>;
        }

        if (panel === 'search') return <><label>Search inside this issue<input autoFocus type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Find a word or phrase" /></label>{query.trim() && <p role="status">{results.length} matching passages</p>}{results.map(result => <button type="button" className="book-search-result" key={result.id} onClick={() => openSearchResult(result)}><strong>{result.title}</strong><span>Matching passage</span><p><Highlight query={query}>{result.excerpt}</Highlight></p></button>)}</>;
        if (panel === 'preview') return <><div className="book-preview-tabs">{articles.map(article => <button type="button" key={article.pageLink} aria-pressed={previewArticle.pageLink === article.pageLink} onClick={() => setPreviewArticle(article)}>Article {article.articleNumber}</button>)}</div><h3>{previewArticle.title}</h3><p>{previewArticle.excerpt}</p><blockquote>{paragraphText(sourcePages.find(page => page.type === 'text' && page.article.pageLink === previewArticle.pageLink)?.blocks[0]?.tokens || []).slice(0, 550)}…</blockquote><button type="button" onClick={() => { chapter(previewArticle); setPanel(''); }}>Read this article →</button></>;
        if (panel === 'notes') return session ? <><h3>Your private notebook</h3><p>{activeArticle.title}</p><label>Notes for this article<textarea rows={12} value={note} maxLength={20000} onChange={event => save({ notes: { ...record.notes, [activeArticle.pageLink]: event.target.value } })} placeholder="Write your thoughts, questions, or useful passages…" /></label><p className="book-status">Saved automatically for your account in this browser.</p><ShareReadingNote key={activeArticle.pageLink} note={note} title={activeArticle.title} url={returnTo} /></> : <Link to="/alumni/signin" state={{ from: returnTo }}>Sign in to keep private notes</Link>;
        if (panel === 'discussion' || panel === 'closing-discussion') {
            const passageArticle = commentPassage && sourcePages[locatePassage(commentPassage).source]?.article;
            const article = panel === 'closing-discussion' ? previewArticle : passageArticle || activeArticle;
            const commentTarget = passageArticle === article ? commentPassage : null;
            return <BookDiscussion key={article.pageLink} article={article} session={session} name={name}
                returnTo={commentTarget ? passageUrl(commentTarget) : returnTo} passage={commentTarget}
                passageUrl={passageUrl} onPassage={jumpToPassage} clearPassage={() => setCommentPassage(null)} />;
        }
        return <><h3>Issue finished ✓</h3><p>Your reading progress has been updated.</p><Link to="/my-reading">Back to your bookshelf →</Link></>;
    }

    return <dialog className="issue-book-dialog" data-pagination-ready={Boolean(sheets.length)} ref={dialog} aria-label={`Volume ${issue.volume} · Issue ${issue.number}`} onClose={onClose} onKeyDown={event => {
        if (event.target.closest('input, textarea, select, button, a, summary')) return;
        if (event.key.toLowerCase() === 'b') { event.preventDefault(); toggleRibbon(Number(event.target.closest('[data-page-index]')?.dataset.pageIndex ?? position)); }
        if (event.key === 'Home') { event.preventDefault(); go(0); }
        if (event.key === 'End') { event.preventDefault(); go(pages.length - 1); }
        if (event.key === 'ArrowRight' && position < lastPage) { event.preventDefault(); go(position + step); }
        if (event.key === 'ArrowLeft' && position > 0) { event.preventDefault(); go(position - 1); }
    }}>
        <div className="book-leaf book-pagination-probe" ref={measure} aria-hidden="true" inert>{sourcePages.map((page, index) => <div className="book-leaf-scroll" key={index}>{page.type !== 'blank' && leaf(page, true)}</div>)}</div>
        <div className={`book-workspace ${panel ? 'with-panel' : ''}${panel === 'author' ? ' with-author-preview' : ''}`}>
            <div className={closingPage ? 'book-main book-main-closing' : 'book-main'}>
                <div className="book-spread" ref={frame} onMouseUp={event => {
                    if (!event.target.closest('.book-selection-tools')) setSelection(selectedPassages(frame.current));
                }} tabIndex={0} aria-label={`Reader pages ${position + 1}${hasRightPage ? `–${position + 2}` : ''}`}>
                    <button className="book-page-close" type="button" onClick={() => dialog.current.close()} aria-label="Close book">×</button>
                    {[position, ...(hasRightPage ? [position + 1] : [])].map(index => <div className="book-leaf" key={index - position} data-page-index={index} onClick={event => {
                        if (event.target.closest('button, a, input, textarea, select, summary') || window.getSelection()?.toString()) return;
                        toggleRibbon(index);
                    }}>
                        {ribbonPosition === index && <button type="button" className="book-ribbon" aria-label="Remove ribbon" title="Remove ribbon" onClick={() => save({ ribbon: null })} />}
                        <div className="book-leaf-scroll" tabIndex={0} aria-label={`Reader page ${index + 1}`} key={index}>{renderSheet(pages[index])}</div><span className="book-page-number">{index < pages.length ? index + 1 : ''}</span>
                    </div>)}
                    {turn && <div className="book-turn-stage" inert aria-hidden="true"><div key={turn.id} className={`book-turning-sheet ${turn.forward ? 'turn-forward' : 'turn-backward'}`} onAnimationEnd={event => {
                        if (event.target === event.currentTarget) setTurn(null);
                    }}>
                        <div className="book-leaf book-turn-face book-turn-front"><div className="book-leaf-scroll">{renderSheet(turn.front, true)}</div></div>
                        <div className="book-curl-underside" />
                        <div className="book-leaf book-turn-face book-turn-back"><div className="book-leaf-scroll">{renderSheet(turn.back, true)}</div></div>
                    </div></div>}
                    {selection.length > 0 && <div className="book-selection-tools" role="group" aria-label="Selected passage" onMouseDown={event => event.preventDefault()}>
                        <button type="button" onClick={saveHighlight}>Highlight selection</button>
                        <button type="button" onClick={startPassageComment}>Comment on passage</button>
                    </div>}
                <div className="book-navigation"><button type="button" disabled={position === 0} onClick={() => go(position - 1)} aria-label="Previous book pages" className="book-turn book-turn-previous" title="Turn back"><span aria-hidden="true">‹</span></button><div role="status">{position + 1}{hasRightPage ? `–${position + 2}` : ''} / {pages.length}</div><button type="button" disabled={closingPage} onClick={() => go(position + step)} aria-label="Next book pages" className="book-turn book-turn-next" title="Turn page"><span aria-hidden="true">›</span></button></div>
                </div>
                <nav className="book-chapter-tabs" aria-label="Issue chapters"><button type="button" aria-label="Table of Contents" title="Table of Contents" onClick={() => go(findSection('contents'))}>Contents</button>{articles.map(article => {
                    const shortLabel = ({ 'Criminal Justice': 'Crim. Justice', 'Criminal Law': 'Crim. Law', 'Environmental Law': 'Environment', 'Constitutional Law': 'Constitutional', 'Privacy Law': 'Privacy', 'Family Law': 'Family' })[article.category] || article.category;
                    return <button type="button" key={article.pageLink} aria-label={`Chapter ${article.articleNumber}: ${article.title}`} title={article.category} aria-current={activeArticle?.pageLink === article.pageLink && position > 1 ? 'page' : undefined} onClick={() => chapter(article)}>{shortLabel}</button>;
                })}<button type="button" aria-pressed={panel === 'search'} aria-label="Search issue" title="Search issue" onClick={() => setPanel(panel === 'search' ? '' : 'search')}>Search</button><button type="button" aria-pressed={panel === 'notes'} aria-label="Notebook" title="Notebook" onClick={() => setPanel(panel === 'notes' ? '' : 'notes')}>Notes</button><button type="button" aria-pressed={panel === 'discussion'} aria-label="Discussion" title="Discussion" onClick={() => setPanel(panel === 'discussion' ? '' : 'discussion')}>Discuss</button><button type="button" aria-label="Closing page" title="Closing page" onClick={() => go(findSection('closing'))}>End</button></nav>

                <progress className="book-progress" value={record.finishedAt ? pages.length : position + (hasRightPage ? 2 : 1)} max={pages.length} aria-label="Issue reading progress" />
                {citation && <aside className="book-citation" aria-label={`Footnote ${citation.number}`}><strong>Footnote {citation.number}</strong><p>{citation.text}</p><button type="button" onClick={() => setCitation(null)}>Close footnote</button></aside>}
            </div>
            {panel && <aside ref={toolsPanel} className="book-tools" aria-label={panel === 'author' ? 'Author preview' : 'Book side panel'}><button className="book-close-tools" type="button" aria-label="Close book tools" onClick={() => {
                setPanel('');
                if (panel === 'author') (frame.current?.querySelector('[data-page-index] .book-text-button[aria-expanded="true"]') || frame.current)?.focus();
            }}>Close ×</button>{tools()}</aside>}
        </div>
    </dialog>;
}

function pageContaining(pages, source, index) {
    return pages.findIndex(page => page.ranges.some(range =>
        range.source === source && range.start <= index && index < range.end
    ));
}

function spreadStart(index, pageCount, mobile) {
    return mobile || index === pageCount - 1 ? index : index - index % 2;
}
