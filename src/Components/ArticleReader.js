import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { articles } from '../Data/journalData';
import { readBrowserState, useBrowserState } from '../Hooks/useBrowserState';
import PDFViewer from './PDFViewer';
import useNarrowReader from '../Hooks/useNarrowReader';
import unequalOpportunity from '../Data/articleTexts/unequalopportunity.json';
import schoolhouseSecrets from '../Data/articleTexts/schoolhousesecrets.json';
import '../Styling/ArticleReader.css';

const manuscripts = { unequalopportunity: unequalOpportunity, schoolhousesecrets: schoolhouseSecrets };

function CitationText({ text }) {
    // Only link explicit source URLs; abbreviated citations remain as published.
    return text.split(/(https?:\/\/[^\s]+)/g).map((part, index) => {
        if (!/^https?:\/\//.test(part)) return part;
        const url = part.replace(/[.,;]+$/, '');
        return <React.Fragment key={index}><a href={url} target="_blank" rel="noopener noreferrer">{url}</a>{part.slice(url.length)}</React.Fragment>;
    });
}

// Retain paragraph IDs for passage links and the fitted book's annotations.
function renderParagraphs(paragraphs, prefix, renderText) {
    const blocks = [];
    for (let i = 0; i < paragraphs.length; i++) {
        const tokens = paragraphs[i];
        const id = prefix + i;
        const rowCount = tokens[0]?.tableRows;
        if (!rowCount) {
            blocks.push(<p key={id} id={id}>{tokens.map(renderText)}</p>);
            continue;
        }
        const [headers, ...rows] = paragraphs.slice(i + 1, i + 2 + rowCount).map(row => row[0].text.split(' · '));
        blocks.push(
            <div key={id} className="article-table" role="region" aria-labelledby={id} tabIndex={0}>
                <table>
                    <caption id={id}>{tokens[0].text}</caption>
                    <thead><tr id={prefix + (i + 1)}>{headers.map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead>
                    <tbody>{rows.map(([label, ...cells], index) => (
                        <tr id={prefix + (i + 2 + index)} key={label}>
                            <th scope="row">{label}</th>
                            {cells.map((cell, column) => <td key={headers[column + 1]}>{cell}</td>)}
                        </tr>
                    ))}</tbody>
                </table>
            </div>
        );
        i += rowCount + 1;
    }
    return blocks;
}

function ArticleReader({ articleId, title, author, onAuthorPreview, sourcePdf, manuscriptSource }) {
    const manuscript = manuscriptSource || manuscripts[articleId];
    const pdfPath = sourcePdf || manuscript.sourcePdf;
    const hasFootnotes = Object.keys(manuscript.footnotes || {}).length > 0;
    const deepLink = window.location.hash.slice(1).split(':~:text=')[0];
    const [format, setFormat] = useState('online');
    const narrow = useNarrowReader();
    const mode = narrow ? 'online' : format;
    const [saved, setSaved] = useBrowserState('ujlp:saved-articles', []);
    const [reading, setReading] = useBrowserState('ujlp:article-reading-preferences', {});
    const textSize = ['standard', 'large', 'extra-large'].includes(reading?.textSize) ? reading.textSize : 'standard';
    const lineSpacing = ['standard', 'relaxed', 'wide'].includes(reading?.lineSpacing) ? reading.lineSpacing : 'standard';

    const [selection, setSelection] = useState(null);
    const selectionRef = useRef(null);
    const [shareMessage, setShareMessage] = useState('');
    const [shareUrl, setShareUrl] = useState('');
    const textRef = useRef(null);
    const article = articles.find(item => item.pageLink === `/${articleId}`);
    const issueArticles = articles.filter(item => item.issue === article?.issue).sort((a, b) => a.articleNumber - b.articleNumber);
    const articleIndex = issueArticles.findIndex(item => item.pageLink === article?.pageLink);
    const bookmarks = Array.isArray(saved) ? saved : [];
    const isSaved = bookmarks.includes(`/${articleId}`);

    useEffect(() => {
        const recent = readBrowserState('ujlp:recent-articles', []);
        const paths = Array.isArray(recent) ? recent.filter(path => path !== `/${articleId}`) : [];
        try { window.localStorage.setItem('ujlp:recent-articles', JSON.stringify([`/${articleId}`, ...paths].slice(0, 20))); } catch { /* Reading does not require storage. */ }
    }, [articleId]);

    useEffect(() => {
        if (mode !== 'online') return;
        const selectedText = () => {
            if (document.activeElement?.closest('.reader-passage-share input')) return;
            const selection = window.getSelection();
            const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
            const node = range?.startContainer;
            const paragraph = (node?.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement)?.closest('p[id]');
            const text = selection?.toString().trim();
            const next = text && paragraph && textRef.current?.contains(range.commonAncestorContainer) ? { text, id: paragraph.id } : null;
            if (next?.id === selectionRef.current?.id && next?.text === selectionRef.current?.text) return;
            selectionRef.current = next;
            setSelection(next);
            if (next) {
                setShareMessage('');
                setShareUrl('');
            }
        };
        selectedText();
        document.addEventListener('selectionchange', selectedText);
        return () => document.removeEventListener('selectionchange', selectedText);
    }, [mode]);

    useEffect(() => {
        if (mode !== 'online' || !deepLink) return;
        const frame = requestAnimationFrame(() => document.getElementById(deepLink)?.scrollIntoView({ block: 'center' }));
        return () => cancelAnimationFrame(frame);
    }, [mode, deepLink]);

    async function sharePassage() {
        if (!selection) return;
        const url = new URL(window.location.href);
        url.hash = `${selection.id}:~:text=${encodeURIComponent(selection.text)}`;
        try {
            await navigator.clipboard.writeText(url.href);
            setShareMessage('Passage link copied.');
            setShareUrl('');
        } catch {
            setShareMessage('Copy this passage link:');
            setShareUrl(url.href);
        }
    }
    const [activeSection, setActiveSection] = useState(manuscript.sections[0].id);
    const [activeNote, setActiveNote] = useState(null);
    const dialogRef = useRef(null);
    const triggerRef = useRef(null);
    const mobileContentsRef = useRef(null);
    const sectionRefs = useRef({});

    useEffect(() => {
        if (mode !== 'online') return undefined;
        let pending = false;
        const update = () => {
            pending = false;
            let current = manuscript.sections[0].id;
            manuscript.sections.forEach(section => {
                if (sectionRefs.current[section.id]?.getBoundingClientRect().top <= 180) current = section.id;
            });
            setActiveSection(current);
        };
        let frame;
        const onScroll = () => {
            if (!pending) { pending = true; frame = requestAnimationFrame(update); }
        };
        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(frame); };
    }, [mode, manuscript]);

    useEffect(() => {
        if (activeNote !== null && !dialogRef.current.open) dialogRef.current.showModal();
    }, [activeNote]);

    const jumpTo = id => {
        if (mobileContentsRef.current) mobileContentsRef.current.open = false;
        const heading = document.getElementById(`${articleId}-${id}`);
        if (heading) window.scrollTo({ top: heading.getBoundingClientRect().top + window.scrollY - 130, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
        heading?.focus({ preventScroll: true });
        setActiveSection(id);
    };
    const openNote = (number, event) => {
        triggerRef.current = event.currentTarget;
        setActiveNote(number);
    };
    const contents = () => (
        <ol>{manuscript.sections.map(section => (
            <li key={section.id}><button type="button" aria-current={activeSection === section.id ? 'location' : undefined} onClick={() => jumpTo(section.id)}>{section.title}</button></li>
        ))}{hasFootnotes && <li><button type="button" onClick={() => jumpTo('footnotes')}>Footnotes</button></li>}</ol>
    );

    return (
        <section className="article-reading-room reading-paper" aria-label="Read the article"
            data-text-size={textSize} data-line-spacing={lineSpacing}>
            {narrow ? <div className="article-reader-tabs">
                <a className="article-mobile-pdf" href={pdfPath} target="_blank" rel="noopener noreferrer">Open original PDF <span aria-hidden="true">↗</span></a>
            </div> : <div className="article-reader-tabs" role="tablist" aria-label="Article format">
                {['online', 'pdf'].map(format => <button key={format} id={`${articleId}-tab-${format}`} type="button" role="tab" aria-selected={mode === format} aria-controls={`${articleId}-panel`} tabIndex={mode === format ? 0 : -1} onClick={() => setFormat(format)} onKeyDown={event => {
                    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
                        event.preventDefault();
                        const next = event.key === 'Home' ? 'online' : event.key === 'End' ? 'pdf' : mode === 'online' ? 'pdf' : 'online';
                        setFormat(next);
                        document.getElementById(`${articleId}-tab-${next}`)?.focus();
                    }
                }}>{format === 'online' ? 'Read online' : 'Original PDF'}</button>)}
            </div>}
            <div className="reader-actions">
                <button type="button" aria-pressed={isSaved} onClick={() => setSaved(isSaved ? bookmarks.filter(path => path !== `/${articleId}`) : [...bookmarks, `/${articleId}`])}>{isSaved ? 'Saved ✓' : 'Save article'}</button>
                {!narrow && <button type="button" onClick={onAuthorPreview}>About {author}</button>}
            </div>
            {mode === 'online' && <details className="article-reading-preferences">
                <summary>Reading settings</summary>
                <div>
                    <label>Text size
                        <select value={textSize} onChange={event => setReading({ textSize: event.target.value, lineSpacing })}>
                            <option value="standard">Standard</option>
                            <option value="large">Large</option>
                            <option value="extra-large">Extra large</option>
                        </select>
                    </label>
                    <label>Line spacing
                        <select value={lineSpacing} onChange={event => setReading({ textSize, lineSpacing: event.target.value })}>
                            <option value="standard">Standard</option>
                            <option value="relaxed">Relaxed</option>
                            <option value="wide">Wide</option>
                        </select>
                    </label>
                </div>
            </details>}
            {mode === 'online' && (selection || shareUrl) && createPortal(<div className="reader-passage-share" aria-label="Share selected text">
                <button type="button" onMouseDown={event => event.preventDefault()} onClick={sharePassage}>Copy passage link</button>
                {shareMessage && <span role="status">{shareMessage}</span>}
                <button type="button" aria-label="Dismiss passage sharing" onClick={() => { selectionRef.current = null; setSelection(null); setShareUrl(''); setShareMessage(''); }}>×</button>
                {shareUrl && <input aria-label="Passage link" readOnly value={shareUrl} onFocus={event => event.target.select()} />}
            </div>, document.body)}
            <div id={`${articleId}-panel`} role={narrow ? undefined : 'tabpanel'} aria-labelledby={narrow ? undefined : `${articleId}-tab-${mode}`} tabIndex={narrow ? undefined : 0}>
                {mode === 'pdf' ? <PDFViewer pdfPath={pdfPath} title={title} author={author} /> : <>
                    <details className="article-mobile-contents" ref={mobileContentsRef}>
                        <summary>On this page</summary><nav aria-label="Article sections on mobile">{contents()}</nav>
                    </details>
                    <div className="article-reader-layout">
                        <nav className="article-desktop-contents" aria-label="Article sections"><p>On this page</p>{contents()}<a href={pdfPath} target="_blank" rel="noopener noreferrer">Open published PDF ↗</a></nav>
                        <div className="article-reader-text" ref={textRef}>
                            {manuscript.sections.map(section => <section key={section.id} ref={element => { sectionRefs.current[section.id] = element; }} aria-labelledby={`${articleId}-${section.id}`}>
                                <h2 id={`${articleId}-${section.id}`} tabIndex={-1}>{section.title}</h2>
                                {renderParagraphs(section.paragraphs, `${articleId}-${section.id}-p-`, (token, tokenIndex) => {
                                    if (token.note) return <sup key={tokenIndex}><button type="button" className="article-footnote-reference" id={`${articleId}-ref-${token.note}`} aria-label={`Read footnote ${token.note}`} aria-haspopup="dialog" onClick={event => openNote(token.note, event)}>{token.note}</button></sup>;
                                    return token.italic ? <em key={tokenIndex}>{token.text}</em> : <React.Fragment key={tokenIndex}>{token.text}</React.Fragment>;
                                })}
                            </section>)}
                            {hasFootnotes && <section className="article-endnotes" aria-labelledby={`${articleId}-footnotes`}>
                                <h2 id={`${articleId}-footnotes`} tabIndex={-1}>Footnotes</h2>
                                <ol>{Object.entries(manuscript.footnotes).map(([number, text]) => <li key={number} id={`${articleId}-note-${number}`} value={Number(number)}><CitationText text={text} /> <button type="button" aria-label={`Return to footnote ${number} in the article`} onClick={() => { const ref = document.getElementById(`${articleId}-ref-${number}`); ref?.scrollIntoView({ block: 'center' }); ref?.focus({ preventScroll: true }); }}>↩</button></li>)}</ol>
                            </section>}
                        </div>
                    </div>
                </>}
            </div>
            <nav className="reader-next" aria-label="More articles in this issue">
                {issueArticles[articleIndex - 1] && <Link to={issueArticles[articleIndex - 1].pageLink}><span>Previous article</span>{issueArticles[articleIndex - 1].title}</Link>}
                {article && <Link to={`/journal/issue/${article.issue}`}>Issue contents</Link>}
                {issueArticles[articleIndex + 1] && <Link to={issueArticles[articleIndex + 1].pageLink}><span>Next article</span>{issueArticles[articleIndex + 1].title}</Link>}
            </nav>
            <dialog ref={dialogRef} className="article-citation-dialog" aria-labelledby={`${articleId}-citation-title`} onClick={event => { if (event.target === dialogRef.current) dialogRef.current.close(); }} onClose={() => { setActiveNote(null); triggerRef.current?.focus({ preventScroll: true }); }}>
                <div className="article-citation-panel">
                    <div><h2 id={`${articleId}-citation-title`}>Footnote {activeNote}</h2><button type="button" autoFocus aria-label="Close citation preview" onClick={() => dialogRef.current.close()}>Close ×</button></div>
                    <p>{activeNote && <CitationText text={manuscript.footnotes[activeNote]} />}</p>
                </div>
            </dialog>
        </section>
    );
}

export default ArticleReader;
