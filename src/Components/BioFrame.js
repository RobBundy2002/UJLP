import React from 'react';
import { Link } from 'react-router-dom';
import { articles } from '../Data/journalData';

function BioFrame({ name, children }) {
    return <div className="bio-frame" style={{ '--bio-signature': `"${name}"` }}>
        {children}
        {articles.some(article => article.author === name) && <section className="profile-publications"><h2>Published work</h2>{articles.filter(article => article.author === name).map(article => <article key={article.pageLink}><h3><Link to={article.pageLink}>{article.title}</Link></h3><p>{article.date} · {article.category}</p></article>)}</section>}
        <aside className="bio-signature-dossier" aria-label={`Profile signature for ${name}`}>
            <span className="bio-signature-label">Profile signature</span>
            <strong className="bio-signature-mark">{name}</strong>
        </aside>
    </div>;
}

export default BioFrame;
