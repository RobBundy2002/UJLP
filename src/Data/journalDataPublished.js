import * as base from './journalDataBase';
import { volume2Issue1, volume2Articles } from './volume2Issue1';

export const issues = [base.issues[0], volume2Issue1, ...base.issues.slice(1)];
export const articles = [...base.articles, ...volume2Articles];
export const researchAreas = base.researchAreas;
export const getIssueLabel = issueId => {
    const issue = issues.find(item => item.id === issueId);
    if (!issue || issue.id === 'all') return issue?.label || 'Latest Issue';
    const year = issue.publicationDate?.match(/\d{4}/)?.[0] || issue.id.split('-')[0];
    return `${year} · Volume ${issue.volume || 1} · Issue ${issue.number || 1}`;
};
