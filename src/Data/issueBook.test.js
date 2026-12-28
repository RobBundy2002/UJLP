import { articles } from './journalData';
import { createIssuePages, manuscripts, paragraphText, paragraphPieces, searchIssuePages } from './issueBook';

const ordered = articles.filter(article => article.issue === '2026-2').sort((a, b) => a.articleNumber - b.articleNumber);
const pages = createIssuePages(ordered);

test('book pagination preserves every published paragraph, citation, and article order', () => {
    expect(pages[0].type).toBe('overview');
    expect(pages[1].type).toBe('contents');
    expect(pages[1].articles).toHaveLength(6);
    expect(pages.at(-1).type).toBe('closing');
    ordered.forEach(article => {
        const source = manuscripts[article.pageLink];
        const blocks = pages.filter(page => page.type === 'text' && page.article.pageLink === article.pageLink).flatMap(page => page.blocks);
        expect(blocks.map(block => block.tokens)).toEqual(source.sections.flatMap(section => section.paragraphs));
        expect(new Set(blocks.map(block => block.id)).size).toBe(blocks.length);
        const sourcePage = pages.find(page => page.type === 'sources' && page.article.pageLink === article.pageLink);
        if (Object.keys(source.footnotes || {}).length) expect(sourcePage?.notes).toEqual(source.footnotes);
        else expect(sourcePage).toBeUndefined();
        expect(pages.findIndex(page => page.type === 'author' && page.article.pageLink === article.pageLink) % 2).toBe(0);
    });
});

test('issue search returns the actual page and paragraph, with safe empty and punctuation searches', () => {
    expect(searchIssuePages(pages, '  ')).toEqual([]);
    expect(searchIssuePages(pages, '[not a regex]')).toEqual([]);
    const found = searchIssuePages(pages, 'juvenile');
    expect(found.length).toBeGreaterThan(0);
    found.forEach(result => {
        const block = pages[result.page].blocks.find(block => block.id === result.id);
        expect(paragraphText(block.tokens).toLowerCase()).toContain('juvenile');
        expect(result.excerpt.toLowerCase()).toContain('juvenile');
    });
});

test('measurement fragments preserve every character, emphasis flag and footnote', () => {
    const tokens = [{ text: 'alpha beta gamma ', italic: true }, { note: 2 }, { text: 'delta epsilon zeta' }];
    const pieces = paragraphPieces(tokens, 2);
    expect(paragraphText(pieces.flat())).toBe(paragraphText(tokens));
    expect(pieces.flat().filter(token => token.note).map(token => token.note)).toEqual([2]);
    expect(pieces.flat().filter(token => token.italic).map(token => token.text).join('')).toBe(tokens[0].text);
});
