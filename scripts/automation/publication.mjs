import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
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
    check(Boolean(issue.volume && issue.number && issue.publicationDate && issue.overview), `${issue.id}: incomplete issue cover metadata`);
    const issuePages = issue.pdfPath ? await readPdf(issue.pdfPath) : null;
    const ordered = articles.filter(article => article.issue === issue.id).sort((a, b) => a.articleNumber - b.articleNumber);
    check(ordered.length > 0, `${issue.id}: empty issue`);
    const date = compact(issue.publicationDate);
    const matchesCover = cover => cover.includes(`volume${issue.volume}`) && cover.includes(date) && cover.includes(`number${issue.number}`);
    if (issuePages) check(matchesCover(compact(issuePages[0])),
        `${issue.id}: issue PDF masthead and cover metadata disagree`);
    let offset = 0;
    let previousPage = null;
    for (const [index, article] of ordered.entries()) {
        const slug = article.pageLink.slice(1);
        const manuscript = JSON.parse(fs.readFileSync(`src/Data/articleTexts/${slug}.json`, 'utf8'));
        const source = manuscript.sourcePdf;
        if (!issuePages || article.pdfPath) {
            check(article.pdfPath === source, `${slug}: public article link differs from the manuscript source`);
        }
        const word = /\.docx$/i.test(source) ? JSON.parse(execFileSync('python3', [
            'scripts/automation/docx-inventory.py', path.join('public', decodeURIComponent(source))
        ], { encoding: 'utf8' })) : null;
        const pages = word ? null : await readPdf(source);
        const pageCount = word ? word.pageCount : pages.length;
        const range = article.pageRange.match(/^(\d+)[–-](\d+)$/);
        check(article.articleNumber === index + 1, `${slug}: article numbering has a gap`);
        check(range && pageCount > 0 && +range[2] - +range[1] + 1 === pageCount, `${slug}: page range does not match standalone article`);
        if (range) {
            check(previousPage == null || +range[1] === previousPage + 1, `${slug}: page range is out of order`);
            if (word) check(+range[1] === word.start, `${slug}: wrong starting page in Word document`);
            previousPage = +range[2];
        }
        const first = compact(word ? word.body.slice(0, 1000) : pages[0]);
        check(first.includes(compact(article.title)) && first.includes(compact(article.author)) && compact(article.date) === date,
            `${slug}: article title, author, or date differs from metadata`);
        if (article.executiveEditors || article.editors) {
            const [lead, team] = [article.executiveEditors || [], article.editors || []];
            const credit = lead.join(', ') + ' (Executive Editor), ' + team.slice(0, -1).join(', ') + ', and ' + team.at(-1);
            check(lead.length > 0 && team.length > 0 && first.includes(compact(credit)),
                `${slug}: editorial credits differ from the first page of the published PDF`);
        }
        check(matchesCover(word ? compact(word.header) : first), `${slug}: article masthead differs from issue metadata`);
        if (issuePages) {
            check(pages && pages.every((page, pageIndex) => compact(page) === compact(issuePages[offset + pageIndex] || '')),
                `${slug}: standalone PDF pages do not match the issue PDF in order`);
        }
        offset += pageCount;
        report.push(`### ${article.title}`, '', `- ${article.author}, pp. ${article.pageRange}. ${pageCount} ${word ? 'saved Word' : 'PDF'} pages.`);
        const sourceText = textOnly(word ? word.body : pages.join(' '));
        const possibleDifferences = [];
        for (const section of manuscript.sections) {
            section.paragraphs.forEach((tokens, index) => {
                const raw = tokens.map(token => token.text || '').join('');
                const normalized = textOnly(raw);
                if (normalized.length < 50) return;
                const anchors = [normalized.slice(0, 45), normalized.slice(-45)];
                if (anchors.every(anchor => !sourceText.includes(anchor))) {
                    possibleDifferences.push(`${section.id} paragraph ${index + 1} — ${raw.trim().slice(0, 90)}…`);
                }
            });
        }
        report.push(`- Potential manuscript differences for editorial review: ${possibleDifferences.length}.`, '',
            ...possibleDifferences.map(line => `  - ${line}`), '');
    }
    if (issuePages) check(offset === issuePages.length, `${issue.id}: combined PDF has unexpected or missing pages`);
}
report.push('## Checks', '', ...(failures.length ? failures.map(item => `- ${item}`) : ['All issue metadata and PDF package checks passed.']));
fs.mkdirSync('automation-results', { recursive: true });
fs.writeFileSync('automation-results/editorial-inventory.md', report.join('\n') + '\n');
console.log(failures.length ? failures.join('\n') : 'Issue packages passed. See automation-results/editorial-inventory.md for text review.');
if (failures.length) process.exitCode = 1;
