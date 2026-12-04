import React, { useState } from 'react';

const citations = [
    {
        command: '/case', title: 'Reported cases', rule: 'Rule 10',
        description: 'Include the case name, reporter volume and abbreviation, first page, and year. Include the court when the reporter does not identify it.',
        template: '[Case name], [Volume] [Reporter] [First page] ([Court if needed] [Year]).',
        example: 'Brown v. Bd. of Educ., 347 U.S. 483 (1954).',
        source: '2-200'
    },
    {
        command: '/pin', title: 'Pinpoint citations', rule: 'Rule 10.2–10.3',
        description: 'In a full case citation, put the specific page after the first page. Use the page that supports the proposition you cite.',
        template: '[Case name], [Volume] [Reporter] [First page], [Pinpoint page] ([Year]).',
        example: 'Brown v. Bd. of Educ., 347 U.S. 483, 495 (1954).',
        source: '2-200'
    },
    {
        command: '/statute', title: 'Federal statutes', rule: 'Rule 12',
        description: 'Give the U.S. Code title and section. Include the subsection when you are relying on a specific provision.',
        template: '[Title] U.S.C. § [Section]([Subsection]).',
        example: '28 U.S.C. § 1332(a).',
        source: '2-300'
    },
    {
        command: '/article', title: 'Law review articles', rule: 'Rule 16',
        description: 'For a consecutively paginated journal, give the author, article title, journal volume and abbreviation, first page, and year. Add a pinpoint page when citing a specific passage.',
        template: '[Author], [Article title], [Volume] [Journal abbreviation] [First page], [Pinpoint page] ([Year]).',
        example: 'Susan P. Sturm, A Normative Theory of Public Law Remedies, 79 Geo. L.J. 1355 (1991).',
        source: '3-800'
    },
    {
        command: '/short', title: 'Short-form case citations', rule: 'Rule 10.9',
        description: 'After the full citation, use a recognizable short case name when the reader can easily identify the earlier citation.',
        template: '[Short case name], [Volume] [Reporter] at [Pinpoint page].',
        example: 'Brown, 347 U.S. at 495.',
        source: '6-500'
    },
    {
        command: '/id', title: 'Using Id.', rule: 'Rule 4.1',
        description: 'Use Id. when referring to the same authority as the immediately preceding citation and that citation contains only one authority. Add “at” and the page if the pinpoint changes.',
        template: 'Id. at [New pinpoint page].',
        example: 'Id. at 495.',
        source: '6-500'
    },
    {
        command: '/signal', title: 'Introductory signals', rule: 'Rule 1.2',
        description: 'Use See when the authority supports the proposition by inference. A citation can stand without a signal when the authority directly states the proposition.',
        template: 'See [Citation].',
        source: '6-300'
    }
];

export default function BluebookReference() {
    const [query, setQuery] = useState('');
    const [copyStatus, setCopyStatus] = useState('');
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const results = citations.filter(entry => {
        const searchable = [entry.command, entry.title, entry.rule, entry.description].join(' ').toLowerCase();
        return terms.every(term => searchable.includes(term));
    });

    async function copyTemplate(entry) {
        setCopyStatus('');
        try {
            await navigator.clipboard.writeText(entry.template);
        } catch {
            setCopyStatus('Clipboard unavailable. Select and copy the template text.');
        }
    }

    return <details className="alumni-resource-card alumni-citation-reference">
        <summary>Bluebook Quick Reference</summary>
        <p>Look up common citations while drafting or cite-checking. Templates copy as plain text. Apply law-review typeface rules in your manuscript.</p>
        <label>Search rules or shortcuts
            <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Try /case, /id, or pinpoint" />
        </label>
        <div className="alumni-citation-shortcuts" aria-label="Citation shortcuts">
            {citations.map(entry => <button key={entry.command} type="button" aria-pressed={query === entry.command}
                onClick={() => setQuery(query === entry.command ? '' : entry.command)}>{entry.command}</button>)}
        </div>
        {copyStatus && <p role="status">{copyStatus}</p>}
        {!results.length && <p role="status">No matching rules. Try a different term or select a shortcut.</p>}
        {results.map(entry => <article className="alumni-citation-entry" key={entry.command}>
            <h3>{entry.title}</h3>
            <p>{entry.rule} · {entry.description}</p>
            <code>{entry.template}</code>
            {entry.example && <p>Example: {entry.example}</p>}
            <div>
                <button type="button" onClick={() => copyTemplate(entry)}>Copy template</button>
                <a href={`https://www.law.cornell.edu/citation/${entry.source}`}>Read the citation guide</a>
            </div>
        </article>)}
    </details>;
}
