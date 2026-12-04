import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { createIssuePages, paragraphText, paragraphPieces, searchIssuePages } from '../Data/issueBook';
import { issues } from '../Data/journalData';
import { people } from '../Data/people';
import { useBrowserState } from '../Hooks/useBrowserState';
import Portrait from './Portrait';
import useBookPagination, { pageElements, mergeParagraphs } from '../Hooks/useBookPagination';
import Highlight from './Highlight';
import ShareReadingNote from './ShareReadingNote';
import { highlightedPieces, mergeHighlights, readingText, selectedPassages } from '../Data/bookHighlights';
import { BookDiscussion, FollowAuthor } from './BookCommunity';
import '../Styling/IssueBook.css';

export default function IssueBook({ issue, articles, session, name, passage, onClose }) {
    const dialog = useRef(null);
    const previousFocus = useRef(document.activeElement);
    const sourcePages = React.useMemo(() => createIssuePages(articles), [articles]);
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
        if (index >= 0) setPosition(mobile ? index : index - index % 2);
    } });
    const pages = sheets.length ? sheets : sourcePages.flatMap((page, source) => page.type === 'blank' ? [] : [
        { ranges: [{ source, start: 0, end: Infinity }], key: `${source}:0` }
    ]);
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
        const spread = mobile ? target : target - target % 2;
        setSelectedArticle(article);
        setSelection([]);
        setCitation(null);
        if (spread === position) return;

        const forward = spread > position;
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setTurn({
                id: ++turnId.current,
                forward,
                front: pages[position + (forward && !mobile ? 1 : 0)],
                back: mobile ? null : pages[spread + (forward ? 0 : 1)]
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
        if (!mobile && position % 2) setPosition(value => value - 1);
    }, [mobile, position]);
    useEffect(() => { setTurn(null); }, [mobile, sheets]);

    function leaf(page, measuring = false) {
        if (!page || page.type === 'blank') return <div className="book-blank"><span>UJLP</span></div>;
        if (page.type === 'overview') return <>
            <div className="book-volume-title"><span>Undergraduate Journal of Law &amp; Politics</span><h2>Volume <strong>{issue.volume}</strong></h2><p>Issue {issue.number} <span>·</span> {issue.publicationDate}</p></div>
            <p>{issue.bookSummary || issue.overview}</p>
            <div className="book-contributors"><h3>Contributors</h3>{articles.map(article => <p key={article.pageLink}><button className="book-text-button" type="button" onClick={() => chapter(article)}>{article.author}</button><span>{article.category}</span></p>)}</div>
            <div className="book-issue-links">
                {session ? <button type="button" aria-pressed={Boolean(record.savedAt)} onClick={toggleShelf}>{record.savedAt ? 'On your bookshelf ✓' : 'Save to my bookshelf'}</button> : <Link to="/alumni/signin" state={{ from: returnTo }}>Sign in for your own bookshelf</Link>}
                {issue.pdfPath && <a href={issue.pdfPath} download>Download the complete PDF ↓</a>}
            </div>
        </>;
        if (page.type === 'contents') return <>
            <h2 data-keep-next>Table of Contents</h2>
            <div className="book-contents-list">{articles.map(article => <div key={article.pageLink}><button type="button" onClick={() => chapter(article)}><span>{String(article.articleNumber).padStart(2, '0')}</span><strong>{article.title}</strong><small>{article.author} · pp. {article.pageRange}</small></button></div>)}</div>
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
                        <Link to={page.article.authorLink}>{page.article.author}</Link>
                    </div>
                </header>
                {person?.bio && <p>{person.bio}</p>}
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
        return <>
            <h2 data-keep-next>Keep the conversation going.</h2><p>You have reached the end of Volume {issue.volume}, Issue {issue.number}.</p>
            <h3 data-keep-next>Authors to follow</h3>{articles.map(article => <div className="book-closing-author" key={article.pageLink}><strong>{article.author}</strong><FollowAuthor author={article.author} session={session} returnTo={returnTo} measuring={measuring} /></div>)}
            <h3 data-keep-next>Join the discussion</h3>{articles.map(article => <button key={article.pageLink} type="button" onClick={() => { setPreviewArticle(article); setPanel('closing-discussion'); }}>{article.title}</button>)}
            <h3 data-keep-next>Read next</h3>{issues.filter(item => item.id !== 'all' && item.id !== issue.id).map(item => <Link key={item.id} to={`/journal/issue/${item.id}`}>{item.label}</Link>)}
            <Link to="/journal">Explore the journal archive →</Link><Link to="/my-reading">Your bookshelf →</Link>
            <button type="button" onClick={() => { save({ finishedAt: new Date().toISOString() }); setPanel('finished'); }}>Mark issue as finished</button>
        </>;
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
        if (event.key === 'ArrowRight' && position + step < pages.length) { event.preventDefault(); go(position + step); }
        if (event.key === 'ArrowLeft' && position > 0) { event.preventDefault(); go(position - step); }
    }}>
        <div className="book-leaf book-pagination-probe" ref={measure} aria-hidden="true" inert>{sourcePages.map((page, index) => <div className="book-leaf-scroll" key={index}>{page.type !== 'blank' && leaf(page, true)}</div>)}</div>
        <div className={`book-workspace ${panel ? 'with-panel' : ''}`}>
            <div className="book-main">
                <div className="book-spread" ref={frame} onMouseUp={event => {
                    if (!event.target.closest('.book-selection-tools')) setSelection(selectedPassages(frame.current));
                }} tabIndex={0} aria-label={`Reader pages ${position + 1}${!mobile && pages[position + 1] ? `–${position + 2}` : ''}`}>
                    <button className="book-page-close" type="button" onClick={() => dialog.current.close()} aria-label="Close book">×</button>
                    {[position, ...(!mobile ? [position + 1] : [])].map(index => <div className="book-leaf" key={index - position} data-page-index={index} onClick={event => {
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
                <div className="book-navigation"><button type="button" disabled={position === 0} onClick={() => go(position - step)} aria-label="Previous book pages" className="book-turn book-turn-previous" title="Turn back"><span aria-hidden="true">‹</span></button><div role="status">{position + 1}{!mobile && pages[position + 1] ? `–${position + 2}` : ''} / {pages.length}</div><button type="button" disabled={position + step >= pages.length} onClick={() => go(position + step)} aria-label="Next book pages" className="book-turn book-turn-next" title="Turn page"><span aria-hidden="true">›</span></button></div>
                </div>
                <nav className="book-chapter-tabs" aria-label="Issue chapters"><button type="button" onClick={() => go(findSection('contents'))}>Table of Contents</button>{articles.map(article => <button type="button" key={article.pageLink} aria-label={`Chapter ${article.articleNumber}: ${article.title}`} aria-current={activeArticle?.pageLink === article.pageLink && position > 1 ? 'page' : undefined} onClick={() => chapter(article)}>{article.category}</button>)}<button type="button" aria-pressed={panel === 'search'} onClick={() => setPanel(panel === 'search' ? '' : 'search')}>Search issue</button><button type="button" aria-pressed={panel === 'notes'} onClick={() => setPanel(panel === 'notes' ? '' : 'notes')}>Notebook</button><button type="button" aria-pressed={panel === 'discussion'} onClick={() => setPanel(panel === 'discussion' ? '' : 'discussion')}>Discussion</button><button type="button" onClick={() => go(findSection('closing'))}>Closing page</button></nav>

                <progress className="book-progress" value={record.finishedAt ? pages.length : Math.min(position + step, pages.length)} max={pages.length} aria-label="Issue reading progress" />
                {citation && <aside className="book-citation" aria-label={`Footnote ${citation.number}`}><strong>Footnote {citation.number}</strong><p>{citation.text}</p><button type="button" onClick={() => setCitation(null)}>Close footnote</button></aside>}
            </div>
            {panel && <aside className="book-tools" aria-label="Book side panel"><button className="book-close-tools" type="button" aria-label="Close book tools" onClick={() => setPanel('')}>Close ×</button>{tools()}</aside>}
        </div>
    </dialog>;
}

function pageContaining(pages, source, index) {
    return pages.findIndex(page => page.ranges.some(range =>
        range.source === source && range.start <= index && index < range.end
    ));
}
