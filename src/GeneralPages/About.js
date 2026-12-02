import React from 'react';
import { useBrowserState } from '../Hooks/useBrowserState';
import { teamRosters } from '../Data/people';
import { Link } from 'react-router-dom';
import '../Styling/About.css';
import '../Styling/Home.css';
import '../Styling/EditorialPages.css';
import Timeline from '../Components/Timeline';
import Portrait from '../Components/Portrait';
import { PrintingPressIntro } from '../Components/JournalCinema';
import ParticleBackground from '../Components/ParticleBackground';

const pastRosters = teamRosters.slice(1);

const teamRoleOrder = [
    'executive-editor',
    'staff-editor',
    'staff-writer',
    'event-coordinator',
    'internal-writer',
    'alumni'
];

const getTeamRoleRank = (member) => {
    const ranks = (member.types || [])
        .map(type => teamRoleOrder.indexOf(type))
        .filter(rank => rank >= 0);

    return ranks.length ? Math.min(...ranks) : teamRoleOrder.length;
};

const compareTeamMembers = (left, right) => {
    const roleDifference = getTeamRoleRank(left) - getTeamRoleRank(right);
    if (roleDifference !== 0) return roleDifference;

    const lastName = member => member.lastName || member.name.trim().split(/\s+/).pop();
    const lastNameDifference = lastName(left).localeCompare(lastName(right), undefined, { sensitivity: 'base' });
    if (lastNameDifference !== 0) return lastNameDifference;

    const nameDifference = left.name.localeCompare(right.name, undefined, { sensitivity: 'base' });
    if (nameDifference !== 0) return nameDifference;

    return String(left.id).localeCompare(String(right.id), undefined, { sensitivity: 'base' });
};

function TeamMemberCard({ member }) {
    return <div className="team-member-card jh-roster-member visible">
        <Portrait src={member.img} name={member.name} className="team-member-photo" />
        <div className="team-member-info">
            <h3>{member.link ? <Link to={member.link} className="author-link">{member.name}</Link> : member.name}</h3>
            <span className="team-member-role">{member.role}</span>
        </div>
    </div>;
}

