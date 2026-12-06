import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const context = {};
const data = fs.readFileSync('src/Data/journalData.js', 'utf8').replace(/export const\s+/g, 'const ');
vm.runInNewContext(data + '\ninventory = { issues, articles };', context);
const { issues, articles } = context.inventory;
const failures = [];
const report = ['# Editorial inventory and PDF comparison', ''];
const compact = text => text.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const textOnly = text => text.normalize('NFKD').toLowerCase().replace(/[^\p{L}]/gu, '');
const check = (condition, message) => { if (!condition) failures.push(message); };

async function readPdf(url) {
    const target = path.join('public', decodeURIComponent(url));
    const bytes = fs.readFileSync(target);
    if (bytes.subarray(0, 5).toString() !== '%PDF-') throw new Error(`${url} is not a PDF`);
    const task = getDocument({ data: new Uint8Array(bytes), verbosity: 0 });
    try {
        const pdf = await task.promise;
        const pages = [];
        for (let number = 1; number <= pdf.numPages; number += 1) {
            const page = await pdf.getPage(number);
            pages.push((await page.getTextContent()).items.map(item => item.str).join(' '));
        }
        return pages;
    } finally {
        await task.destroy();
    }
}

for (const issue of issues.filter(item => item.id !== 'all')) {
    report.push(`## ${issue.label}`, '');
    check(Boolean(issue.volume && issue.number && issue.publicationDate && issue.pdfPath && issue.overview), `${issue.id}: incomplete issue cover metadata`);
    const issuePages = await readPdf(issue.pdfPath);
    const ordered = articles.filter(article => article.issue === issue.id).sort((a, b) => a.articleNumber - b.articleNumber);
    const date = compact(issue.publicationDate);
    const cover = compact(issuePages[0]);
    check(cover.includes(`volume${issue.volume}`) && cover.includes(date) && cover.includes(`number${issue.number}`),
        `${issue.id}: issue PDF masthead and cover metadata disagree`);
    let offset = 0;
    let previousPage = null;
    for (const [index, article] of ordered.entries()) {
        const slug = article.pageLink.slice(1);
        const manuscript = JSON.parse(fs.readFileSync(`src/Data/articleTexts/${slug}.json`, 'utf8'));
        const pages = await readPdf(manuscript.sourcePdf);
        const range = article.pageRange.match(/^(\d+)[–-](\d+)$/);
        check(article.articleNumber === index + 1, `${slug}: article numbering has a gap`);
        check(range && +range[2] - +range[1] + 1 === pages.length, `${slug}: page range does not match standalone PDF`);
        if (range) {
            check(previousPage == null || +range[1] === previousPage + 1, `${slug}: page range is out of order`);
            previousPage = +range[2];
        }
        const first = compact(pages[0]);
        check(first.includes(compact(article.title)) && first.includes(compact(article.author)) && first.includes(date),
            `${slug}: article PDF title, author, or date differs from metadata`);
        check(pages.every((page, pageIndex) => compact(page) === compact(issuePages[offset + pageIndex] || '')),
            `${slug}: standalone PDF pages do not match the issue PDF in order`);
        offset += pages.length;
        report.push(`### ${article.title}`, '', `- ${article.author}, pp. ${article.pageRange}. ${pages.length} PDF pages.`);
        const pdfText = textOnly(pages.join(' '));
        const possibleDifferences = [];
        for (const section of manuscript.sections) {
            section.paragraphs.forEach((tokens, index) => {
                const raw = tokens.map(token => token.text || '').join('');
                const normalized = textOnly(raw);
                if (normalized.length < 50) return;
                const anchors = [normalized.slice(0, 45), normalized.slice(-45)];
                if (anchors.every(anchor => !pdfText.includes(anchor))) {
                    possibleDifferences.push(`${section.id} paragraph ${index + 1} — ${raw.trim().slice(0, 90)}…`);
                }
            });
        }
        report.push(`- Potential manuscript differences for editorial review: ${possibleDifferences.length}.`, '',
            ...possibleDifferences.map(line => `  - ${line}`), '');
    }
    check(offset === issuePages.length, `${issue.id}: combined PDF has unexpected or missing pages`);
}
report.push('## Checks', '', ...(failures.length ? failures.map(item => `- ${item}`) : ['All issue metadata and PDF package checks passed.']));
fs.mkdirSync('automation-results', { recursive: true });
fs.writeFileSync('automation-results/editorial-inventory.md', report.join('\n') + '\n');
console.log(failures.length ? failures.join('\n') : 'Issue packages passed. See automation-results/editorial-inventory.md for text review.');
if (failures.length) process.exitCode = 1;
