import unequal from './articleTexts/unequalopportunity.json';
import schoolhouse from './articleTexts/schoolhousesecrets.json';

export const manuscripts = { '/unequalopportunity': unequal, '/schoolhousesecrets': schoolhouse };
export const paragraphText = tokens => tokens.map(token => token.text || (token.note ? ` ${token.note} ` : '')).join('');

export function createIssuePages(articles) {
    const pages = [{ type: 'overview' }, { type: 'contents' }];
    articles.forEach(article => {
        if (pages.length % 2) pages.push({ type: 'blank' });
        pages.push({ type: 'author', article, startsPage: article.pageLink === '/schoolhousesecrets' });
        const manuscript = manuscripts[article.pageLink];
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
        pages.push({ type: 'sources', article, notes: manuscript?.footnotes || {} });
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
