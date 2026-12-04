import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import ArticleLibrary from '../Components/ArticleLibrary';
import ParticleBackground from '../Components/ParticleBackground';
import { articles, researchAreas } from '../Data/journalData';

const editorialWorkflow = [
    ['Intake', 'Published work is tagged by issue, author, and research field.'],
    ['Field map', 'Topics are connected to the legal questions they share.'],
    ['Reader path', 'Each field page becomes a guided route into the scholarship.']
];

function PublicationIndex() {
    const fieldEntries = useMemo(() => Object.entries(researchAreas).map(([slug, area]) => ({
        slug,
        area,
        articles: articles
            .filter(article => article.researchSlug === slug)
            .sort((left, right) => left.articleNumber - right.articleNumber)
    })), []);

    return (
        <div className="publication-index-page jh-page fade-in">
            <section className="publication-index-hero"><ParticleBackground /><div className="section-content">
                <p>UJLP · Permanent archive</p><h1>Every article,<br /><em>carefully indexed.</em></h1>
                <span>A complete record of published undergraduate scholarship, its authors, fields, and journal issues.</span>
            </div></section>
            <section className="publication-index-body"><div className="section-content">
                <div className="field-index-console" aria-label="Research field visual index">
                    <div className="field-index-workflow">
                        <div className="field-index-panel-heading">
                            <span>Index workflow</span>
                            <strong>From article to field route</strong>
                        </div>
                        <ol>
                            {editorialWorkflow.map(([label, description], index) => (
                                <li key={label}>
                                    <span>{String(index + 1).padStart(2, '0')}</span>
                                    <div>
                                        <strong>{label}</strong>
                                        <p>{description}</p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </div>
                    <div className="field-topic-board">
                        <div className="field-index-panel-heading">
                            <span>Topic matrix</span>
                            <strong>Questions behind the archive</strong>
                        </div>
                        <div className="field-topic-grid">
                            {fieldEntries.map(({ slug, area }) => (
                                <article key={slug}>
                                    <span>{area.axis}</span>
                                    <h2><Link to={`/research/${slug}`}>{area.name}</Link></h2>
                                    <p>{area.signal}</p>
                                    <div>{area.relatedTopics.map(topic => <small key={topic}>{topic}</small>)}</div>
                                </article>
                            ))}
                        </div>
                    </div>
                </div>
                <ArticleLibrary />
            </div></section>
        </div>
    );
}

export default PublicationIndex;
