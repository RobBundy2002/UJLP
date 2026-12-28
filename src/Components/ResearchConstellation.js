import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { articles, researchAreas } from '../Data/journalData';

const topics = [
    { id: 'civil-rights', label: 'Civil Rights Law', short: 'Civil Rights', lens: 'Field', fieldSlug: 'civil-rights-law', article: 'Unequal Opportunity', author: 'Derek Tsai', researchTo: '/research/civil-rights-law', position: { left: '16%', top: '23%' } },
    { id: 'education', label: 'Education Law', short: 'Education', lens: 'Field', fieldSlug: 'education-law', article: 'Schoolhouse Secrets', author: 'Shelby Eliasek', researchTo: '/research/education-law', position: { left: '50%', top: '17%' } },
    { id: 'criminal-justice', label: 'Criminal Justice', short: 'Criminal Justice', lens: 'Field', fieldSlug: 'criminal-justice', article: 'Justice on the Waitlist', author: 'Ian Gilstrap', researchTo: '/research/criminal-justice', position: { left: '84%', top: '23%' } },
    { id: 'environmental-law', label: 'Environmental Law', short: 'Environment', lens: 'Field', fieldSlug: 'environmental-law', article: 'Redefining “Waters of the United States”', author: 'Caroline South', researchTo: '/research/environmental-law', position: { left: '15%', top: '74%' } },
    { id: 'constitutional-law', label: 'Constitutional Law', short: 'Constitutional', lens: 'Field', fieldSlug: 'constitutional-law', article: 'The Cost of Automatic Justice', author: 'Amy Cherian', researchTo: '/research/constitutional-law', position: { left: '85%', top: '74%' } },
    { id: 'privacy-law', label: 'Privacy Law', short: 'Privacy', lens: 'Field', fieldSlug: 'privacy-law', article: 'The Legal Balancing Act of Sharenting', author: 'Alexis Chen', researchTo: '/research/privacy-law', position: { left: '32%', top: '85%' } },
    { id: 'family-law', label: 'Family Law', short: 'Family', lens: 'Field', fieldSlug: 'family-law', article: 'Beyond the Bruise', author: 'Pauline Tsui', researchTo: '/research/family-law', position: { left: '68%', top: '85%' } }
];

const getPanelTopicLabel = (topic) => topic === 'Equal Opportunity' ? 'Equality' : topic;

function ResearchConstellation() {
    const navigate = useNavigate();
    const [activeTopicId, setActiveTopicId] = useState(topics[0].id);
    const [departingTopic, setDepartingTopic] = useState(null);
    const activeTopic = topics.find(topic => topic.id === activeTopicId) || topics[0];
    const activeArea = researchAreas[activeTopic.fieldSlug];
    const activeFieldArticles = articles.filter(article => article.researchSlug === activeTopic.fieldSlug);

    const enterField = (topic) => {
        if (departingTopic) return;
        setActiveTopicId(topic.id);
        setDepartingTopic(topic);
        window.setTimeout(() => navigate(topic.researchTo), 1450);
    };

    return (
        <section className="research-constellation" aria-labelledby="research-constellation-title">
            <div className="section-content">
                <div className="constellation-heading">
                    <div>
                        <p>Research constellation</p>
                        <h2 id="research-constellation-title">Ideas in<br /><em>conversation.</em></h2>
                    </div>
                    <p>Explore the legal questions connecting our published scholarship. Select a research area to follow its path into the Journal.</p>
                </div>

                <div className={`constellation-stage ${departingTopic ? 'departing' : ''}`}>
                    <div className="constellation-map-shell">
                        <svg className="constellation-lines" viewBox="0 0 1000 620" preserveAspectRatio="none" aria-hidden="true">
                            <defs>
                                <linearGradient id="fieldLinePrimary" x1="0" y1="0" x2="1" y2="1">
                                    <stop offset="0%" stopColor="#f18c62" stopOpacity=".86" />
                                    <stop offset="48%" stopColor="#d7c1a6" stopOpacity=".5" />
                                    <stop offset="100%" stopColor="#9cb3c7" stopOpacity=".46" />
                                </linearGradient>
                            </defs>
                            <g className="constellation-spokes">
                                {topics.map(topic => <path key={topic.id} className={topic.id === 'education' ? 'education-field-link' : undefined} d={`M500 310 L${Number.parseFloat(topic.position.left) * 10} ${Number.parseFloat(topic.position.top) * 6.2}`} />)}
                            </g>

                            <g className="constellation-pin-lines">
                                <circle cx="500" cy="310" r="5" />
                                {topics.map(topic => <circle key={topic.id} cx={Number.parseFloat(topic.position.left) * 10} cy={Number.parseFloat(topic.position.top) * 6.2} r="4" />)}
                            </g>
                        </svg>

                        <div className="constellation-core" aria-hidden="true">
                            <span>UJLP</span>
                            <strong>{String(articles.length).padStart(2, '0')}</strong>
                            <small>published works</small>
                        </div>
                        <div className="constellation-orbit-plane" aria-hidden="true" />

                        {topics.map((topic, index) => {
                            const fieldArticleCount = articles.filter(article => article.researchSlug === topic.fieldSlug).length;
                            return (
                                <button
                                    key={topic.id}
                                    type="button"
                                    className={`constellation-node ${activeTopic.id === topic.id ? 'active' : ''}`}
                                    style={topic.position}
                                    onMouseEnter={() => setActiveTopicId(topic.id)}
                                    onFocus={() => setActiveTopicId(topic.id)}
                                    onClick={() => enterField(topic)}
                                    aria-label={`Explore ${topic.label}`}
                                >
                                    <span className="constellation-node-index">{String(index + 1).padStart(2, '0')}</span>
                                    <small>{topic.lens}</small>
                                    <strong>{topic.short}</strong>
                                    <em>{fieldArticleCount} work{fieldArticleCount === 1 ? '' : 's'}</em>
                                </button>
                            );
                        })}

                    </div>

                    <aside className="constellation-intel" aria-live="polite">
                        <span>{activeTopic.lens} signal</span>
                        <h3>{activeTopic.label}</h3>
                        <p>{activeArea.signal}</p>
                        <dl>
                            <div><dt>Field</dt><dd>{activeArea.name}</dd></div>
                            <div><dt>Field works</dt><dd>{activeFieldArticles.length}</dd></div>
                            <div><dt>Published work</dt><dd>{activeTopic.article}</dd></div>
                            <div><dt>Author</dt><dd>{activeTopic.author}</dd></div>
                        </dl>
                        <button
                            type="button"
                            onClick={() => enterField(activeTopic)}
                        >
                            Open field route
                        </button>
                        <div>{activeArea.relatedTopics.slice(0, 3).map(topic => <small key={topic}>{getPanelTopicLabel(topic)}</small>)}</div>
                    </aside>

                    <div className="constellation-transition" aria-hidden="true">
                        <div className="constellation-transition-card">
                            <span>Opening field route</span>
                            <strong>{departingTopic?.label}</strong>
                            <em>UJLP Research Index</em>
                        </div>
                        <i />
                    </div>

                </div>
            </div>
        </section>
    );
}

export default ResearchConstellation;
