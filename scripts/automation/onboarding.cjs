const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const base = process.env.UJLP_FIXTURE_URL || 'http://127.0.0.1:3000';

(async () => {
    const browser = await chromium.launch();
    try {
        const page = await browser.newPage();
        const backendRequests = [];
        await page.route('**/*.supabase.co/**', route => {
            backendRequests.push(new URL(route.request().url()).hostname);
            return route.abort();
        });
        await page.goto(base + '/__dev');
        await page.getByRole('heading', { name: 'UJLP developer gallery' }).waitFor();
        for (const state of ['empty', 'loading', 'error']) {
            await page.getByLabel('State').selectOption(state);
            await page.getByText(state === 'empty' ? 'No results found.' : state === 'loading' ? 'Loading results…' : 'Unable to load results. Try again.').waitFor();
        }
        await page.getByRole('button', { name: 'Fixture Member' }).click();
        await page.getByRole('link', { name: 'Member portal' }).click();
        await page.getByRole('heading', { name: 'UJLP Network', exact: true }).waitFor();
        assert.equal(await page.getByRole('button', { name: 'Make a post' }).count(), 1);
        await page.goto(base + '/__dev');
        await page.getByRole('button', { name: 'Fixture Admin' }).click();
        await page.getByRole('link', { name: 'Member portal' }).click();
        await page.getByRole('button', { name: 'Calendar', exact: true }).click();
        await page.getByRole('button', { name: 'Add event' }).waitFor();
        await page.goto(base + '/__dev');
        await page.getByRole('button', { name: 'Guest' }).click();
        await page.getByRole('link', { name: 'Member portal' }).click();
        await page.waitForURL('**/alumni/signin');
        assert.deepEqual(backendRequests, []);
        console.log('Fixture onboarding passed for guest, member, and admin.');
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
