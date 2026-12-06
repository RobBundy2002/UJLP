const fs = require('node:fs');
const { jobs } = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const build = jobs.find(job => job.name === 'Build');
const deploy = jobs.find(job => job.name === 'Deploy');
function elapsed(start, end) {
    const delta = Date.parse(end) - Date.parse(start);
    return Number.isFinite(delta) && delta >= 0 ? `${Math.round(delta / 1000)} seconds` : 'Unavailable';
}
const rows = [
    ['Queue', elapsed(process.env.QUEUED_AT, process.env.STARTED_AT)],
    ['Build', elapsed(build?.started_at, build?.completed_at)],
    ['Deploy', elapsed(deploy?.started_at, deploy?.completed_at)],
    ['Queued through end of live checks', elapsed(process.env.QUEUED_AT, new Date().toISOString())]
];
const report = ['## Deployment timing', '', '| Stage | Duration |', '| --- | --- |', ...rows.map(([name, value]) => `| ${name} | ${value} |`), ''].join('\n');
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
console.log(report);
