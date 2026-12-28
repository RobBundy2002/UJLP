import unequal from './articleTexts/unequalopportunity.json';
import schoolhouse from './articleTexts/schoolhousesecrets.json';
import justiceWaitlist from './articleTexts/justice-on-the-waitlist.json';
import cleanSlateVolume2 from './articleTexts/who-gets-a-clean-slate-volume-2.json';
import watersOfUs from './articleTexts/redefining-waters-of-the-united-states.json';
import automaticJustice from './articleTexts/the-cost-of-automatic-justice.json';
import sharenting from './articleTexts/the-legal-balancing-act-of-sharenting.json';
import beyondBruise from './articleTexts/beyond-the-bruise.json';

export const manuscripts = {
    '/unequalopportunity': unequal,
    '/schoolhousesecrets': schoolhouse,
    '/justice-on-the-waitlist': justiceWaitlist,
    '/who-gets-a-clean-slate-volume-2': cleanSlateVolume2,
    '/redefining-waters-of-the-united-states': watersOfUs,
    '/the-cost-of-automatic-justice': automaticJustice,
    '/the-legal-balancing-act-of-sharenting': sharenting,
    '/beyond-the-bruise': beyondBruise
};
export const paragraphText = tokens => tokens.map(token => token.text || (token.note ? ` ${token.note} ` : '')).join('');

export function createIssuePages(articles, manuscriptMap = manuscripts) {
    const pages = [{ type: 'overview' }, { type: 'contents', articles }];
    articles.forEach(article => {
        if (pages.length % 2) pages.push({ type: 'blank' });
        // Begin each article on its own page in the fitted book reader.
        pages.push({ type: 'author', article, startsPage: true });
        const manuscript = manuscriptMap[article.pageLink];
        let blocks = [];
        let words = 0;
        function flush() {
            if (blocks.length) pages.push({ type: 'text', article, blocks });
            blocks = [];
            words = 0;
        }
        manuscript?.sections.forEach(section => {
            section.paragraphs.forEach((tokens, index) => {
                const count = paragraphText(tokens).split(/\s+/).length;
                if (words && words + count > 450) flush();
                blocks.push({ id: `${article.pageLink.slice(1)}-${section.id}-${index}`, heading: index === 0 ? section.title : '', tokens });
                words += count;
            });
        });
        flush();
        if (Object.keys(manuscript?.footnotes || {}).length) {
            pages.push({ type: 'sources', article, notes: manuscript.footnotes });
        }
    });
    if (pages.length % 2) pages.push({ type: 'blank' });
    pages.push({ type: 'closing', startsPage: true });
    return pages;
}

export function searchIssuePages(pages, query) {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];
    return pages.flatMap((page, index) => (page.blocks || []).flatMap(block => {
        const text = paragraphText(block.tokens);
        const found = text.toLowerCase().indexOf(needle);
        if (found < 0) return [];
        return [{ page: index, id: block.id, title: page.article.title, excerpt: text.slice(Math.max(0, found - 45), found + needle.length + 90) }];
    }));
}

// Small measurement units are merged back into full paragraphs on each fitted page.
export function paragraphPieces(tokens, limit = 16) {
    const pieces = [];
    let current = [];
    let words = 0;
    tokens.forEach(token => {
        if (token.note) { current.push(token); return; }
        const parts = (token.text || '').match(/\s+|\S+/g) || [];
        let text = '';
        parts.forEach(part => {
            const word = /\S/.test(part);
            if (word && words >= limit) {
                if (text) current.push({ ...token, text });
                pieces.push(current);
                current = [];
                words = 0;
                text = '';
            }
            text += part;
            if (word) words += 1;
        });
        if (text) current.push({ ...token, text });
    });
    if (current.length) pieces.push(current);
    return pieces;
}
