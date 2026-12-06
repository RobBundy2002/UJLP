const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const repo = path.resolve(__dirname, '../..');
const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: repo, encoding: 'utf8' })
    .split('\n').filter(file => /\.md$/i.test(file) && fs.existsSync(path.join(repo, file)));
const errors = [];
function slug(text) {
    return text.trim().toLowerCase().replace(/[^\p{L}\p{N}_ -]/gu, '').replace(/ /g, '-');
}
function anchors(file) {
    const seen = new Map();
    return new Set([...fs.readFileSync(file, 'utf8').matchAll(/^#{1,6}\s+(.+)$/gm)].map(([, title]) => {
        const key = slug(title);
        const previous = seen.get(key) || 0;
        seen.set(key, previous + 1);
        return previous === 0 ? key : `${key}-${previous}`;
    }));
}
function exactPath(target) {
    const relative = path.relative(repo, target);
    if (relative.startsWith('..') || path.isAbsolute(relative)) return false;
    let current = repo;
    for (const part of relative.split(path.sep).filter(Boolean)) {
        if (!fs.existsSync(current) || !fs.statSync(current).isDirectory() || !fs.readdirSync(current).includes(part)) return false;
        current = path.join(current, part);
    }
    return fs.existsSync(current);
}
function checkLocal(owner, target, fragment) {
    if (!exactPath(target)) errors.push(`${owner}: missing or incorrectly cased ${path.relative(repo, target)}`);
    else if (fragment && /\.md$/i.test(target) && !anchors(target).has(fragment)) errors.push(`${owner}: missing anchor #${fragment}`);
}
for (const file of files) {
    const source = fs.readFileSync(path.join(repo, file), 'utf8').replace(/^```[^\n]*\n[\s\S]*?^```\s*$/gm, '');
    for (const match of source.matchAll(/\]\(<?([^\s>)]+)>?(?:\s+"[^"]*")?\)|(?:src|href)="([^"]+)"/g)) {
        const href = match[1] || match[2];
        if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(href)) continue;
        const [target, fragment] = decodeURI(href).split('#');
        checkLocal(file, target ? path.resolve(repo, path.dirname(file), target) : path.resolve(repo, file), fragment);
    }
}
const wiki = process.argv[2];
if (wiki) {
    for (const file of fs.readdirSync(wiki).filter(file => file.endsWith('.md'))) {
        const source = fs.readFileSync(path.join(wiki, file), 'utf8');
        for (const [, href, fragment] of source.matchAll(/https:\/\/github\.com\/RobBundy2002\/UJLP\/(?:blob|tree)\/main\/([^\s)#]+)(?:#([^\s)]+))?/gi)) {
            checkLocal(`Wiki/${file}`, path.resolve(repo, decodeURI(href)), fragment);
        }
    }
}
if (errors.length) {
    console.error(errors.join('\n'));
    process.exitCode = 1;
} else console.log(`Checked ${files.length} Markdown files${wiki ? ' plus Wiki-to-repo links' : ''}.`);
