import React from 'react';

export default function IssueCover({ issue }) {
    const published = issue.publicationDate || issue.label;
    return <div className="issue-landing-cover" role="img" aria-label={`Journal cover: Volume ${issue.volume}, Issue ${issue.number}, ${published}`}>
        <span>University of Virginia</span>
        <strong>Undergraduate<br />Journal of<br /><em>Law &amp; Politics</em></strong>
        <div className="issue-cover-monogram" aria-hidden="true">UJLP</div>
        <div><span>Volume {issue.volume} · Issue {issue.number}</span><span>{published}</span></div>
    </div>;
}
