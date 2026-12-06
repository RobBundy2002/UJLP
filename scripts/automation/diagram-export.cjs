const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const source = process.argv[2] || 'docs/ARCHITECTURE.md';
const output = process.argv[3] || 'automation-results/diagrams';
const dist = path.join(path.dirname(require.resolve('mermaid/package.json')), 'dist');

(async () => {
    const diagrams = [...fs.readFileSync(source, 'utf8').matchAll(/^```mermaid\n([\s\S]+?)^```/gm)];
    if (!diagrams.length) throw new Error(`No Mermaid diagrams in ${source}`);
    fs.mkdirSync(output, { recursive: true });
    const browser = await chromium.launch();
    try {
        const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: 1600, height: 1300 } });
        await page.route('http://diagram.local/**', route => {
            const pathname = new URL(route.request().url()).pathname;
            if (pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<style>body{margin:0}main{display:inline-block;padding:24px;background:white}svg{display:block}</style><main></main>' });
            const file = path.resolve(dist, '.' + pathname);
            return file.startsWith(dist + path.sep) && fs.existsSync(file)
                ? route.fulfill({ path: file, contentType: 'text/javascript' }) : route.abort();
        });
        await page.goto('http://diagram.local/');
        for (const [index, match] of diagrams.entries()) {
            const diagram = index + 1;
            const svg = await page.evaluate(async ({ diagram, text }) => {
                const { default: mermaid } = await import('/mermaid.esm.min.mjs');
                mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', flowchart: { useMaxWidth: false, htmlLabels: false } });
                const result = await mermaid.render(`ujlp-${diagram}`, text);
                document.querySelector('main').innerHTML = result.svg;
                await document.fonts.ready;
                return result.svg;
            }, { diagram, text: match[1] });
            const name = path.join(output, `architecture-${diagram}`);
            fs.writeFileSync(name + '.svg', svg);
            await page.locator('main').screenshot({ path: name + '.png' });
        }
        console.log(`Exported ${diagrams.length} diagrams as SVG and PNG.`);
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
