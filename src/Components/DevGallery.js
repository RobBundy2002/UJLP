import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthorPanel from './AuthorPanel';
import Highlight from './Highlight';
import { ALUMNI_SESSION_EVENT, getStoredAlumniSession } from '../Services/alumniApi';

const roles = [
    ['member', 'Fixture Member'],
    ['alum', 'Fixture Alum'],
    ['admin', 'Fixture Admin']
];

function selectRole(role, name) {
    const key = 'ujlp_fixture_session';
    if (!role) {
        localStorage.removeItem(key);
    } else {
        const user = { id: `ujlp-fixture-${role}`, email: `${role}@example.test` };
        const profileKey = 'ujlp_fixture_preview_profiles';
        const profiles = JSON.parse(localStorage.getItem(profileKey) || '[]');
        const profile = { userId: user.id, fullName: name, email: user.email, directoryVisible: true, status: role === 'alum' ? 'alumni' : 'current' };
        localStorage.setItem(profileKey, JSON.stringify([profile, ...profiles.filter(item => item.userId !== user.id)]));
        localStorage.setItem(key, JSON.stringify({ access_token: 'preview-token', user }));
    }
    window.dispatchEvent(new Event(ALUMNI_SESSION_EVENT));
}

export default function DevGallery() {
    const [role, setRole] = useState(() => getStoredAlumniSession()?.user?.email?.split('@')[0] || '');
    const [authorOpen, setAuthorOpen] = useState(false);
    const [state, setState] = useState('ready');
    return <section className="section-content" style={{ paddingBlock: '9rem 4rem' }}>
        <h1>UJLP developer gallery</h1>
        <fieldset>
            <legend>Local fixture account</legend>
            {[['', 'Guest'], ...roles].map(([value, name]) => <button type="button" key={name} aria-pressed={role === value} onClick={() => {
                selectRole(value, name);
                setRole(value);
            }}>{name}</button>)}
        </fieldset>
        <nav aria-label="Fixture screens">
            <p><Link to="/alumni">Member portal</Link></p>
            <p><Link to="/my-reading">Bookshelf and notebook</Link></p>
            <p><Link to="/journal/issue/2026-1?book=1">Book reader and chapter tabs</Link></p>
        </nav>
        <h2>Author preview</h2>
        <button type="button" onClick={() => setAuthorOpen(true)}>Preview Derek Tsai</button>
        {authorOpen && <AuthorPanel author="Derek Tsai" onClose={() => setAuthorOpen(false)} />}
        <h2>Search result states</h2>
        <label>State <select value={state} onChange={event => setState(event.target.value)}>
            <option value="ready">Ready</option><option value="empty">Empty</option>
            <option value="loading">Loading</option><option value="error">Error</option>
        </select></label>
        <div aria-busy={state === 'loading'}>
            {state === 'ready' && <p><Highlight query="education">Equal opportunity in legal education</Highlight></p>}
            {state === 'empty' && <p role="status">No results found.</p>}
            {state === 'loading' && <p role="status">Loading results…</p>}
            {state === 'error' && <p role="alert">Unable to load results. Try again.</p>}
        </div>
    </section>;
}
