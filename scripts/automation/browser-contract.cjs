const assert = require('node:assert/strict');
const fs = require('node:fs');
const { withBrowser, openPage, views } = require('./browser.cjs');

const articles = ['/unequalopportunity', '/schoolhousesecrets'];
const issue = '/journal/issue/2026-1';
const checks = [
    ...views,
    ['mobile-issue-book-link', issue + '?book=1', 390, 844],
    ...articles.map(route => [route.slice(1), route, 390, 844]),
    ['desktop-reader', issue + '?book=1', 1280, 850],
    ['permanent-passage', issue + '?book=1&passage=unequalopportunity-section-1-0', 1280, 850],
    ['tablet-issue', issue, 768, 960],
    ['narrow-home', '/', 320, 800]
];

async function assertPdf(page, name) {
    const link = page.getByRole('link', { name });
    await link.waitFor();
    const response = await page.request.get(new URL(await link.getAttribute('href'), page.url()).href);
    assert(response.ok(), `PDF response failed: ${response.status()}`);
    assert.equal((await response.body()).subarray(0, 5).toString(), '%PDF-');
}

(async () => {
    const results = [];
    await withBrowser(async (browser, base) => {
        for (const view of checks) {
            const [name, route, width] = view;
            const page = await openPage(browser, base, view);
            try {
                assert.equal(new URL(page.url()).pathname, new URL(route, base).pathname);
                const actual = await page.evaluate(() => document.documentElement.scrollWidth);
                assert(actual <= width + 1, `${name}: content is ${actual}px wide at ${width}px`);
                if (route.startsWith(issue) && width <= 992) {
                    await assertPdf(page, 'Open complete issue PDF');
                    assert.equal(await page.getByRole('dialog').count(), 0);
                }
                if (articles.includes(route)) await assertPdf(page, 'Open original PDF');
                if (name === 'desktop-reader') {
                    const book = page.getByRole('dialog');
                    await book.waitFor();
                    await page.locator('.issue-book-dialog[data-pagination-ready="true"]').waitFor();
                    await book.getByRole('button', { name: 'Next book pages' }).click();
                    await book.getByRole('button', { name: 'Previous book pages' }).click();
                }
                if (name === 'permanent-passage') {
                    await page.locator('[data-page-index] [data-paragraph="unequalopportunity-section-1-0"][data-linked]').first().waitFor();
                }
                results.push({ name, result: 'pass' });
            } catch (error) {
                results.push({ name, result: 'fail', message: error.message });
                console.error(error.message);
                process.exitCode = 1;
            } finally {
                await page.context().close();
            }
        }
    });
    fs.mkdirSync('automation-results', { recursive: true });
    fs.writeFileSync(`automation-results/browser-${process.env.BROWSER || 'chromium'}.json`, JSON.stringify(results, null, 2));
    console.log(`${results.filter(item => item.result === 'pass').length}/${results.length} browser contracts passed.`);
})().catch(error => { console.error(error); process.exitCode = 1; });