function About() {
    const [activeFilter, setActiveFilter] = useBrowserState('ujlp:team-role', 'all', 'sessionStorage');
    const roster = teamRosters[0];
    const [historyYear, setHistoryYear] = useBrowserState('ujlp:team-history-year', '', 'sessionStorage');
    const historicalRoster = pastRosters.find(item => item.year === historyYear);
    const historicalMembers = historicalRoster ? [
        ...historicalRoster.leaders.map(id => historicalRoster.members.find(member => member.id === id)).filter(Boolean),
        ...historicalRoster.members.filter(member => !historicalRoster.leaders.includes(member.id)).sort(compareTeamMembers),
    ] : [];

    return (
        <div className="about-container jh-page jh-about fade-in">
            <section className="about-hero">
                <ParticleBackground />
                <div className="section-content">
                    <div className="hero-content">
                        <p className="jh-eyebrow jh-about-kicker"><strong>UJLP</strong> · University of Virginia · Est. 2024</p>
                        <h1>Where questions<br /><em>become scholarship.</em></h1>
                        <p>Discover our mission, our team, and our commitment to excellence in legal journalism.</p>
                        <div className="cta-buttons">
                            <a href="#/journal" className="cta-button">View Our Work</a>
                        </div>
                    </div>
                </div>
            </section>

            <section className="mission-section">
                <div className="section-content">
                    <div className="mission-copy">
                        <p className="jh-section-label">What guides us</p>
                        <h2>Our<br /><em>Mission</em></h2>
                        <div className="mission-content">
                            <p>
                                The Undergraduate Journal of Law & Politics aims to expand opportunities for undergraduate legal research and writing at the University of Virginia. We publish long-form legal articles that explore the intersection of law and politics, including philosophy, economics, and history. Our goal is to foster academic inquiry and connect legal doctrine with broader humanistic perspectives.
                            </p>
                        </div>
                    </div>
                    <PrintingPressIntro embedded />
                </div>
            </section>

            <section className="leadership-section">
                <div className="section-content">
                    <div className="jh-people-heading">
                        <p>Executive Leadership</p>
                        <h2>The people<br /><em>setting the course.</em></h2>
                        <span>Meet the students guiding the Journal’s editorial vision, operations, research, and digital work.</span>
                    </div>
                    <div className="leadership-grid jh-leadership-grid">
                        {roster.leaders.map(id => roster.members.find(member => member.id === id)).filter(Boolean).map(member => <div className="leader-card" key={member.id}>
                            <div className="jh-leader-thumbnail"><Portrait src={member.img} name={member.name} /></div>
                            <div className="leader-info">
                                <h3><Link to={member.link} className="author-link">{member.name}</Link></h3>
                                <span className="leader-role">{member.role}</span>
                                {member.bio && <p>{member.bio}</p>}
                            </div>
                        </div>)}
                    </div>
                </div>
            </section>

            <section className="team-section">
                <div className="section-content">
                    <div className="jh-people-heading jh-roster-heading">
                        <p>Our wider team</p>
                        <h2>A room full of<br /><em>sharp minds.</em></h2>
                    </div>
                    <div className="team-content">
                        <p>
                            Our group is composed of executive leaders, writers, and editors. Leaders plan events, manage the
                            budget, assist writers and editors, monitor the quality of the Journal, and promote research. Writers
                            and editors pair up to work on one law review together. Writers complete the majority of the outlining,
                            research, and drafting, while editors fact-check court cases and historical details, manage citations,
                            and review drafts. By working together, the Journal maintains accurate and high-quality content.
                        </p>
                    </div>

                    <div className="filter-container" aria-label="Filter team members by role">
                        <button 
                            className={`filter-button ${activeFilter === 'all' ? 'active' : ''}`}
                            onClick={() => setActiveFilter('all')}
                        >
                            All
                        </button>
                        <button 
                            className={`filter-button ${activeFilter === 'staff-editor' ? 'active' : ''}`}
                            onClick={() => setActiveFilter('staff-editor')}
                        >
                            Staff Editors
                        </button>
                        <button 
                            className={`filter-button ${activeFilter === 'staff-writer' ? 'active' : ''}`}
                            onClick={() => setActiveFilter('staff-writer')}
                        >
                            Staff Writers
                        </button>
                        <button 
                            className={`filter-button ${activeFilter === 'event-coordinator' ? 'active' : ''}`}
                            onClick={() => setActiveFilter('event-coordinator')}
                        >
                            Event Coordinators
                        </button>
                        <button
                            className={`filter-button ${activeFilter === 'internal-writer' ? 'active' : ''}`}
                            onClick={() => setActiveFilter('internal-writer')}
                        >
                            Internal Writers
                        </button>
                        <button 
                            className={`filter-button ${activeFilter === 'alumni' ? 'active' : ''}`}
                            onClick={() => setActiveFilter('alumni')}
                        >
                            Alumni
                        </button>
                    </div>
                    <div>
                        {(() => {
                            const teamMembers = roster.members.filter(member => !roster.leaders.includes(member.id));

                            const filtered = teamMembers
                                .filter(m => activeFilter === 'all' || m.types?.includes(activeFilter))
                                .sort(compareTeamMembers);
                            const gridClass = `team-members-grid ${filtered.length === 2 ? 'two-up' : ''}`.trim();

                            return (
                                <div className={`${gridClass} jh-roster-grid`}>
                                    {!filtered.length && <p className="browse-empty" role="status">No team members in this role.</p>}
                                    {filtered.map(member => <TeamMemberCard key={member.id} member={member} />)}
                                </div>
                            );
                        })()}
                    </div>
                </div>
            </section>

            <Timeline />
            <section className="team-history" aria-labelledby="team-history-heading">
                <div className="section-content">
                    <div className="team-history-heading">
                        <h2 id="team-history-heading">Our Editorial History</h2>
                        <label>Academic Year<select value={historicalRoster?.year || ''} onChange={event => setHistoryYear(event.target.value)}>
                            <option value="">Choose a year</option>
                            {pastRosters.map(item => <option key={item.year} value={item.year}>{item.year}</option>)}
                        </select></label>
                    </div>
                    {historicalRoster && <div className="team-history-roster">
                        <h3>{historicalRoster.year} Team</h3>
                        <div className="team-members-grid jh-roster-grid">
                            {historicalMembers.map(member => <TeamMemberCard key={member.id} member={member} />)}
                        </div>
                    </div>}
                </div>
            </section>
        </div>
    );
}

export default About;
