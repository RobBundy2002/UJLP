import React from 'react';
import '@testing-library/jest-dom/vitest';
import { render, screen, within, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ArticleLibrary from './ArticleLibrary';
import Highlight from './Highlight';

beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
});
afterEach(cleanup);

function library(url = '/journal') {
    return render(<MemoryRouter initialEntries={[url]}><ArticleLibrary /></MemoryRouter>);
}

test('archive uses searchable topics, a fixed grid, URL state and retained browsing preferences', () => {
    library('/journal?topic=Education+Law');
    expect(screen.getByRole('status')).toHaveTextContent('1 article');
    expect(screen.getByRole('heading', { level: 3, name: /Schoolhouse Secrets/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'All topics' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'List', exact: true })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Grid', exact: true })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Search articles'), { target: { value: '' } });
    expect(screen.getByRole('status')).toHaveTextContent('2 articles');
    fireEvent.change(screen.getByLabelText('Search articles'), { target: { value: 'Derek' } });
    expect(screen.getByRole('status')).toHaveTextContent('1 article');
    expect(document.querySelector('mark')).toHaveTextContent('Derek');
    expect(document.querySelector('.browse-grid')).toBeInTheDocument();
    cleanup();
    library();
    expect(screen.getByLabelText('Search articles')).toHaveValue('Derek');
    expect(document.querySelector('.browse-grid')).toBeInTheDocument();
});

test('saved and recent shelves are independent and reflect recorded visits', () => {
    window.localStorage.setItem('ujlp:recent-articles', JSON.stringify(['/schoolhousesecrets']));
    library();
    fireEvent.click(screen.getByLabelText(/^More options for Unequal Opportunity/));
    fireEvent.click(screen.getByRole('button', { name: /^Save Unequal Opportunity/ }));
    fireEvent.change(screen.getByLabelText('Articles'), { target: { value: 'saved' } });
    expect(screen.getByRole('status')).toHaveTextContent('1 article');
    expect(screen.getByRole('heading', { name: /Unequal Opportunity/ })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Articles'), { target: { value: 'recent' } });
    expect(screen.getByRole('heading', { name: /Schoolhouse Secrets/ })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /Unequal Opportunity/ })).not.toBeInTheDocument();
});

test('highlight treats regex punctuation as literal text', () => {
    const { container } = render(<Highlight query="[law]">A [law] question</Highlight>);
    expect(within(container).getByText('[law]')).toHaveProperty('tagName', 'MARK');
});
