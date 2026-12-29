const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const build = path.resolve(__dirname, '../build');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.pdf': 'application/pdf' };
const server = http.createServer((req, res) => {
    const file = path.resolve(build, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
    if (!file.startsWith(build + path.sep)) return res.writeHead(403).end();
    const target = fs.existsSync(file) && fs.statSync(file).isFile() ? file : path.join(build, 'index.html');
    res.setHeader('Content-Type', types[path.extname(target)] || 'application/octet-stream');
    fs.createReadStream(target).pipe(res);
});
const userId = '00000000-0000-4000-8000-000000000011';
const session = { access_token: 'local-book-test', user: { id: userId, email: 'reader@example.test' }, ujlpSessionStartedAt: Date.now(), ujlpSessionExpiresAt: Date.now() + 3600000 };
(async () => {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const base = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch();
    try {
        const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
        context.setDefaultTimeout(10000);
        await context.addInitScript(value => {
            if (location.protocol.startsWith('http') && !sessionStorage.getItem('book-test-seeded')) {
                localStorage.setItem('ujlp_alumni_session', JSON.stringify(value));
                sessionStorage.setItem('book-test-seeded', '1');
            }
        }, session);
        const following = new Set();
        let comments = [];
        // All authenticated operations are mocked: this test never writes to production.
        await context.route('**/rest/v1/**', async route => {
            const req = route.request();
            const url = new URL(req.url());
            const table = url.pathname.split('/').pop();
            let data = [];
            if (table === 'alumni_profiles') data = [{ id: userId, user_id: userId, full_name: 'Book Reader', status: 'current' }];
            if (table === 'journal_follows') {
                if (req.method() === 'POST') following.add(req.postDataJSON().author);
                if (req.method() === 'DELETE') following.delete(url.searchParams.get('author').slice(3));
                data = [...following].map(author => ({ author }));
            }
            if (table === 'journal_discussion') {
                if (req.method() === 'POST') comments.push({ ...req.postDataJSON(), id: 'comment-1', created_at: new Date().toISOString() });
                if (req.method() === 'DELETE') comments = comments.filter(item => item.id !== url.searchParams.get('id').slice(3));
                data = comments;
            }
            await route.fulfill({ json: data });
        });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto(`${base}/journal/issue/2026-1`);
        await page.getByRole('button', { name: 'Open book reader' }).click();
        const book = page.getByRole('dialog', { name: 'Volume 1 · Issue 1' });
        await book.waitFor();
        await page.waitForFunction(() => document.querySelector('.issue-book-dialog')?.dataset.paginationReady === 'true');
        assert.equal(await book.locator('.book-main .book-leaf').count(), 2);
        await book.getByRole('button', { name: 'Save to my bookshelf' }).click();
        await book.getByRole('button', { name: 'On your bookshelf ✓' }).waitFor();
        await book.locator('.book-spread').focus();
        await page.keyboard.press('ArrowRight');
        await page.waitForFunction(() => document.querySelector('.book-navigation [role=status]').textContent.startsWith('3–4'));
        await book.getByRole('button', { name: /^Chapter 1:/ }).click();
        await book.getByRole('button', { name: 'Follow Derek Tsai', exact: true }).click();
        assert(following.has('Derek Tsai'));
        await book.getByRole('button', { name: 'Notebook', exact: true }).click();
        await book.getByLabel('Notes for this article').fill('Private note: compare legal access and lived inclusion.');
        await book.getByRole('button', { name: 'Close book tools' }).click();
        await book.locator('.book-spread [data-page-index]').first().locator('.book-page-number').click();
        await book.getByRole('button', { name: 'Remove ribbon', exact: true }).click();
        assert.equal(await book.getByRole('button', { name: 'Remove ribbon', exact: true }).count(), 0);
        await book.getByRole('button', { name: 'Table of Contents', exact: true }).click();
        await book.getByRole('button', { name: 'Quick flip preview' }).click();
        await book.getByRole('button', { name: 'Article 2', exact: true }).click();
        assert((await book.locator('.book-tools').innerText()).includes('Schoolhouse Secrets'));
        await book.getByRole('button', { name: 'Read this article' }).click();
        await page.waitForFunction(() => {
            const page = document.querySelector('[data-page-index] .book-leaf-scroll');
            const probe = document.querySelector('.book-pagination-probe');
            return page?.clientWidth && probe?.style.getPropertyValue('--book-measure-width') === `${page.clientWidth}px`;
        });
        const paragraph = book.locator('.book-spread [data-page-index] [data-paragraph] > p').first();
        async function selectPassage() {
            return paragraph.evaluate(element => {
                const node = document.createTreeWalker(element, NodeFilter.SHOW_TEXT).nextNode();
                const range = document.createRange();
                range.setStart(node, 0);
                range.setEnd(node, Math.min(12, node.length));
                window.getSelection().removeAllRanges();
                window.getSelection().addRange(range);
                element.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
                return element.parentElement.dataset.paragraph;
            });
        }
        const passageId = await selectPassage();
        await book.getByRole('button', { name: 'Highlight selection' }).click();
        await paragraph.locator('.book-text-highlight').first().waitFor();
        await selectPassage();
        await book.getByRole('button', { name: 'Comment on passage' }).click();
        await book.getByLabel('Your comment').fill('A comment on the selected passage.');
        await book.getByRole('button', { name: 'Post comment' }).click();
        const passageLink = book.getByRole('link', { name: 'Jump to passage' });
        await passageLink.waitFor();
        assert((await passageLink.getAttribute('href')).endsWith(`passage=${passageId}`));
        const linkedPage = await context.newPage();
        await linkedPage.goto(base + await passageLink.getAttribute('href'));
        await linkedPage.locator(`[data-page-index] [data-paragraph="${passageId}"][data-linked]`).first().waitFor();
        await linkedPage.close();
        await book.getByRole('button', { name: 'Delete my comment', exact: true }).click();
        await passageLink.waitFor({ state: 'detached' });
        await book.getByRole('button', { name: 'Close book tools' }).click();
        await book.getByRole('button', { name: 'Search issue', exact: true }).click();
        await book.getByLabel('Search inside this issue').fill('Swanson');
        await book.locator('.book-search-result').first().waitFor();
        await book.locator('.book-search-result').first().click();
        await book.locator('.book-spread mark').first().waitFor();
        await book.getByRole('button', { name: 'Close book tools' }).click();
        await book.getByRole('button', { name: 'Discussion', exact: true }).click();
        await book.getByLabel('Your comment').fill('Which institutional changes made admission more meaningful?');
        await book.getByRole('button', { name: 'Post comment', exact: true }).click();
        await book.locator('.book-discussion article').filter({ hasText: 'Which institutional changes' }).waitFor();
        await book.getByRole('button', { name: 'Delete my comment', exact: true }).click();
        await page.waitForFunction(() => document.querySelectorAll('.book-discussion article').length === 0);
        await book.getByRole('button', { name: 'Close book tools' }).click();
        await book.getByRole('button', { name: 'Closing page', exact: true }).click();
        await book.getByRole('heading', { name: 'Keep the conversation going.' }).waitFor();
        assert.equal(await book.locator('.book-spread [data-page-index]').count(), 1);
        assert.equal((await book.locator('[data-page-index] .book-closing-actions > :last-child').textContent()).trim(), 'Mark issue as finished');

        const finish = book.getByRole('button', { name: 'Mark issue as finished' });
        while (!(await finish.count())) await book.getByRole('button', { name: 'Next book pages' }).click();
        await finish.click();
        await book.getByRole('heading', { name: 'Issue finished ✓' }).waitFor();
        await book.getByRole('button', { name: 'Close book tools' }).click();
        await book.getByRole('button', { name: 'Close book', exact: true }).click();
        await book.waitFor({ state: 'hidden' });
        await page.getByRole('button', { name: 'Open book reader' }).click();
        await book.getByRole('button', { name: 'Closing page', exact: true }).click();
        await book.getByRole('heading', { name: 'Keep the conversation going.' }).waitFor();
        await book.getByRole('button', { name: /^Chapter 1:/ }).click();
        await book.getByRole('button', { name: 'Notebook', exact: true }).click();
        assert.equal(await book.getByLabel('Notes for this article').inputValue(), 'Private note: compare legal access and lived inclusion.');
        await book.getByRole('button', { name: 'Close book tools' }).click();
        await page.screenshot({ path: '/tmp/ujlp-book-desktop.png', animations: 'disabled' });
        await book.getByRole('button', { name: 'Closing page', exact: true }).click();
        const bookshelf = book.getByRole('link', { name: 'Your bookshelf' });
        while (!(await bookshelf.count())) await book.getByRole('button', { name: 'Next book pages' }).click();
        await bookshelf.click();
        await page.waitForURL('**/my-reading');
        await page.locator('.personal-issue-book').waitFor();
        assert((await page.locator('.my-reading-page').innerText()).includes('Derek Tsai'));
        await page.getByRole('heading', { name: 'Book Reader’s Reading Room' }).waitFor();
        await page.getByRole('heading', { name: 'Authors You Follow' }).waitFor();
        await page.getByRole('img', { name: /Journal cover: Volume 1, Issue 1/ }).waitFor();
        await page.locator('.reading-notebook summary').click();
        const shelfNote = page.getByRole('textbox', { name: 'Your notes', exact: true });
        assert.equal(await shelfNote.inputValue(), 'Private note: compare legal access and lived inclusion.');
        await shelfNote.fill('Updated in the Reading Room.');
        await page.reload();
        await page.locator('.reading-notebook summary').click();
        assert.equal(await shelfNote.inputValue(), 'Updated in the Reading Room.');

        await page.locator('.personal-issue-book').click();
        await book.waitFor();
        await page.evaluate(() => localStorage.removeItem('ujlp_alumni_session'));
        await page.reload();
        await book.waitFor();
        assert.equal(await book.getByRole('button', { name: 'Save to my bookshelf', exact: true }).count(), 0);
        await book.getByRole('button', { name: 'Notebook', exact: true }).click();
        await book.getByRole('link', { name: 'Sign in to keep private notes' }).waitFor();
        assert.equal(await book.getByLabel('Notes for this article').count(), 0);
        await book.getByRole('button', { name: 'Close book tools' }).click();
        {
            const width = 1440;
            await page.setViewportSize({ width, height: 900 });
            await page.emulateMedia({ reducedMotion: 'no-preference' });
            await book.locator('.book-spread').focus();
            await page.keyboard.press('Home');
            await book.getByRole('button', { name: 'Next book pages' }).click();
            await book.locator('.book-turn-stage .book-turning-sheet.turn-forward').waitFor();
            assert.equal(await book.locator('.book-turn-stage').evaluate(stage => getComputedStyle(stage).overflow), 'clip');
            await book.locator('.book-turning-sheet').waitFor({ state: 'detached' });
            await book.getByRole('button', { name: 'Previous book pages' }).click();
            await book.locator('.book-turning-sheet.turn-backward').waitFor();
            await book.locator('.book-turning-sheet').waitFor({ state: 'detached' });
        }
        await page.emulateMedia({ reducedMotion: 'reduce' });
        for (const width of [1440, 1024]) {
            await page.setViewportSize({ width, height: 900 });
            await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
            await book.locator('.book-spread').focus();
            await page.keyboard.press('Home');
            const paragraphs = new Map();
            let turns = 0;
            let chapterSharesPage = false;
            let shelbyStartsPage = false;
            while (true) {
                const overflow = await book.locator('.book-main:not(.book-main-closing) .book-spread .book-leaf-scroll').evaluateAll(elements => elements.map(element => ({ page: element.getAttribute('aria-label'), height: element.clientHeight, content: element.scrollHeight })).filter(element => element.content > element.height + 1));
                assert.deepEqual(overflow, [], `Every book page fits at ${width}`);
                assert.equal(await book.getByRole('button', { name: 'Discuss this article' }).count(), 0);
                assert.equal(await book.getByRole('link', { name: 'Standalone reader' }).count(), 0);
                if (await book.locator('.book-spread .book-leaf-scroll').evaluateAll(leaves =>
                    leaves.some(leaf => leaf.querySelector('.book-chapter-heading') && leaf.querySelector('[data-paragraph]'))
                )) chapterSharesPage = true;
                if (await book.locator('.book-spread [data-page-index] .book-leaf-scroll').evaluateAll(leaves =>
                    leaves.some(leaf => leaf.firstElementChild?.matches('.book-chapter-heading') &&
                        leaf.firstElementChild.textContent.includes('Shelby Eliasek'))
                )) shelbyStartsPage = true;
                const parts = await book.locator('.book-spread section[data-paragraph]').evaluateAll(elements => elements.map(element => [element.dataset.paragraph, element.querySelector('p').textContent]));
                for (const [id, text] of parts) paragraphs.set(id, (paragraphs.get(id) || '') + text);
                if (await book.locator('.book-turn-next').isDisabled()) break;
                const before = await book.locator('.book-navigation [role=status]').textContent();
                await book.getByRole('button', { name: 'Next book pages' }).click();
                await page.waitForFunction(previous => document.querySelector('.book-navigation [role=status]').textContent !== previous, before);
                assert(++turns < 400, 'Pagination reaches the end');
            }
            assert(shelbyStartsPage, 'Shelby starts on a fresh page');
            if (width === 1440) assert(chapterSharesPage, 'Chapter content flows onto the same leaf as adjacent text');
            for (const slug of ['unequalopportunity', 'schoolhousesecrets']) {
                const manuscript = require(`../src/Data/articleTexts/${slug}.json`);
                manuscript.sections.forEach(section => section.paragraphs.forEach((tokens, index) => {
                    assert.equal(paragraphs.get(`${slug}-${section.id}-${index}`), tokens.map(token => token.text || String(token.note || '')).join(''), `Every character and citation is preserved at ${width}: ${slug}/${section.id}/${index}`);
                }));
            }
            await book.getByRole('button', { name: /^Chapter 1:/ }).click();
            if (width === 1440) await page.screenshot({ path: '/tmp/ujlp-book-fitted-desktop.png', animations: 'disabled' });
            console.log(`Fitted and lossless: ${width}, ${turns + 1} book views`);
        }
        for (const width of [768, 390, 320]) {
            await page.setViewportSize({ width, height: 900 });
            await page.goto(`${base}/journal/issue/2026-1?book=1`);
            const pdf = page.getByRole('link', { name: 'Open complete issue PDF' });
            await pdf.waitFor();
            assert.match(await pdf.getAttribute('href'), /\.pdf$/i);
            assert.equal(await book.count(), 0);
            assert.equal(await page.getByRole('button', { name: 'Open book reader' }).count(), 0);
        }
        for (const route of ['/unequalopportunity', '/schoolhousesecrets']) {
            await page.goto(base + route);
            const pdf = page.getByRole('link', { name: 'Open original PDF' });
            await pdf.waitFor();
            const pdfUrl = await pdf.getAttribute('href');
            assert.match(pdfUrl, /\.pdf$/i);
            const response = await context.request.get(base + pdfUrl);
            assert.equal(response.ok(), true);
            assert.match(response.headers()['content-type'], /application\/pdf/);
            assert.equal(await page.getByRole('button', { name: /^About / }).count(), 0);
            assert(await page.locator('.article-meta .article-author-mobile').isVisible());
        }
        await page.goto(`${base}/journal/issue/2026-2`);
        const entries = page.locator('.issue-masthead li');
        await entries.first().waitFor();
        assert.equal(await entries.count(), 6);
        const credits = await entries.evaluateAll(items => items.map(item => ({
            author: item.querySelector('.issue-masthead-name').textContent,
            path: item.querySelector('.issue-masthead-article').getAttribute('href'),
            roles: [...item.querySelectorAll('.article-credits dt')].map(term => term.textContent),
            names: [...item.querySelectorAll('.article-credits dd')].map(names => names.textContent)
        })));
        for (const entry of credits) {
            assert.match(entry.roles[0], /^Executive Editors?$/);
            assert.match(entry.roles[1], /^Editors?$/);
            assert.equal(entry.names.filter(Boolean).length, 2);
        }
        assert(await page.locator('.issue-masthead').evaluate(node => node.scrollWidth <= node.clientWidth), 'Mobile masthead fits');
        const paths = credits.map(entry => entry.path);
        assert.equal(new Set(paths).size, 6);
        assert.deepEqual(await page.locator('.issue-edition-list h3 a').evaluateAll(links => links.map(link => link.getAttribute('href'))), paths);
        assert.equal(await page.locator('.issue-edition-featured h2 a').getAttribute('href'), paths[0]);
        const articlePage = await context.newPage();
        articlePage.on('pageerror', error => errors.push(error.message));
        for (const [index, entry] of credits.entries()) {
            assert.match(entry.path, /^\/[a-z0-9-]+$/);
            await articlePage.setViewportSize({ width: 375, height: 812 });
            await articlePage.goto(base + entry.path);
            await articlePage.locator('.article-reader-text p').first().waitFor();
            assert.equal(await articlePage.locator('.article-author-mobile').textContent(), entry.author);
            assert.deepEqual(await articlePage.locator('.article-credits dd').allTextContents(), entry.names);
            assert(await articlePage.evaluate(() => document.documentElement.scrollWidth <= innerWidth), entry.path);
            if (entry.path === '/who-gets-a-clean-slate-volume-2') {
                assert.equal(await articlePage.locator('.article-table tbody tr').count(), 6);
                assert.equal(await articlePage.locator('.article-table tbody tr').first().locator('td').last().textContent(), 'The judge, unless the defendant objects');
            }
            const pdf = await articlePage.getByRole('link', { name: 'Open original PDF' }).getAttribute('href');
            assert.match(pdf, /\.pdf$/i);
            const response = await context.request.get(base + pdf);
            assert.match(response.headers()['content-type'], /application\/pdf/);
            await articlePage.setViewportSize({ width: 1280, height: 900 });
            await articlePage.getByRole('tab', { name: 'Original PDF' }).waitFor();
            assert.equal(await articlePage.locator('.article-desktop-contents button:empty').count(), 0);
            if (index < paths.length - 1) assert.equal(await articlePage.getByRole('link', { name: /^Next article/ }).getAttribute('href'), paths[index + 1]);
        }
        await articlePage.close();
        await page.setViewportSize({ width: 1280, height: 1300 });
        await page.locator('.issue-masthead').evaluate(node => node.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await page.setViewportSize({ width: 1024, height: 768 });
        await page.getByRole('button', { name: 'Open book reader' }).click();
        const december = page.locator('.issue-book-dialog[data-pagination-ready="true"]');
        await december.waitFor();
        const spread = december.locator('.book-spread [data-page-index]');
        for (const [index, entry] of credits.entries()) {
            await december.getByRole('button', { name: new RegExp(`^Chapter ${index + 1}:`) }).click();
            await spread.locator('.book-author-byline').getByText(entry.author, { exact: true }).waitFor();
            assert.deepEqual(await spread.locator('.article-credits dt').allTextContents(), entry.roles);
            assert.deepEqual(await spread.locator('.article-credits dd').allTextContents(), entry.names, entry.author);
            assert(await spread.locator('.book-leaf-scroll').evaluateAll(leaves =>
                leaves.every(leaf => leaf.scrollHeight <= leaf.clientHeight + 1)
            ), `Chapter ${index + 1} credits fit`);
        }
        assert.deepEqual(errors, []);
        console.log('PASS: desktop spreads, mobile PDF access, keyboard turns, chapter tabs, manuscript search, preview, follow, private notes, ribbon, discussion, closing page, bookshelf and December editorial credits.');
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
