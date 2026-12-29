import React from 'react';
import '@testing-library/jest-dom/vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { people } from '../Data/people';
import { articles, issues, researchAreas } from '../Data/journalData';
import Home from './Home';

vi.mock('../Components/ParticleBackground', () => ({ default: () => null }));

test('homepage totals match the published shelf, research index and current team', () => {
    render(<MemoryRouter><Home /></MemoryRouter>);
    const stats = within(screen.getByRole('group', { name: 'Journal at a glance' }));
    const count = label => Number(stats.getByText(label).previousElementSibling.textContent);
    const shelf = within(screen.getByLabelText('Published journal issues'));
    const books = shelf.getAllByRole('button');
    expect(count('Issues published')).toEqual(books.length);
    expect(books).toHaveLength(issues.filter(issue => issue.id !== 'all').length);
    expect(count('Articles published')).toEqual(shelf.getAllByRole('listitem').length);
    expect(count('Articles published')).toEqual(articles.length);
    expect(count('Research areas')).toEqual(Object.keys(researchAreas).length);
    expect(count('Team members')).toEqual(people.length);
    for (const book of books) {
        const works = within(book).getAllByRole('listitem');
        expect(book).toHaveTextContent(`${works.length} articles`);
    }
});
