import React, { useState } from 'react';
import '../Styling/Journal.css';
import profilePic from "../ProfilePictures/Shelby.jpeg";
import ArticleReader from '../Components/ArticleReader';
import AuthorPanel from '../Components/AuthorPanel';
import { Link } from 'react-router-dom';
import CiteShare from '../Components/CiteShare';

function SchoolhouseSecrets() {
    const [showAuthor, setShowAuthor] = useState(false);
    return (
        <div className="article-page fade-in">
            <div id="article-content">
                <h1>
                    Schoolhouse Secrets:<br /><em>Parental Rights and Gender Identity Disclosure in the American Classroom</em>
                </h1>
                <Link className="article-issue-link" to="/journal/issue/2026-1">Volume 1 · Issue 1 ↗</Link>
                <p className="article-meta">
                    <button className="article-author-trigger" type="button" onClick={() => setShowAuthor(true)}>Shelby Eliasek</button>
                    <span className="article-author-mobile">Shelby Eliasek</span>
                    <span className="article-meta-separator" aria-hidden="true"> • </span>
                    <span>Volume 1 · Issue 1</span>
                    <span className="article-meta-separator" aria-hidden="true"> • </span>
                    <time dateTime="2026-05">May 2026</time>
                </p>

                <div className="article-summary">
                    <div className="article-summary-heading">
                        <h2>Abstract</h2>
                        <div className="article-topics"><span>Topic</span><div className="article-topic-list"><strong>Education Law</strong></div></div>
                    </div>
                    <p>
                        In 2025, two key cases reviewed school policies on a parent's right to be informed of
                        their student's use of a gender-nonconforming name or pronoun. The first case, Foote v. Ludlow School
                        Committee (2025), was dismissed by the United States Court of Appeals for the First Circuit after the
                        court found no violation of a fundamental right. The second case, Mirabelli et al. v. Olson et al. (2025),
                        yielded an entirely opposite result; the United States District Court for the Southern District of
                        California found that the parents' rights were violated, and the school's policy faced a permanent
                        injunction. These contrasting results highlight ongoing disagreements about gender identity, parental
                        authority, the right to privacy, the right to freedom of religious expression, and the government's
                        ability to control and protect students within public institutions. This review examines the
                        jurisdictional and doctrinal differences underlying these decisions, the constitutional rights
                        implicated, and state and federal statutes currently shaping this area of law.
                    </p>
                </div>

                <ArticleReader articleId="schoolhousesecrets"
                    title="Schoolhouse Secrets: Parental Rights and Gender Identity Disclosure in the American Classroom"
                    author="Shelby Eliasek"
                onAuthorPreview={() => setShowAuthor(true)}
                />

                <div className="pdf-actions">
                    <a
                        href="/ArticlePDFs/Schoolhouse Secrets Final Manuscript.pdf"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="cta-button pdf-button"
                    >
                        Open Full PDF
                    </a>
                </div>

                <CiteShare 
                    title={"Schoolhouse Secrets: Parental Rights and Gender Identity Disclosure in the American Classroom"}
                    author={"Shelby Eliasek"}
                    date={"2026-05-01"}
                    url={window.location.href}
                />

                <footer className="article-footer">
                    <div className="person-card shelby-card">
                        <span className="person-label">Author & Editor</span>
                        <div className="person-info">
                            <img
                                src={profilePic}
                                alt="Shelby Eliasek"
                                className="person-pic"
                            />
                            <div>
                                <div className="person-name">Shelby Eliasek</div>
                                <div className="person-details">Class of 2028 • Education Law</div>
                            </div>
                        </div>
                    </div>
                </footer>
            </div>
            {showAuthor && <AuthorPanel author="Shelby Eliasek" onClose={() => setShowAuthor(false)} />}
        </div>
    );
}

export default SchoolhouseSecrets;
