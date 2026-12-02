import { newStaffMembers, willStaffMember } from './staffData';
import derek from '../ProfilePictures/Derek.png';
import shelby from '../ProfilePictures/Shelby.jpeg';
import rob from '../ProfilePictures/Rob.jpg';
import evan from '../ProfilePictures/Evan.jpeg';
import richard from '../ProfilePictures/Richard.jpg';
import sam from '../ProfilePictures/Sam.png';

export const leadership = [
    { bio: 'Derek Tsai leads the Undergraduate Journal of Law and Politics, setting editorial vision, overseeing all operations, and representing the organization in official capacities.', id: 'derek', name: 'Derek Tsai', role: 'Editor-in-Chief', link: '/author/derek', img: derek },
    { bio: 'Shelby Eliasek manages logistics, events, and organizational strategy, ensuring the smooth day-to-day functioning of the Journal.', id: 'shelby', name: 'Shelby Eliasek', role: 'Director of Operations', link: '/author/shelby', img: shelby },
    { bio: 'Rob Bundy manages technical infrastructure and ensures seamless digital experiences for all platforms.', id: 'rob', name: 'Rob Bundy', role: 'Director of Technology', link: '/author/rob', img: rob },
    { bio: 'Evan Proudkii coordinates editorial workflows, supports writers and editors, and ensures the quality and timely publication of all articles.', id: 'evan', name: 'Evan Proudkii', role: 'Managing Editor', link: '/author/evan', img: evan },
    { ...willStaffMember, bio: 'Will Olszewski leads legal research initiatives and ensures the accuracy and integrity of legal content.' },
    newStaffMembers.find(person => person.id === 'casey-pita'),
].filter(Boolean);

export const people = [...leadership, ...newStaffMembers.filter(person => !leadership.some(leader => leader.id === person.id))];

const previousTeam = [
    ...leadership
        .filter(person => person.id !== 'casey-pita')
        .map(person => person.id === 'will' ? { ...person, role: 'Executive Editor', types: ['executive-editor'] } : person),
    { id: 'richard', name: 'Richard Xu', role: 'Director of Legal Writing & Research', link: '/author/richard', img: richard },
];

const foundingTeam = [
    { id: 'sam-burnett', name: 'Sam Burnett', role: 'Founding Editor', img: sam },
    ...leadership.filter(person => ['derek', 'shelby', 'rob'].includes(person.id))
        .map(person => ({ ...person, role: 'Founding team' })),
];

export const teamRosters = [
    { year: '2026–27', members: people, leaders: ['derek', 'shelby', 'evan', 'will', 'casey-pita', 'rob'] },
    { year: '2025–26', members: previousTeam, leaders: ['derek', 'shelby', 'evan', 'richard', 'will', 'rob'] },
    { year: '2024–25', members: foundingTeam, leaders: ['sam-burnett', 'derek', 'shelby', 'rob'] },
];
