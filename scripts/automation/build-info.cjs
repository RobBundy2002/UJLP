const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { version } = require('../../package.json');
const directory = process.argv[2] || 'build';
const sha = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const tag = process.env.RELEASE_TAG || (process.env.GITHUB_REF_TYPE === 'tag' ? process.env.GITHUB_REF_NAME : null);
if (tag && tag !== `v${version}`) throw new Error(`Release tag ${tag} disagrees with package version ${version}`);
const releaseHeading = new RegExp(`^## +\\[?v?${version.replaceAll('.', '\\.')}\\b`, 'm');
if (!releaseHeading.test(fs.readFileSync('CHANGELOG.md', 'utf8'))) {
    throw new Error(`CHANGELOG.md does not contain a release heading for ${version}`);
}
const lock = require('../../package-lock.json');
if (lock.version !== version || lock.packages[''].version !== version) throw new Error('Package and lockfile versions differ.');
fs.writeFileSync(path.join(directory, 'build-info.json'), JSON.stringify({
    version,
    commit: sha,
    builtAt: new Date().toISOString(),
    ...(tag ? { tag } : {})
}, null, 2) + '\n');
