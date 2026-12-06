const fs = require('node:fs');

const path = 'automation-results/links.md';
const report = fs.readFileSync(path, 'utf8');
const byCategory = { 'Confirmed failures': [], 'Access or rate-limit responses': [], 'Transient responses': [] };
for (const line of report.split('\n')) {
    const failure = line.match(/^\* \[(\d{3}|[^\]]+)\] <([^>]+)>/);
    if (!failure) continue;
    const [, code, href] = failure;
    const summary = `- ${code} <${href}>`;
    if (['401', '403', '429', '999'].includes(code)) byCategory['Access or rate-limit responses'].push(summary);
    else if (/^5\d\d$|timeout/i.test(code)) byCategory['Transient responses'].push(summary);
    else byCategory['Confirmed failures'].push(summary);
}
const markdown = Object.entries(byCategory).map(([heading, lines]) =>
    `### ${heading}\n\n${[...new Set(lines)].join('\n') || 'None.'}`).join('\n\n');
fs.writeFileSync('automation-results/link-triage.md', markdown + '\n');
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown + '\n');
console.log(markdown);
if (byCategory['Confirmed failures'].length) process.exitCode = 1;
