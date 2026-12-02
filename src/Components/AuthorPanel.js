import React from 'react';
import { Link } from 'react-router-dom';
import { articles } from '../Data/journalData';
import { people } from '../Data/people';
import Portrait from './Portrait';
import SidePanel from './SidePanel';

export default function AuthorPanel({ author, onClose }) {
    const person = people.find(item => item.name === author);
    const works = articles.filter(article => article.author === author);
    return <SidePanel title={author} onClose={onClose}>
        {person && <div className="browse-author"><Portrait src={person.img} name={author} /><p>{person.role}</p></div>}
        {person?.bio && <p>{person.bio}</p>}
        <h3>Published work</h3>
        {works.length ? works.map(article => <article className="browse-panel-work" key={article.pageLink}><h4><Link to={article.pageLink} onClick={onClose}>{article.title}</Link></h4><p>{article.date} · {article.category}</p></article>) : <p>No published articles in the archive yet.</p>}
        {(person?.link || works[0]?.authorLink) && <Link className="browse-link" to={person?.link || works[0].authorLink} onClick={onClose}>Read full profile →</Link>}
    </SidePanel>;
}
