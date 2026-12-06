const assert = require('assert/strict');
const { chromium } = require('playwright');
const origin = process.env.SITE_URL || 'https://ujlawandpolitics.org';
(async () => {
    const browser = await chromium.launch();
    try {
        const page = await browser.newPage();
        if (process.env.EXPECTED_SITE_COMMIT) {
            const commit = process.env.EXPECTED_SITE_COMMIT;
            const url = new URL('/build-info.json', origin);
            url.searchParams.set('commit', commit);
            let actual;
            for (let attempt = 0; attempt < 8; attempt += 1) {
                const manifest = await page.request.get(url.href, { headers: { 'Cache-Control': 'no-cache' }, timeout: 10000 });
                if (manifest.ok()) actual = (await manifest.json().catch(() => ({}))).commit;
                if (actual === commit) break;
                await new Promise(resolve => setTimeout(resolve, 4000));
            }
            assert.equal(actual, commit, 'Unexpected deployed commit');
        }
        const headings = {
            '/': /law|politics/i, '/about': /become scholarship/i, '/jointheteam': /join/i,
            '/journal': /journal/i, '/journal/index': /carefully indexed/i, '/journal/issue/2026-1': /issue|volume/i,
            '/announcements': /announcements/i, '/unequalopportunity': /unequal opportunity/i, '/schoolhousesecrets': /schoolhouse secrets/i
        };
        for (const route of Object.keys(headings)) {
            const response = await page.goto(origin + route, { waitUntil: 'networkidle', timeout: 60000 });
            // GitHub Pages returns its 404 redirect shell for SPA deep links.
            assert(response.ok() || response.status() === 404, `${route}: HTTP ${response.status()}`);
            await page.locator('main').waitFor({ timeout: 30000 });
            assert.equal(new URL(page.url()).pathname, route, `${route}: route was lost during recovery`);
            assert(await page.locator('main').innerText(), `${route}: empty page`);
            assert(await page.getByRole('heading', { name: headings[route] }).count(), `${route}: expected content missing`);
            if (route.includes('/issue/')) {
                const href = await page.locator('a[href$=".pdf"]').first().getAttribute('href');
                const pdf = await page.request.get(new URL(href, origin).href);
                assert(pdf.ok(), 'Issue PDF request failed');
                assert((await pdf.body()).subarray(0, 5).toString() === '%PDF-', 'Issue download is not a PDF');
            }
            if (route === '/announcements') assert.equal(await page.getByText(/could not find the table|could not load recaps|recaps are unavailable|couldn’t load the archive/i).count(), 0, 'Recap API unavailable');
            console.log(`OK ${route}`);
        }
        await page.goto(origin + '/meetings');
        await page.waitForURL('**/announcements');
        const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
        for (const route of ['/journal/issue/2026-1?book=1', '/unequalopportunity', '/schoolhousesecrets']) {
            await mobile.goto(origin + route);
            const name = route.includes('/issue/') ? 'Open complete issue PDF' : 'Open original PDF';
            const link = mobile.getByRole('link', { name });
            await link.waitFor();
            const pdf = await mobile.request.get(new URL(await link.getAttribute('href'), origin).href);
            assert(pdf.ok() && (await pdf.body()).subarray(0, 5).toString() === '%PDF-', `${route}: mobile PDF unavailable`);
            assert.equal(await mobile.locator('.issue-book-dialog').count(), 0);
        }
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
